# Architecture

Japanese: [Architecture.ja.md](Architecture.ja.md)

## Data sources (read-only)

| Source                                   | Used for                                              |
| ---------------------------------------- | ----------------------------------------------------- |
| `~/.claude/sessions/<pid>.json`          | Live session registry: name, cwd, `busy`/`idle` state |
| `~/.claude/projects/*/<sessionId>.jsonl` | Transcript: title, last prompt/reply, pending tool    |

A registry entry counts as live only if its `pid` is alive. Sessions without a transcript (opened but never prompted) are hidden. These are undocumented internal files of Claude Code and may change between versions.

## Components

```mermaid
classDiagram
  class Main_ts["Server/Main.ts"] {
    GET /api/sessions
    POST /api/open
    POST /api/hide
    static dist/
  }
  class SessionReader_ts["Server/SessionReader.ts"] {
    listSessions()
    deriveStatus()
  }
  class TranscriptReader_ts["Server/TranscriptReader.ts"] {
    readTranscriptSummary()
    summarizeEntries()
  }
  class App_vue["src/App.vue"] {
    polls every 2s
  }
  class SessionCard_vue["src/components/SessionCard.vue"]
  Main_ts --> SessionReader_ts
  SessionReader_ts --> TranscriptReader_ts
  App_vue --> Main_ts : ApiClient.ts
  App_vue --> SessionCard_vue
```

## Tray launcher

`pnpm tray` runs `Tray/Main.ts`: a [systray2](https://www.npmjs.com/package/systray2)-based tray icon whose menu (Start / Stop / Open in browser / Quit) controls the server. `Tray/ServerProcess.ts` spawns `Server/Main.ts` as a child process and reports when it exits; `Tray/IconBuilder.ts` generates the icon in memory. The tray does not run the server in-process, so the server stays independent of it.

## Sequence

```mermaid
sequenceDiagram
  participant UI as App.vue
  participant API as Server/Main.ts
  participant SR as SessionReader
  participant TR as TranscriptReader
  loop every 2 seconds
    UI->>API: GET /api/sessions
    API->>SR: listSessions()
    SR->>SR: read sessions/*.json, drop dead pids
    SR->>TR: readTranscriptSummary(jsonl) (cached by mtime/size)
    SR-->>API: sessions
    API-->>UI: JSON
  end
  UI->>API: POST /api/open {sessionId}
  API->>API: spawn `code <cwd>` (only for known sessions)
```

## Status

- `busy` / `idle`: taken from the registry.
- Background tasks: `Server/BackgroundTaskTracker.ts` scans the transcript incrementally; a task counts as running from its "running in background" tool result until a terminal `<task-notification>` (completed, failed, stopped, killed). Tasks started before the session process began are ignored.
- Hide: closing a chat in VSCode leaves its process alive, so the registry cannot tell it from an open one. `POST /api/hide` stores the session ID and its `statusUpdatedAt` in `Data/HiddenSessions.json`; the card reappears when the status changes.
- `attention`: registry says `busy`, the last transcript message is an unanswered `tool_use`, and nothing was written for 10 seconds. This is a heuristic: a long-running tool also matches.

## Security

The server binds to `127.0.0.1` and rejects requests with a non-local `Origin`. `/api/open` only accepts session IDs it discovered itself.
