// Remembers sessions the user dismissed from the dashboard, persisted across server restarts.
import fs from "node:fs";
import path from "node:path";
import type { SessionInfo } from "../Shared/Types.ts";

const STORE_PATH = path.join(process.cwd(), "Data", "HiddenSessions.json");

/** Maps a hidden sessionId to the statusUpdatedAt it had when dismissed. */
type HiddenMap = Record<string, number>;

function load(): HiddenMap {
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, "utf8")) as HiddenMap;
  } catch {
    return {};
  }
}

function save(hidden: HiddenMap): void {
  fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
  fs.writeFileSync(STORE_PATH, JSON.stringify(hidden, null, 2));
}

/** Dismisses a session; it reappears once its status changes again. */
export function hideSession(session: SessionInfo): void {
  save({ ...load(), [session.sessionId]: session.statusUpdatedAt });
}

/** Restores every dismissed session. */
export function resetHidden(): void {
  save({});
}

/** Drops dismissed sessions that have shown no activity since they were dismissed. */
export function excludeHidden(sessions: SessionInfo[]): SessionInfo[] {
  const hidden = load();
  return sessions.filter((s) => hidden[s.sessionId] !== s.statusUpdatedAt);
}
