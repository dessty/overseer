# Overseer

A local dashboard while Cursor agents work. One project is on screen at a time. You switch projects. You do not see them side by side.

This file is the plan only. It does not build the app. It does not change `async-pdf-processing` or `~/.ai-library`.

The folder is `/Users/dessty/Dev/overseer`. The product name is Overseer.

## Purpose

Reading an agent step means reading a long transcript. It is hard to see where that agent is in the task list.

Overseer is the high-level view.

- See all planned work, and the tickets still in the queue.
- Open one task and see whether it is being worked on, and what implementation logic is happening.
- See the project: status, completion rate, and key insights such as which model ran and how many tokens it used.

Implementation logic means the concrete change in progress: which files, which commit, and the short action the agent just took. It is not the full transcript.

## Glossary

**Node.** A unit of work in the graph. Its key is stable. In SDLC mode the key is the ticket id. In inference mode the key is the inferred work unit.

**Edge.** A dependency link between nodes, as the plan declared it.

**Work unit.** The thing a node represents. It is a ticket, or an inferred chunk of agent work.

**Ingestion mode.** One of two ways Overseer learns about work. They are never used at the same time.

**SDLC mode.** Ingestion that reads the project's plan and ticket file. That file is the source of truth for nodes and dependencies. SDLC means the explain, plan, build, and evals steps.

**Inference mode.** Ingestion that derives work units from agent activity. It watches commits, file edits, and transcript patterns. It does not read a plan file.

**Recoverable state.** A node whose agent session ended uncleanly, by a crash, a timeout, or a kill. The transcript is intact, so the session can be resumed. The resume uses the same node. It does not create a second one.

**Curated summary.** The view you get by clicking a node. It lists files touched, decisions made, and open questions. It is not the raw transcript.

**Worktree binding.** The git worktree and branch a node is tied to. A worktree is a second checkout of one repo. Overseer flags a branch that has diverged, or that has not been merged back.

**Active node.** A node whose agent is working now. The default graph shows only these.

**Pulse.** The visual cue on an in-progress node. Version 1 uses a pulse instead of a progress percent.

## Decisions

These choices replace earlier drafts where they conflict. The rest of this plan follows them.

1. The default graph shows only nodes with an agent in flight (`in-progress`). The full graph, including waiting and finished nodes, is a drill-down.
2. Version 1 has no progress percent. An in-progress node pulses. A pulse is a highlight that means the agent is working now.
3. A click opens a curated summary: files touched, decisions made, open questions. It does not show the raw transcript. A decision is a choice recorded in a commit subject or a hook line. An open question is a question in those same lines that has no later answer. If none are found, the field says `not found`.
4. Model and token data show on the project and on the node. Prefer `~/.cursor/ai-tracking/ai-code-tracking.db` over guessing from transcript length. That database has a model on written lines. It has no token total. If it has no token number, the view says `not recorded`. It does not estimate tokens from text length.
5. Version 1 is read-only. It does not start an agent, retry a node, or edit a ticket. Write-back is a later iteration.
6. Two ingestion modes. A mode is the way nodes are created. They are never on at the same time, and their nodes are never merged.
   - SDLC mode reads `.work/tickets.md` and `.work/web/tickets.md` directly. SDLC means the explain, plan, build, and evals steps.
   - Inference mode does not read the plan. It watches commits, file edits, and transcript patterns and guesses work units.
7. In inference mode, one agent session maps to one node. The session id is not the node key. The node key is stable: a ticket id, or the inferred work unit from the first session. A resumed session attaches to that same key. It does not create a second node. An unclean end (crash, timeout, or kill) is `recoverable`, not `failed`, because Cursor can resume from an intact transcript. `failed` is a finished run that reported an error.
8. The same database rule as decision 4. Accuracy beats a guessed token count.
9. Several projects can be configured. The screen shows one. Switching replaces the graph. It does not add a second column.
10. Each agent has its own worktree and its own branch. A worktree is a second checkout of one repo. Overseer shows the worktree path and the branch on the node. It flags a branch that has commits the base branch does not, and a branch that is not merged back. Version 1 does not create the worktree or the branch.

## Name and place

- Name: Overseer
- Directory: `/Users/dessty/Dev/overseer`
- First project it watches, as a config value, not a code dependency: `/Users/dessty/Dev/async-pdf-processing`

Two deliverables:

1. A local web app. This comes first. It is the faster way to check the three views.
2. A Cursor hooks package. A hook is a small script Cursor runs when an agent event happens. This comes second. It fills the structured event stream described below.

## Three views

### 1. Project overview

One project on screen. A switcher changes which project. The other projects are not drawn beside it.

