// Thin client for the dashboard server API.

/** Fetches every live session. */
export async function fetchSessions() {
  const response = await fetch("/api/sessions");
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/** Asks the server to focus the VSCode window of a session. */
export async function requestOpen(sessionId) {
  await fetch("/api/open", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId }) });
}
