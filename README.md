# Overseer

Overseer is a local page for watching Cursor agents. It draws one node per planned task. You can see which task is in progress, which are done, and which are still waiting. It does not show the chat transcript.

## Preview

The graph groups tickets by agent. Green is done, amber is working, gray is pending, red is failed.

![Overseer graph with three agent lanes](docs/preview/mixed.png)

Mock that view with `http://127.0.0.1:5173/?preview=mixed`.

## Pieces

The reader is a Node process on `127.0.0.1:8787`. It reads `~/.overseer/events.jsonl` and the ticket files in the workspace the hook names. `GET /health`, `GET /projects`, and `GET /graph` are the only routes.

The hook is `hooks/overseer-event.sh`. Cursor runs it after agent steps. The script appends one JSON line and exits 0. It uses the workspace path from the event. A file edit that matches a task's `Files:` line marks that task in progress. A checked box marks it completed.

The web app is a Vite React page on `127.0.0.1:5173`. It asks the reader for the graph every 5 seconds.

A watched project is any folder with `.work/tickets.md` or `.work/web/tickets.md`. A task is a `###` heading plus a `- WBS:` line. `- [x]` before that id marks the task completed. A sample project with 26 tasks lives outside this repo, at `/Users/dessty/Dev/overseer-stub`.

## Start

```bash
cd reader && npm install && npm start
```

```bash
cd web && npm install && npm run dev
```

Open http://127.0.0.1:5173.

Install the hook once, in `~/.cursor/hooks.json`. Point `sessionStart`, `postToolUse`, `postToolUseFailure`, `afterFileEdit`, `afterShellExecution`, `subagentStart`, `subagentStop`, `stop`, and `afterAgentResponse` at the absolute path of `hooks/overseer-event.sh`. Set `failClosed` to false so a hook failure does not stop the agent.

If `~/.overseer/projects.json` is missing, the reader uses one project named Live agents and reads tickets from the workspace in the latest hook event.

## Tests

```bash
cd reader && npm test
cd reader && npm run test:integration
cd web && npm test
```

`npm run build` in `reader` or `web` runs the unit tests and the Cursor integration tests. The integration tests open your local Cursor databases and files. Set `OVERSEER_SKIP_CURSOR_INTEGRATION=1` only when Cursor is not installed.