- Status: not started, in progress, or done. Done means every node is `completed`.
- Completion rate: completed nodes divided by all nodes in the active mode. This rate is a count of nodes. It is not a percent on one node.
- Counts for nodes that are not in flight: `pending`, `recoverable`, `failed`, `completed`. The default graph hides them. These counts keep them visible.
- Insights: model and tokens for the project, from the tracking database when it has them. The same numbers also appear on each node. Missing tokens say `not recorded`.

### 2. Task queue

The default graph is only agents in flight. Each of those nodes pulses.

A drill-down shows the full graph. In SDLC mode that includes every seeded ticket. In inference mode it includes every inferred work unit. Edges show only in SDLC mode, from `After:` or from batch order when `After` is empty. Inference mode has no plan edges.

- SDLC node key: the WBS id, such as `1.9.1`. WBS means the work breakdown id.
- Inference node key: a stable id for the work unit, chosen on the first session. The session id is stored on the node and is not the key.
- State is `pending`, `in-progress`, `recoverable`, `failed`, or `completed`.
- Each node shows its worktree path and branch. A flag appears when the branch has commits the base branch lacks, or when the branch is not merged back.

SDLC mode seeds every planned ticket as `pending`, including tickets no agent has touched. Seeding means creating the node from the plan file, not from live activity. Those nodes wait in the full graph. They are not on the default graph.

### 3. Task dive-in

One node. Read-only in version 1.

- Worktree path and branch, plus the diverge and not-merged flags.
- Curated summary: files touched, decisions made, open questions. Not the raw transcript.
- Model and tokens for this node, from the tracking database when a conversation id can be tied to the node. Otherwise `not recorded`.
- No progress percent. The pulse on the graph is the only in-progress cue.

Selecting a node opens this summary on the same page. A separate detail route is iteration 2. Write-back, such as starting an agent or retrying a node, is not in version 1.

## What the machine does not store

These facts come from a read of the local Cursor files on 2026-11-27. The plan must not pretend they exist.

- A transcript file under `~/.cursor/projects/.../agent-transcripts/` grows while an agent writes. Each line is `role` and `message`. There is no status field and no progress percent.
- `git worktree list` gives the directory, branch, and last commit. It does not say an agent is running.
- `~/.cursor/ai-tracking/ai-code-tracking.db` counts lines per model and an AI share of a commit. That is history, not a queue. The `conversation_summaries` table was empty.
- `cursor --help` has no agent-status command.
- Cursor listens on local ports. No agent-list API was found. The app does not call those ports.

## How state is chosen

Version 1 draws no percent. A pulsing node means `in-progress`.

- `pending`: SDLC only. The ticket was seeded from the plan. No live session is tied to it.
- `in-progress`: a transcript for that node is still growing, or a hook says the session started and has not stopped. The node pulses.
- `recoverable`: the session ended uncleanly (crash, timeout, or kill) and the transcript file is still there. Cursor can resume it. This is not `failed`.
- `failed`: the run ended and reported an error, and it was not a crash, timeout, or kill.
- `completed`: in SDLC mode, the ticket box is checked, or every file in `Files:` is committed. In inference mode, the session ended cleanly and no newer session is attached to that node key.

A resumed session uses the existing node key. It does not add a node.

The quiet flag remains. If an `in-progress` transcript has not grown for 2 minutes, and no commit landed, the node stays `in-progress` and the dive-in says `quiet`. The docs agent that stopped at 12:03 AM is the example. Quiet is not its own state. An unclean stop after that, with the transcript intact, becomes `recoverable`.

## Three gaps

These are open. Iteration 1 must not paper over them.

1. Pending-node seeding. Live files only show work that has started. In SDLC mode the full graph is wrong unless the reader creates a `pending` node for every WBS id before it looks at transcripts. The default graph still hides those nodes. Inference mode does not seed from a plan.
2. Structured event stream. Transcripts are prose. They do not say "started ticket 1.9.1". Hook events are the stream that can say that. Until the hooks exist, the reader may leave activity `unassigned` instead of guessing. Inference mode may still guess a work unit from files and commits. That guess is not a merge with SDLC nodes.
3. Platform decision. The web app can ship on file watching alone. The hooks package is a second install into `~/.cursor/hooks.json`. Which one is the source of truth after both exist is not settled. Until it is settled, hook events win when they exist, and transcript growth is the fallback.

## Architecture

```
tickets.md + git worktrees + transcript files + hook events
        |
        v
  local reader (Node, read-only)
        |
        v
  graph JSON  ---->  React page
                      overview, queue, dive-in
```

The browser cannot read `~/.cursor` or `.git`. A small Node process on `127.0.0.1` reads those files and serves JSON. The React page only talks to that process.

### Deliverable 1, web app

- `reader/`: Node process. Read-only. It never writes to the watched project.
- `web/`: Vite, React, TypeScript, Tailwind. Same family as the PDF web app, so the existing React skills apply.
- Graph drawing uses `@xyflow/react`. Reason: the queue view is a node-and-edge graph. One dependency, named here before it is added.

