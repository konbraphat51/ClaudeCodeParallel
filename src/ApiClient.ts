// Thin client for the dashboard server API.
import type { SessionsResponse } from "../Shared/Types.ts";

/** Fetches every live session. */
export async function fetchSessions(): Promise<SessionsResponse> {
  const response = await fetch("/api/sessions");
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return (await response.json()) as SessionsResponse;
}

/** Asks the server to hide a session's card until it becomes active again. */
export async function requestHide(sessionId: string): Promise<void> {
  await fetch("/api/hide", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId }) });
}

/** Asks the server to restore every hidden card. */
export async function requestResetHidden(): Promise<void> {
  await fetch("/api/hide/reset", { method: "POST" });
}

/** Asks the server to focus the VSCode window of a session. */
export async function requestOpen(sessionId: string): Promise<void> {
  await fetch("/api/open", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId }) });
}
