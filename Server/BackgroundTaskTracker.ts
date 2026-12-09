// Tracks background tasks (background Bash, Monitor, async agents) still running in a session, by incrementally scanning its transcript.
import fs from "node:fs";

// Anchored to the start of a tool_result text so quoted mentions inside other output are ignored
const RESULT_START = String.raw`"(?:content|text)":"`;
const START_PATTERNS = [new RegExp(RESULT_START + String.raw`Command running in background with ID: ([a-z0-9]+)`), new RegExp(RESULT_START + String.raw`Monitor started \(task ([a-z0-9]+)`), new RegExp(RESULT_START + String.raw`Async agent launched successfully[\s\S]{0,400}?agentId: ([a-z0-9]+)`)];
const TERMINAL_STATUSES = new Set(["completed", "failed", "stopped", "killed", "cancelled", "error"]);
const NOTIFICATION = /<task-id>([a-z0-9]+)<\/task-id>[\s\S]{0,300}?<status>([a-z_]+)<\/status>/g;
const CHUNK_BYTES = 4 * 1024 * 1024;

interface ScanState {
  offset: number;
  carry: string;
  running: Map<string, number>;
}

const states = new Map<string, ScanState>();

/** Applies one transcript line to the running-task map. */
export function applyLine(line: string, running: Map<string, number>): void {
  for (const match of line.matchAll(NOTIFICATION)) {
    if (TERMINAL_STATUSES.has(match[2] ?? "")) running.delete(match[1] ?? "");
  }
  if (!line.includes("background") && !line.includes("Monitor started") && !line.includes("Async agent launched")) return;
  if (!line.includes('"tool_result"')) return;
  for (const pattern of START_PATTERNS) {
    const match = line.match(pattern);
    if (!match) continue;
    const timestamp = line.match(/"timestamp":"([^"]+)"/);
    running.set(match[1] ?? "", timestamp?.[1] ? Date.parse(timestamp[1]) : 0);
  }
}

/**
 * Returns the number of background tasks still running, started at or after `sinceMs` (earlier ones died with the previous process).
 * The transcript is read once, then only its appended bytes.
 */
export function countRunningBackgroundTasks(filePath: string, sinceMs: number): number {
  const size = fs.statSync(filePath).size;
  let state = states.get(filePath);
  if (!state || size < state.offset) state = { offset: 0, carry: "", running: new Map<string, number>() };
  states.set(filePath, state);

  const fd = fs.openSync(filePath, "r");
  try {
    while (state.offset < size) {
      const buffer = Buffer.alloc(Math.min(CHUNK_BYTES, size - state.offset));
      const bytesRead = fs.readSync(fd, buffer, 0, buffer.length, state.offset);
      state.offset += bytesRead;
      const lines = (state.carry + buffer.toString("utf8", 0, bytesRead)).split("\n");
      state.carry = lines.pop() ?? "";
      for (const line of lines) applyLine(line, state.running);
    }
  } finally {
    fs.closeSync(fd);
  }
  return [...state.running.values()].filter((startedAt) => startedAt >= sinceMs).length;
}