The reader is in one mode per project. It never runs both modes, and it never copies a node from one mode into the other.

SDLC mode:

1. Ticket parse. Read `.work/tickets.md` and `.work/web/tickets.md`. Seed one `pending` node per `WBS:` line. The node key is that id. One edge per id in `After:`. Batch order is used only when `After` is empty.
2. Git poll, every 5 seconds. `git worktree list --porcelain` and `git log` for each worktree. Record the branch. Compare it to the base branch for the diverge and not-merged flags. A commit subject that contains the WBS id links that commit to the node.

Inference mode:

1. Do not read the plan files. Watch commits, file edits, and transcript growth. The first session that touches a new set of files creates one node. The node key is that work unit, not the session id.
2. A later session on the same transcript, or the same worktree, attaches to that key.

Both modes:

1. Transcript watch. Watch `~/.cursor/projects/` for `agent-transcripts/**/*.jsonl` size changes. Map a transcript to a node when the path contains the worktree name. If the map is ambiguous, the activity is `unassigned`.
2. One worktree and one branch are shown on the node. The expected layout is one agent per worktree and branch. The reader does not create them.

Model and token lines, on the project and on the node, come from the tracking database first. Group node rows by `conversationId` when that id is tied to the node. Do not estimate tokens from transcript length. A receipt or a hook may fill tokens only when it stores a real count.

### Deliverable 2, hooks

This is not a Cursor marketplace extension. No extension manifest and no activation event for agent life cycle were found. Names such as `onAgentStart`, `onAgentProgress`, and `onAgentComplete` are not in Cursor's hook list. The real surface is user hooks. A hook is a script Cursor starts itself. The script reads one JSON object on stdin and may print JSON on stdout. Overseer hooks print nothing the agent must obey. They only append a line to the shared log.

#### How it registers

Hooks are user-level, because Overseer watches every worktree of the chosen project, not one repo.

- File: `~/.cursor/hooks.json`. Schema version 1. Each entry names an event and a command.
- Scripts: `~/.cursor/hooks/overseer-*.sh`. Each script is executable, has a shebang, and uses only `python3` on stdin. `python3` must be checked on the machine before the hook is trusted.
- `failClosed` is false. Exit 0 means the log line was written. Any other exit still lets the agent continue. Exit 2 would block the agent. These scripts never use exit 2.
- The package can be installed without the web app. It can also run while the web app is open. Both read the same log.

```json
{
  "version": 1,
  "hooks": {
    "sessionStart": [{ "command": "./hooks/overseer-event.sh" }],
    "subagentStart": [{ "command": "./hooks/overseer-event.sh" }],
    "afterFileEdit": [{ "command": "./hooks/overseer-event.sh" }],
    "afterShellExecution": [{ "command": "./hooks/overseer-event.sh" }],
    "postToolUseFailure": [{ "command": "./hooks/overseer-event.sh" }],
    "subagentStop": [{ "command": "./hooks/overseer-event.sh" }],
    "stop": [{ "command": "./hooks/overseer-event.sh" }],
    "sessionEnd": [{ "command": "./hooks/overseer-event.sh" }]
  }
}
```

The map from the names people expect to the events Cursor actually has:

| Wanted | Cursor event | Meaning |
|---|---|---|
| start | `sessionStart`, `subagentStart` | A session or a child agent began. |
| progress | `afterFileEdit`, `afterShellExecution` | A file changed or a shell command finished. |
| complete | `stop`, `subagentStop`, `sessionEnd` | The turn, the child agent, or the session ended. |
| error | `postToolUseFailure` | A tool failed. |

There is no progress-percent event. Version 1 does not show a percent. A pulse marks `in-progress`.

#### What one agent run records

One run is the span from `sessionStart` or `subagentStart` to the matching stop. Each of these becomes one log line:

- Start. Time, worktree path if the hook input has a cwd, and a ticket id only when a WBS id is present in that input.
- Actions. The shell command text, cut to one short line. Not the command output.
- Files. The path from `afterFileEdit`. This is the implementation-logic signal.
- Complete. The agent turn ended. This is not the ticket becoming `completed`.
- Error. The tool name and a short error string from `postToolUseFailure`. No stack trace.

If the hook input has no WBS id, `ticketId` is null. The reader does not invent one.

#### One event shape

The hook writer and the transcript watcher both append this JSON, one object per line, to `~/.overseer/events.jsonl`. The web reader tails that file. It does not keep a second format for transcripts.

```json
{
  "at": "2026-11-27T01:50:00-05:00",
  "source": "hook",
  "kind": "file",
  "ticketId": "1.9.1",
  "sessionId": "97e1f2f9-24d3-4120-ad68-d7a583cc7817",
  "worktree": "/Users/dessty/.cursor/worktrees/async-pdf-processing/web",
  "branch": "web/2.6.2-keyboard-axe",
  "detail": "edited docker-compose.yml",
  "files": ["docker-compose.yml"],
  "error": null
}
```

