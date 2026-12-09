// Reads a Claude Code transcript (.jsonl) and summarizes what the session is doing now.
import fs from "node:fs";

/** Minimal shape of a transcript content block. */
interface ContentBlock {
  type: string;
  text?: string;
  name?: string;
  input?: Record<string, unknown>;
}

/** Minimal shape of a transcript JSONL entry; only the fields this reader uses. */
export interface TranscriptEntry {
  type?: string;
  aiTitle?: string;
  timestamp?: string;
  isSidechain?: boolean;
  message?: { content?: string | ContentBlock[] };
}

/** What a transcript says the session is doing now. */
export interface TranscriptSummary {
  title: string;
  lastPrompt: string;
  lastText: string;
  pendingTool: string;
  lastEntryAt: number;
}

// Tail sizes tried in order until a user prompt is found (large API blobs can fill the tail)
const TAIL_STEPS = [512 * 1024, 4 * 1024 * 1024, 32 * 1024 * 1024];
const HEAD_BYTES = 128 * 1024;
const MAX_TEXT_LENGTH = 400;

/** Reads a byte range of a file as lines, dropping a possibly cut first line when asked. */
function readLines(filePath: string, start: number, length: number, isDropFirst: boolean): string[] {
  const fd = fs.openSync(filePath, "r");
  try {
    const buffer = Buffer.alloc(length);
    const bytesRead = fs.readSync(fd, buffer, 0, length, start);
    const lines = buffer.toString("utf8", 0, bytesRead).split("\n");
    if (isDropFirst) lines.shift();
    return lines;
  } finally {
    fs.closeSync(fd);
  }
}

/** Parses JSONL lines, skipping broken ones. */
export function parseLines(lines: string[]): TranscriptEntry[] {
  const entries: TranscriptEntry[] = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      entries.push(JSON.parse(line) as TranscriptEntry);
    } catch {
      // partially written line
    }
  }
  return entries;
}

function clip(text: string): string {
  const oneLine = text.replace(/\s+/g, " ").trim();
  return oneLine.length > MAX_TEXT_LENGTH ? oneLine.slice(0, MAX_TEXT_LENGTH) + "…" : oneLine;
}

/** Returns the human-typed prompt text of a user entry, or "" for tool results and injected context. */
function extractPromptText(entry: TranscriptEntry): string {
  const content = entry.message?.content;
  if (typeof content === "string") return content.startsWith("<") ? "" : content;
  if (!Array.isArray(content)) return "";
  return content
    .filter((block) => block.type === "text" && !(block.text ?? "").startsWith("<"))
    .map((block) => block.text ?? "")
    .join(" ");
}

/** Describes a tool_use block in a short line. */
function describeToolUse(block: ContentBlock): string {
  const input = block.input ?? {};
  const detail = String(input.command ?? input.file_path ?? input.pattern ?? input.description ?? input.url ?? input.query ?? "");
  return clip(`${block.name}${detail ? ": " + detail : ""}`);
}

/**
 * Summarizes parsed transcript entries (chronological order).
 */
export function summarizeEntries(entries: TranscriptEntry[]): TranscriptSummary {
  const summary: TranscriptSummary = { title: "", lastPrompt: "", lastText: "", pendingTool: "", lastEntryAt: 0 };
  let lastMessage: TranscriptEntry | null = null;
  for (const entry of entries) {
    if (entry.type === "ai-title" && entry.aiTitle) summary.title = entry.aiTitle;
    if (entry.timestamp) summary.lastEntryAt = Math.max(summary.lastEntryAt, Date.parse(entry.timestamp) || 0);
    if (entry.type !== "user" && entry.type !== "assistant") continue;
    if (entry.isSidechain) continue;
    lastMessage = entry;
    if (entry.type === "user") {
      const prompt = extractPromptText(entry);
      if (prompt) summary.lastPrompt = clip(prompt);
    } else if (Array.isArray(entry.message?.content)) {
      const text = entry.message.content
        .filter((b) => b.type === "text")
        .map((b) => b.text ?? "")
        .join(" ");
      if (text.trim()) summary.lastText = clip(text);
    }
  }
  const lastContent = lastMessage?.message?.content;
  if (lastMessage?.type === "assistant" && Array.isArray(lastContent)) {
    const toolUse = [...lastContent].reverse().find((b) => b.type === "tool_use");
    if (toolUse) summary.pendingTool = describeToolUse(toolUse);
  }
  return summary;
}

const cache = new Map<string, { mtimeMs: number; size: number; summary: TranscriptSummary }>();

/** Reads and summarizes a transcript file, cached by mtime and size. */
export function readTranscriptSummary(filePath: string): TranscriptSummary {
  const stat = fs.statSync(filePath);
  const cached = cache.get(filePath);
  if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) return cached.summary;

  let summary: TranscriptSummary = summarizeEntries([]);
  let tailStart = 0;
  for (const tailBytes of TAIL_STEPS) {
    tailStart = Math.max(0, stat.size - tailBytes);
    summary = summarizeEntries(parseLines(readLines(filePath, tailStart, Math.min(tailBytes, stat.size), tailStart > 0)));
    if (summary.lastPrompt || tailStart === 0) break;
  }
  if (!summary.title && tailStart > 0) {
    summary.title = summarizeEntries(parseLines(readLines(filePath, 0, HEAD_BYTES, false))).title;
  }
  cache.set(filePath, { mtimeMs: stat.mtimeMs, size: stat.size, summary });
  return summary;
}
