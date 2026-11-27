---
title: Overseer
author: dessty
reviewers:
status: draft
updated: 2026-11-27 02:10:00
---

## 1. Problem statement

### Problem

> You review Cursor agents. Each step leaves a long transcript, and the task list is hard to see. You need a read-only page that shows which agents are working now, and lets you open one task without reading the whole transcript.

### Constraints

- Version 1 is read-only. It does not start an agent, retry a node, or edit a ticket.
- One project is on screen at a time.
- Version 1 has no progress percent. An in-progress node pulses.
- The web page comes first. The hooks package comes second, after the graph has been looked at in the browser.
- SDLC mode and inference mode are never on at the same time. Their nodes are never merged.
- Terms live in `CONTEXT.md`. The draft glossary stays in `/Users/dessty/Dev/overseer/PLAN.md`. There is no `.work/GLOSSARY.md`.

### Requirements

Taken from the confirmed intake and from the ten decisions already written in the draft plan. This pass did not run a separate Accept round.

#### R1: A reviewer can see only agents that are working now
- Source: explicit
- Should: with async-pdf-processing loaded, the default graph shows a node for ticket `1.9.1` when a transcript mapped to that ticket grew on the last check, and that node pulses.
- Should not: the default graph show ticket `1.10.2` while no session is tied to it.
- Status: accepted

#### R2: A reviewer can open every planned ticket
- Source: explicit
- Should: the full-graph drill-down shows a `pending` node for `1.10.2`, seeded from `.work/tickets.md` before any transcript is read.
- Should not: inference mode read `.work/tickets.md` or `.work/web/tickets.md` to create that node.
- Status: accepted

#### R3: A reviewer can open one task without the transcript
- Source: explicit
- Should: clicking node `1.9.1` shows files touched, decisions, and open questions.
- Should not: that panel show a raw transcript line (`role` and `message`).
- Status: accepted

#### R4: A reviewer can see completion as a count of nodes
- Source: explicit
- Should: when 2 of 4 nodes are `completed`, the overview says `2 of 4`.
- Should not: node `1.9.1` show a progress percent.
- Status: accepted

#### R5: A reviewer can see model and tokens only when a number exists
- Source: explicit
- Should: a node shows the model name from `~/.cursor/ai-tracking/ai-code-tracking.db` when its `conversationId` is tied to that node.
- Should not: the page estimate tokens from transcript length. Missing tokens say `not recorded`.
- Status: accepted

#### R6: A reviewer can see the worktree and an unmerged branch
- Source: explicit
- Should: a node shows its worktree path and branch, and a not-merged flag when that branch is not merged into the base branch.
- Should not: the app create a worktree or a branch.
- Status: accepted

#### R7: A reviewer sees one project at a time
- Source: explicit
- Should: switching from `async-pdf-processing` to a second configured project replaces the graph.
- Should not: the page draw two projects side by side.
- Status: accepted

#### R8: A resumed session keeps the same node
- Source: explicit
- Should: a later session on the same transcript updates node `1.9.1` and does not add a node.
- Should not: a new session id become a new node key.
- Status: accepted

#### R9: An unclean stop is recoverable
- Source: explicit
- Should: a crash, timeout, or kill, with the transcript file still present, sets the node to `recoverable`.
- Should not: that node be marked `failed`.
- Status: accepted

#### R10: A quiet agent stays in progress
- Source: explicit
- Should: an in-progress transcript that has not grown for 2 minutes, and has no new commit, stays `in-progress` and the dive-in says `quiet`.
- Should not: quiet alone mark the node `completed` or `failed`.
- Status: accepted

#### R11: A hook records an event and does not block the agent
- Source: explicit
- Should: the hook script exits 0 and appends one JSON object to `~/.overseer/events.jsonl`.
- Should not: the script exit 2. If `~/.cursor/hooks.json` is missing, the overview says `hooks off` and the agent still runs.
- Status: accepted

#### R12: Version 1 does not change the agent or the ticket
- Source: explicit
- Should: the page only reloads and displays the graph.
- Should not: a control start an agent, retry a node, or edit a ticket.
- Status: accepted

