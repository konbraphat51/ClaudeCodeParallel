// Types shared by the dashboard server and the frontend (the JSON API contract).

/** Dashboard status of a session. */
export type SessionStatus = "busy" | "attention" | "idle" | (string & {});

/** One live Claude Code session as returned by `GET /api/sessions`. */
export interface SessionInfo {
  sessionId: string;
  pid: number;
  name: string;
  title: string;
  cwd: string;
  projectName: string;
  entrypoint?: string;
  version?: string;
  startedAt: number;
  status: SessionStatus;
  statusUpdatedAt: number;
  lastPrompt: string;
  lastText: string;
  pendingTool: string;
  backgroundTasks: number;
}

/** Response body of `GET /api/sessions`. */
export interface SessionsResponse {
  now: number;
  sessions: SessionInfo[];
}
