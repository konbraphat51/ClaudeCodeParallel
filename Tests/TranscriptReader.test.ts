import { describe, expect, it } from "vitest";
import { summarizeEntries, type TranscriptEntry } from "../Server/TranscriptReader.ts";
import { deriveStatus } from "../Server/SessionReader.ts";
import { applyLine } from "../Server/BackgroundTaskTracker.ts";

const user = (text: string): TranscriptEntry => ({ type: "user", message: { content: [{ type: "text", text }] } });
const assistantTool = (name: string, input: Record<string, unknown>): TranscriptEntry => ({ type: "assistant", message: { content: [{ type: "tool_use", name, input }] } });

describe("summarizeEntries", () => {
  it("extracts the last prompt, ignoring injected context", () => {
    const summary = summarizeEntries([user("<ide_opened_file>x</ide_opened_file>"), user("hello")]);
    expect(summary.lastPrompt).toBe("hello");
  });

  it("reports a pending tool when the last message is an unanswered tool_use", () => {
    const summary = summarizeEntries([user("go"), assistantTool("Bash", { command: "ls" })]);
    expect(summary.pendingTool).toBe("Bash: ls");
  });
});

describe("deriveStatus", () => {
  it("flags attention for a long-unanswered tool call while busy", () => {
    expect(deriveStatus("busy", "Bash: ls", 0 + 1, 60_000)).toBe("attention");
    expect(deriveStatus("busy", "Bash: ls", 59_000, 60_000)).toBe("busy");
    expect(deriveStatus("idle", "", 1, 60_000)).toBe("idle");
  });
});

describe("applyLine", () => {
  const start = (id: string): string => JSON.stringify({ timestamp: "2026-01-01T00:00:00Z", message: { content: [{ type: "tool_result", content: `Command running in background with ID: ${id}. Output` }] } });
  const done = (id: string, status: string): string => JSON.stringify({ type: "user", message: { content: `<task-notification>\n<task-id>${id}</task-id>\n<status>${status}</status>` } });

  it("tracks started tasks and removes them on terminal notification", () => {
    const running = new Map<string, number>();
    applyLine(start("abc1"), running);
    applyLine(start("abc2"), running);
    expect([...running.keys()]).toEqual(["abc1", "abc2"]);
    applyLine(done("abc1", "completed"), running);
    expect([...running.keys()]).toEqual(["abc2"]);
  });
});