#### R13: Inference mode builds its own nodes
- Source: explicit
- Should: the first session that touches a new set of files creates one node. The key is that work unit, not the session id.
- Should not: that node be attached to ticket `1.9.1` by reading the plan.
- Status: accepted

#### R14: Ambiguous activity stays unassigned
- Source: explicit
- Should: a transcript that matches no single worktree stays `unassigned`.
- Should not: the reader invent a ticket id for that line.
- Status: accepted

#### R15: A finished hook event is not a completed ticket
- Source: explicit
- Should: in SDLC mode a node becomes `completed` when its ticket box is checked, or every path in `Files:` is committed.
- Should not: a hook `complete` line by itself mark ticket `1.9.1` completed.
- Status: accepted

### Goals

- The default graph shows only agents working now, and each of those nodes pulses.
- Opening a node shows files, decisions, and open questions, not the transcript.
- The overview shows node counts and `not recorded` when tokens are absent.
- The page works when hooks are not installed.

### Non-goals

- A separate detail route. That is iteration 2.
- Editing tickets, starting an agent, retrying a node, or creating a worktree or branch.
- Two projects side by side.
- Mixing SDLC nodes and inference nodes.
- Calling Cursor's local ports.
- A progress percent.
- Showing the raw transcript.
- Estimating tokens from transcript length.

## 2. Technical approach

### Approach

A Node reader on `127.0.0.1` reads local files and serves one JSON graph. A Vite React page draws that graph. It never reads `~/.cursor` or `.git` itself. In SDLC mode the reader seeds one pending node per `WBS:` line in `.work/tickets.md` and `.work/web/tickets.md`, then attaches git, transcripts, and the tracking database. Hook scripts append the same event shape to `~/.overseer/events.jsonl`. Inference mode is a separate run. It does not read those ticket files. The page reloads every 5 seconds.

### Current system

The Overseer folder has the draft `PLAN.md`, `CONTEXT.md`, and this `.work/` spec. It has no `package.json`, no reader, and no web app. I did not run a test suite. There is nothing to run.

Checked this turn: Python 3.14.7 is on the machine. The ticket files exist at `/Users/dessty/Dev/async-pdf-processing/.work/tickets.md` and `.work/web/tickets.md`. The tracking database file exists at `~/.cursor/ai-tracking/ai-code-tracking.db`. `@xyflow/react` is named in the draft and is not installed.

The first configured project is `/Users/dessty/Dev/async-pdf-processing`. That path is config. This plan does not change that repo.

### Model

