# Claude Code Parallel

A single-window dashboard that shows the status of every Claude Code session running in your VSCode windows, for multi-agent ("multi-vibe") coding.

<img width="918" height="858" alt="image" src="https://github.com/user-attachments/assets/69fb2b2e-196e-411c-8adf-192e44539c7f" />

Each live session gets a card: project, session title, working / idle state, a highlighted "background tasks running" notice (background Bash, Monitor, async agents), the current tool, and the last prompt and reply. Sessions that sit on an unanswered tool call for 10+ seconds are highlighted as "maybe waiting for approval". Click "Open window" to focus the VSCode window of that folder.

Japanese: [README.ja.md](README.ja.md)

## Setup

```sh
git clone <this repository>
cd ClaudeCodeParallel
pnpm install
pnpm start   # builds the frontend and serves http://127.0.0.1:4310
```

## Run (second time and later)

```sh
pnpm start
```

Then open http://127.0.0.1:4310 in a browser (or install it as an app from the browser menu to get a dedicated window).

## Run from the system tray (Windows)

```sh
pnpm build   # once
pnpm tray
```

A tray icon appears in the notification area; right-click it to Start / Stop the server or open the dashboard in the browser. To launch it at login, put a shortcut to `pnpm tray` (run hidden) in `shell:startup`.

## Important CLIs

| Command          | Description                                 |
| ---------------- | ------------------------------------------- |
| `pnpm start`     | Build and serve the dashboard               |
| `pnpm serve`     | Serve the already built dashboard           |
| `pnpm tray`      | System tray launcher (start/stop/open)      |
| `pnpm dev`       | Hot-reload development (server + Vite)      |
| `pnpm test`      | Run unit tests                              |
| `pnpm typecheck` | Type-check server and frontend (TypeScript) |

## Configuration

Copy `.env.example` to `.env` is optional; set environment variables `PORT` (default 4310) and `CLAUDE_HOME` (default `~/.claude`).

## How it works

See [Docs/Architecture.md](Docs/Architecture.md). The server is bound to `127.0.0.1` only and reads Claude Code's local files read-only.
