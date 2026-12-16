// Local HTTP server: JSON API for session status, folder opening, and static hosting of the built frontend.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { listSessions } from "./SessionReader.ts";
import { excludeHidden, hideSession, resetHidden } from "./HiddenSessions.ts";

const PORT = Number(process.env.PORT || 4310);
const HOST = "127.0.0.1";
const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "dist");
const MIME: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json" };

function sendJson(response: http.ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(body));
}

/** Rejects cross-site requests so web pages cannot drive this local server. */
function isLocalOrigin(request: http.IncomingMessage): boolean {
  const origin = request.headers.origin;
  return !origin || /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin);
}

/** Focuses (or opens) the VSCode window of a known session's folder. */
function openInVsCode(sessionId: string, response: http.ServerResponse): void {
  const session = listSessions().find((s) => s.sessionId === sessionId);
  if (!session) return sendJson(response, 404, { error: "unknown session" });
  const child = spawn("code", [session.cwd], { shell: true, detached: true, stdio: "ignore" });
  child.on("error", () => {});
  child.unref();
  sendJson(response, 200, { ok: true });
}

/** Hides a known session's card from the dashboard until it becomes active again. */
function dismissSession(sessionId: string, response: http.ServerResponse): void {
  const session = listSessions().find((s) => s.sessionId === sessionId);
  if (!session) return sendJson(response, 404, { error: "unknown session" });
  hideSession(session);
  sendJson(response, 200, { ok: true });
}

function serveStatic(urlPath: string, response: http.ServerResponse): void {
  const relative = urlPath === "/" ? "index.html" : decodeURIComponent(urlPath).replace(/^\/+/, "");
  const filePath = path.join(DIST, relative);
  if (!filePath.startsWith(DIST) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    response.writeHead(404);
    response.end(fs.existsSync(DIST) ? "Not found" : "Frontend not built. Run `pnpm build` or use `pnpm dev`.");
    return;
  }
  response.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(response);
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://${HOST}`);
  if (!isLocalOrigin(request)) return sendJson(response, 403, { error: "forbidden" });
  try {
    if (request.method === "GET" && url.pathname === "/api/sessions") return sendJson(response, 200, { now: Date.now(), sessions: excludeHidden(listSessions()) });
    if (request.method === "POST" && url.pathname === "/api/hide/reset") {
      resetHidden();
      return sendJson(response, 200, { ok: true });
    }
    if (request.method === "POST" && (url.pathname === "/api/open" || url.pathname === "/api/hide")) {
      const handler = url.pathname === "/api/open" ? openInVsCode : dismissSession;
      let body = "";
      request.on("data", (chunk: Buffer) => (body += chunk.toString()));
      request.on("end", () => {
        try {
          handler((JSON.parse(body) as { sessionId: string }).sessionId, response);
        } catch {
          sendJson(response, 400, { error: "bad request" });
        }
      });
      return;
    }
    if (request.method === "GET") return serveStatic(url.pathname, response);
    sendJson(response, 405, { error: "method not allowed" });
  } catch (error) {
    sendJson(response, 500, { error: String(error) });
  }
});

server.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use (maybe Claude Code Parallel is already running). Open http://${HOST}:${PORT} or set another PORT.`);
  } else {
    console.error(error);
  }
  process.exit(1);
});

server.listen(PORT, HOST, () => console.log(`Claude Code Parallel: http://${HOST}:${PORT}`));
