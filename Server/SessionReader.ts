// Discovers live Claude Code sessions from ~/.claude and merges registry info with transcript summaries.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { readTranscriptSummary, type TranscriptSummary } from "./TranscriptReader.ts";
import { countRunningBackgroundTasks } from "./BackgroundTaskTracker.ts";
import type { SessionInfo, SessionStatus } from "../Shared/Types.ts";

/** Fields of a `~/.claude/sessions/*.json` registry file that this server uses. */
interface RegistryEntry {
  pid: number;
  sessionId: string;
  name: string;
  cwd?: string;
  entrypoint?: string;
  version?: string;
  startedAt: number;
  status?: string;
  statusUpdatedAt: number;
}

/** Seconds a busy session may stay on an unanswered tool call before being flagged as maybe waiting for approval. */
const ATTENTION_AFTER_MS = 10_000;

/** Returns the Claude Code data directory. */
export function getClaudeHome(): string {
  return process.env.CLAUDE_HOME || path.join(os.homedir(), ".claude");
}

function isProcessAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

function readRegistryEntries(claudeHome: string): RegistryEntry[] {
  const directory = path.join(claudeHome, "sessions");
  if (!fs.existsSync(directory)) return [];
  const entries: RegistryEntry[] = [];
  for (const fileName of fs.readdirSync(directory)) {
    if (!fileName.endsWith(".json")) continue;
    try {
      const entry = JSON.parse(fs.readFileSync(path.join(directory, fileName), "utf8")) as RegistryEntry;
      if (entry.pid && entry.sessionId && isProcessAlive(entry.pid)) entries.push(entry);
    } catch {
      // stale or partially written registry file
    }
  }
  return entries;
}

/** Finds <sessionId>.jsonl under ~/.claude/projects/*; returns "" if absent. */
function findTranscriptPath(claudeHome: string, sessionId: string): string {
  const root = path.join(claudeHome, "projects");
  if (!fs.existsSync(root)) return "";
  for (const projectDirectory of fs.readdirSync(root)) {
    const candidate = path.join(root, projectDirectory, `${sessionId}.jsonl`);
    if (fs.existsSync(candidate)) return candidate;
  }
  return "";
}

/** Maps registry status and transcript state into the dashboard status: busy | attention | idle | other. */
export function deriveStatus(registryStatus: string | undefined, pendingTool: string | undefined, lastEntryAt: number | undefined, now: number): SessionStatus {
  if (registryStatus === "busy") {
    return pendingTool && lastEntryAt && now - lastEntryAt > ATTENTION_AFTER_MS ? "attention" : "busy";
  }
  return registryStatus === "idle" ? "idle" : registryStatus || "unknown";
}

/**
 * Lists every live Claude Code session on this machine.
 * @returns Sessions sorted by name.
 */
export function listSessions(now: number = Date.now()): SessionInfo[] {
  const claudeHome = getClaudeHome();
  return (
    readRegistryEntries(claudeHome)
      .map((entry) => ({ entry, transcriptPath: findTranscriptPath(claudeHome, entry.sessionId) }))
      // A session without a transcript was only opened and never prompted
      .filter(({ transcriptPath }) => transcriptPath)
      .map(({ entry, transcriptPath }) => {
        const transcript: Partial<TranscriptSummary> = readTranscriptSummary(transcriptPath);
        return {
          sessionId: entry.sessionId,
          pid: entry.pid,
          name: entry.name,
          title: transcript.title || "",
          cwd: entry.cwd ?? "",
          projectName: path.basename(entry.cwd || ""),
          entrypoint: entry.entrypoint,
          version: entry.version,
          startedAt: entry.startedAt,
          status: deriveStatus(entry.status, transcript.pendingTool, transcript.lastEntryAt, now),
          statusUpdatedAt: entry.statusUpdatedAt,
          lastPrompt: transcript.lastPrompt || "",
          lastText: transcript.lastText || "",
          pendingTool: transcript.pendingTool || "",
          backgroundTasks: countRunningBackgroundTasks(transcriptPath, entry.startedAt),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  );
}
