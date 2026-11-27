# Overseer

The words for a read-only view of agent work. One project is on screen.

## Language

**Node**:
A unit of work in the graph, with a stable key. In SDLC mode the key is the ticket id. In inference mode the key is the work unit from the first session.
_Avoid_: session, task card

**Edge**:
A dependency from one node to another, taken from the plan.
_Avoid_: arrow, link

**Work unit**:
The thing a node stands for. A ticket, or a chunk of agent work inferred from activity.
_Avoid_: job, item

**Ingestion mode**:
One of two ways Overseer learns about work. They are never used at the same time.
_Avoid_: source, pipeline

**SDLC mode**:
Ingestion that reads the project's ticket file as the source of nodes and edges. SDLC means the explain, plan, build, and evals steps.
_Avoid_: plan mode

**Inference mode**:
Ingestion that derives work units from commits, file edits, and transcript patterns. It does not read a plan file.
_Avoid_: guess mode, auto mode

**Recoverable**:
A node whose session ended by a crash, a timeout, or a kill, while the transcript file is still there. A resume uses the same node.
_Avoid_: failed, stuck

**Curated summary**:
The click view of a node: files touched, decisions made, and open questions.
_Avoid_: transcript, log dump

**Worktree binding**:
The git worktree path and branch stored on a node. A diverged or unmerged branch is flagged.
_Avoid_: folder, checkout

**Active node**:
A node whose agent is working now. The default graph shows only these.
_Avoid_: selected, open

**Pulse**:
The visual cue on an in-progress node. Version 1 uses this instead of a progress percent.
_Avoid_: percent, progress bar

**Quiet**:
A flag on an in-progress node whose transcript has not grown for 2 minutes and that has no new commit. It is not a state.
_Avoid_: stalled, idle state
