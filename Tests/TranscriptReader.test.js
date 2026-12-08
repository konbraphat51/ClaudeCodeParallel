import { describe, expect, it } from "vitest";
import { summarizeEntries } from "../Server/TranscriptReader.js";
import { deriveStatus } from "../Server/SessionReader.js";

const user = (text) => ({ type: "user", message: { content: [{ type: "text", text }] } });
const assistantTool = (name, input) => ({ type: "assistant", message: { content: [{ type: "tool_use", name, input }] } });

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