`source` is `hook`, `transcript`, or `git`. `kind` is `start`, `action`, `file`, `complete`, or `error`. `ticketId` is a WBS id or null. `sessionId` is the Cursor session. It is not the node key. `branch` is the worktree branch. `detail` is one short string. File contents are never stored.

When the transcript watcher sees a `.jsonl` grow, it appends the same shape with `source` `transcript` and `kind` `action`. When git poll sees a new commit, it appends `source` `git` and `kind` `action`, and sets `ticketId` only if the commit subject contains the WBS id.

#### How a line moves a node

The reader tails the log and updates the in-memory graph. The page reloads that graph every 5 seconds.

- `start` with a node key: that node becomes `in-progress` and pulses. A start that names a known session attaches to the existing key.
- `action` or `file`: the curated summary gains a file or a decision line. State stays `in-progress`.
- `error`: the summary shows the error. State becomes `failed` only when the run has ended with that error. A crash, timeout, or kill is `recoverable` instead.
- `complete`: the live run ended cleanly. The node does not become `completed` from this line alone. `completed` still follows the rules in "How state is chosen".
- No node key: the line is `unassigned`. No node changes state.

#### When hooks are missing

If `~/.cursor/hooks.json` is absent, a script is not executable, or a hook exits non-zero, the agent keeps going. The reader keeps seeding `pending` nodes from the plan, polling git, and writing transcript lines into the same log. The overview shows `hooks off`. That is the fallback in gap 3. The web app is useful with no plugin installed.

#### Order

Build the web app first (steps 1 to 5). Add this package second (step 6). Do not start the hooks until the graph has been looked at in the browser. After that, the plugin can run alone, or beside the web app. Alone, it only fills the log. Beside the app, the app tails that log.

## Data model

```
Project
  status          not-started | in-progress | done
  completionRate  completed tickets / all tickets
  models          names seen, or "not recorded"
  tokens          number, or "not recorded"

Node
  key           stable id: WBS id, or inferred work unit
  sessionId     latest Cursor session, not the key
  title         ticket title, or inferred title
  mode          sdlc | inference
  state         pending | in-progress | recoverable | failed | completed
  pulse         true only while in-progress and the transcript is growing
  quiet         true when in-progress but growth stopped
  worktree      path or null
  branch        name or null
  diverged      true when the branch has commits the base lacks
  unmerged      true when the branch is not merged back
  model         from the tracking database, or "not recorded"
  tokens        from the tracking database, or "not recorded"
  files         paths touched
  decisions     short lines, or "not found"
  openQuestions short lines, or "not found"
  lastCommit    hash or null
  transcript    path or null

Edge
  from          WBS id that must finish first
  to            WBS id that waits

Activity
  at            time
  nodeId        WBS id or "unassigned"
  source        hook | transcript | git
  kind          start | action | file | complete | error
  detail        one short string, no file contents
```

The reader keeps this model in memory and writes a copy to `~/.overseer/graph.json` so a refresh can reload it. Events go to `~/.overseer/events.jsonl`. Both files are outside the watched project.

## Build order

1. Reader, SDLC mode: seed every PDF-project ticket as a `pending` node, with edges. Print the JSON. No UI.
2. Add git polling, branch name, and the diverge and not-merged flags. Print status and completion rate. No percent.
3. Add transcript watching, the pulse, `quiet`, `recoverable`, and `unassigned`. A resumed session reuses the node key.
4. React page: project switcher, overview, default graph of in-flight nodes only, drill-down to the full graph, curated dive-in. Read-only.
5. Refresh every 5 seconds. Show model and tokens from the tracking database only when recorded.
6. Hooks package. Append the event stream. Reader prefers hook events over transcript growth. This is the platform fallback in gap 3, not a final ruling.
7. Inference mode, as a separate run of the reader. Do not merge it with SDLC nodes.
8. Iteration 2: a detail route for one node. Still read-only. Write-back is later than that.

Do not start step 6 before step 5 has been looked at in the browser.

## Out of scope for iteration 1

- Editing tickets, starting an agent, retrying a node, or creating a worktree or branch.
- Showing two projects side by side.
- Running SDLC mode and inference mode on the same nodes.
- Calling Cursor's local ports.
- A progress percent. The pulse is the cue.
- Showing the raw transcript. The dive-in is the curated summary.
- Estimating tokens from transcript length.

## Risks

- Several worktrees can share one chat. Unassigned activity is the honest output.
- A checked box can lag the commit, or the reverse. The dive-in shows which signal set the state.
- User hooks are global. Scripts stay short, append-only, and fail open.
- Token totals may stay `not recorded` for a whole project. The overview must still be useful without them.
