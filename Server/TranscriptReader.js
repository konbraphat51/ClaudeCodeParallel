// Reads a Claude Code transcript (.jsonl) and summarizes what the session is doing now.
import fs from "node:fs";

// Tail sizes tried in order until a user prompt is found (large API blobs can fill the tail)
const TAIL_STEPS = [512 * 1024, 4 * 1024 * 1024, 32 * 1024 * 1024];
const HEAD_BYTES = 128 * 1024;
const MAX_TEXT_LENGTH = 400;

/** Reads a byte range of a file as lines, dropping a possibly cut first line when asked. */
function readLines(filePath, start, length, isDropFirst) {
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
export function parseLines(lines) {
  const entries = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      entries.push(JSON.parse(line));
    } catch {
      // partially written line
    }
  }
  return entries;
}

function clip(text) {
  const oneLine = text.replace(/\s+/g, " ").trim();
  return oneLine.length > MAX_TEXT_LENGTH ? oneLine.slice(0, MAX_TEXT_LENGTH) + "…" : oneLine;
}

/** Returns the human-typed prompt text of a user entry, or "" for tool results and injected context. */
function extractPromptText(entry) {
  const content = entry.message?.content;
  if (typeof content === "string") return content.startsWith("<") ? "" : content;
  if (!Array.isArray(content)) return "";
  return content
    .filter((block) => block.type === "text" && !block.text.startsWith("<"))
    .map((block) => block.text)
    .join(" ");
}

/** Describes a tool_use block in a short line. */
function describeToolUse(block) {
  const input = block.input ?? {};
  const detail = input.command ?? input.file_path ?? input.pattern ?? input.description ?? input.url ?? input.query ?? "";
  return clip(`${block.name}${detail ? ": " + detail : ""}`);
}

/**
 * Summarizes parsed transcript entries (chronological order).
 * @returns {{title: string, lastPrompt: string, lastText: string, pendingTool: string, lastEntryAt: number}}
 */
export function summarizeEntries(entries) {
  const summary = { title: "", lastPrompt: "", lastText: "", pendingTool: "", lastEntryAt: 0 };
  let lastMessage = null;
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
        .map((b) => b.text)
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

const cache = new Map();

/** Reads and summarizes a transcript file, cached by mtime and size. */
export function readTranscriptSummary(filePath) {
  const stat = fs.statSync(filePath);
  const cached = cache.get(filePath);
  if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) return cached.summary;

  let summary = null;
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