- [Class diagram](MODEL.md#class-diagram)
- [Data model (Entity/Relation diagram)](MODEL.md#data-model-entityrelation-diagram)
- [Component diagram](MODEL.md#component-diagram)
- [Sequence diagram: Open one project](MODEL.md#sequence-diagram-open-one-project)
- [Sequence diagram: A hook line updates a node](MODEL.md#sequence-diagram-a-hook-line-updates-a-node)

### APIs

The reader binds `127.0.0.1` only. No write route in version 1.

| Method | Path | Purpose |
|---|---|---|
| GET | /health | Process is up. Body says whether hooks are installed. |
| GET | /projects | Configured projects. One is current. |
| GET | /graph | Graph for the current project: nodes, edges, counts. |

### Decisions

- D1: The default graph is active nodes only. The full graph is a drill-down.
  - Why: the queue you need first is who is working now.
  - Consequence: `pending` nodes are seeded, then hidden until the drill-down.
- D2: No progress percent. An in-progress node pulses.
  - Why: the machine has no percent.
  - Consequence: the page must not render a percent.
- D3: A click shows a curated summary.
  - Why: the transcript is too long.
  - Consequence: a decision is a choice in a commit subject or a hook line. An open question is a question in those lines with no later answer. If none, the field says `not found`.
- D4: Model and tokens come from the tracking database, on the project and on the node.
  - Why: that file has a model on written lines and no token total.
  - Consequence: missing tokens say `not recorded`. Do not estimate.
- D5: Version 1 is read-only.
  - Why: write-back can start the wrong agent.
  - Consequence: no start, retry, or ticket edit.
- D6: Two ingestion modes, never at the same time.
  - Why: a guessed node and a ticket node are different work units.
  - Consequence: the reader refuses to copy a node from one mode into the other.
- D7: The node key is stable. The session id is not the key.
  - Why: Cursor can resume a transcript.
  - Consequence: resume updates the same node. Crash, timeout, or kill with the file present is `recoverable`. `failed` is a finished run that reported an error.
- D8: One project on screen.
  - Why: side by side hides the queue.
  - Consequence: switching replaces the graph.
- D9: Each node shows its worktree and branch, and flags diverged and unmerged.
  - Why: each agent has its own checkout.
  - Consequence: version 1 does not create the worktree or the branch.
- D10: Hook events win when they exist. Transcript growth is the fallback.
  - Why: which source is final is still open (gap 3 in the draft).
  - Consequence: the page works with `hooks off`. A `complete` hook line does not mark a ticket completed.

## 3. Alternatives considered

- C1: A Cursor marketplace extension with `onAgentStart`. Rejected: those events are not in Cursor's hook list.
- C2: A progress percent guessed from transcript length. Rejected: the machine has no percent. D2.
- C3: Token totals guessed from transcript length. Rejected: the database has no token total. D4.
- C4: Two projects side by side. Rejected: D8.
- C5: Merge inference nodes onto SDLC ticket ids. Rejected: D6.
- C6: Call Cursor's local ports for an agent list. Rejected: no agent-list API was found on 2026-11-27.

## 4. Dependencies & risks

- Dependencies: Node reader and Vite React page, not installed yet. `@xyflow/react` for the graph, named in the draft, not installed. Python 3.14.7 for the hook script, present this turn. Git on the watched repo. Ticket files and the tracking database, both present this turn. The reader does not add a dependency to async-pdf-processing. No package is missing from a production image, because there is no image yet.
- Security and privacy: the reader binds `127.0.0.1`. It does not store file contents. Transcripts may contain anything typed in a chat. Events and the graph stay in `~/.overseer/`, outside the watched project. No PHI store is in scope. The hook never exits 2.
- Performance: git poll and page reload are every 5 seconds. The default graph draws active nodes only.
- Assumptions:
  - A1: a ticket is a `###` heading plus a `- WBS:` line, as in the async-pdf ticket files. Confirmed by reading those files this turn.
  - A2: `After:` may be empty, and then batch order is the edge. Confirmed as a rule in the draft. Not re-checked on every ticket.
  - A3: one agent uses one worktree. Confirmed as the expected layout in the draft. Shared chats stay `unassigned`.
  - A4: `@xyflow/react` is the graph library. Named in the draft. Not installed. Not confirmed with a registry lookup this turn.

## 5. Implementation plan

```
1 Overseer
├── 1.1 See which agents are working          scope: graph      R1 R2 R6 R8 R9 R10 R14
│   ├── 1.1.1 Set up the local reader and page (S)
│   ├── 1.1.2 Seed one node per planned ticket (S)
│   ├── 1.1.3 Show the branch and merge flags (S)
│   ├── 1.1.4 Pulse a live agent and flag quiet (S)
│   └── 1.1.5 Show only agents working now (M)
├── 1.2 Open one task without the transcript  scope: summary    R3 R12
│   └── 1.2.1 Show files, decisions, and questions (S)
├── 1.3 See one project's status              scope: status     R4 R5 R7
│   ├── 1.3.1 Show status counts, not a percent (S)
│   ├── 1.3.2 Switch which project is on screen (S)
│   └── 1.3.3 Show model and tokens if recorded (S)
├── 1.4 Keep the page current                 scope: events     R11 R15
│   ├── 1.4.1 Reload the graph every 5 seconds (S)
│   └── 1.4.2 Log agent events without blocking (M)
└── 1.5 See work that has no plan file        scope: inference  R13
    └── 1.5.1 Guess work units without a plan (M)
```

Levels: 1 = project · 1.1 = feature · 1.1.1 = task (one ticket)

| WBS | Label | After | Files |
|---|---|---|---|
| 1.1.1 | chore | none | `package.json`, `reader/src/server.ts`, `reader/src/types.ts`, `web/` scaffold |
| 1.1.2 | feat | 1.1.1 | `reader/src/seed.ts` |
| 1.1.3 | feat | 1.1.2 | `reader/src/git.ts` |
| 1.1.4 | feat | 1.1.2 | `reader/src/watch.ts` |
| 1.1.5 | feat | 1.1.3, 1.1.4 | `web/src/Graph.tsx` |
| 1.2.1 | feat | 1.1.3, 1.1.4 | `web/src/DiveIn.tsx` |
| 1.3.1 | feat | 1.1.3, 1.3.3 | `web/src/Overview.tsx` |
| 1.3.2 | feat | 1.1.1 | `web/src/Switcher.tsx` |
| 1.3.3 | feat | 1.1.2 | `reader/src/tokens.ts` |
| 1.4.1 | feat | 1.1.5, 1.2.1, 1.3.1 | `reader/src/server.ts`, `web/src/poll.ts` |
| 1.4.2 | feat | 1.4.1 | `hooks/overseer-event.sh`, `reader/src/events.ts` |
| 1.5.1 | feat | 1.4.1 | `reader/src/infer.ts` |

`1.4.1` is the one later edit of `reader/src/server.ts`. Earlier tickets do not change that file. They export a function and a test.

```mermaid
flowchart LR
  t111["1.1.1 setup"]
  t112["1.1.2 seed"]
  t132["1.3.2 switch"]
  t113["1.1.3 git"]
  t114["1.1.4 pulse"]
  t133["1.3.3 tokens"]
  t115["1.1.5 graph"]
  t121["1.2.1 summary"]
  t131["1.3.1 counts"]
  t141["1.4.1 reload"]
  t142["1.4.2 hooks"]
  t151["1.5.1 infer"]
  t111 --> t112
  t111 --> t132
  t112 --> t113
  t112 --> t114
  t112 --> t133
  t113 --> t115
  t114 --> t115
  t113 --> t121
  t114 --> t121
  t113 --> t131
  t133 --> t131
  t115 --> t141
  t121 --> t141
  t131 --> t141
  t141 --> t142
  t141 --> t151
```

Build order:

- Batch 1: 1.1.1
- Batch 2: 1.1.2, 1.3.2
- Batch 3: 1.1.3, 1.1.4, 1.3.3
- Batch 4: 1.1.5, 1.2.1, 1.3.1
- Batch 5: 1.4.1
- Batch 6: 1.4.2, 1.5.1

Batch 5 is one ticket because it is the only task that wires the reader and the page together. The tasks before it own disjoint files. Batch 6 is parallel: hooks and inference do not share files.

Clocks, as an estimate. I have not timed a build.

- Agent execution time, one worker, all tickets in order: about 350 minutes. Setup, seed, git, and pulse are about 30 minutes each. The graph, the hooks, and inference are about 40 to 45 minutes each. The rest are about 20 to 25 minutes.
- Wall-clock time, one worker per ticket in a batch, no wait between batches: about 195 minutes. Each batch takes as long as its slowest ticket.
- The draft says the hooks ticket does not start until the graph has been looked at in the browser. That look is a check on ticket 1.4.1. It is not a pause between the earlier batches.
- There is no 2 hour cap on this project.

## 6. Testing & monitoring

### Tests

Each scenario in `.work/tickets.md` is one test. Reader tests do not touch the network. They use a temp folder for ticket files, a fake transcript, and a fake git result. The page tests render the graph JSON. No test writes into `async-pdf-processing` or `~/.cursor`.

### AI evals

Not needed: version 1 does not call a model. It only displays a model name already stored by Cursor. Inference mode uses file and commit rules, not a model prompt.
