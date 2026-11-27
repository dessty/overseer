# Overseer model

Names follow `CONTEXT.md`. Diagrams use Mermaid.

## Class diagram

```mermaid
classDiagram
  class Project {
    id
    name
    root
    mode
    status
    completionCount
    completionTotal
    models
    tokens
  }
  class Node {
    key
    sessionId
    title
    mode
    state
    pulse
    quiet
    worktree
    branch
    diverged
    unmerged
    model
    tokens
    files
    decisions
    openQuestions
  }
  class Edge {
    from
    to
  }
  class Activity {
    at
    nodeId
    source
    kind
    detail
  }
  Project "1" --> "*" Node
  Node "1" --> "*" Edge
  Node "1" --> "*" Activity
```

A project has many nodes. An edge connects two node keys and exists only in SDLC mode. An activity line is one event. `status` and `completionCount` are computed when the page asks. They are not stored as a second record. `pulse` is true only while the node is in progress and the transcript is still growing.

## Data model (Entity/Relation diagram)

```mermaid
erDiagram
  PROJECT ||--o{ NODE : contains
  NODE ||--o{ EDGE : waits-on
  NODE ||--o{ ACTIVITY : receives
  PROJECT {
    string id
    string root
    string mode
  }
  NODE {
    string key
    string sessionId
    string state
    string worktree
    string branch
  }
  EDGE {
    string from
    string to
  }
  ACTIVITY {
    string at
    string nodeId
    string source
    string kind
  }
```

The reader keeps this in memory and writes a copy to `~/.overseer/graph.json`. Activity lines are appended to `~/.overseer/events.jsonl`. Both files sit outside the watched project. There is no database server.

## Component diagram

```mermaid
flowchart LR
  page[Web page]
  reader[Local reader]
  tickets[Ticket files]
  git[Git worktrees]
  transcripts[Transcript files]
  db[Tracking database]
  hooks[Hook scripts]
  log[Event log]
  page --> reader
  reader --> tickets
  reader --> git
  reader --> transcripts
  reader --> db
  reader --> log
  hooks --> log
```

The page talks only to the reader on `127.0.0.1`. The reader reads ticket files in SDLC mode, git, transcripts, and the tracking database. Hook scripts only append to the event log. The reader tails that log.

## Sequence diagram: Open one project

```mermaid
sequenceDiagram
  participant Page
  participant Reader
  participant Tickets
  participant Git
  Page->>Reader: GET /graph
  Reader->>Tickets: read WBS lines
  Tickets-->>Reader: pending nodes and edges
  Reader->>Git: worktree list and log
  Git-->>Reader: branch and merge flags
  Reader-->>Page: graph JSON
```

The page asks for one project. The reader seeds a node per ticket id, then fills branch and merge flags. The page draws only nodes that are in progress. The full graph is a second view of the same JSON.

## Sequence diagram: A hook line updates a node

```mermaid
sequenceDiagram
  participant Cursor
  participant Hook
  participant Log
  participant Reader
  participant Page
  Cursor->>Hook: event JSON on stdin
  Hook->>Log: append one line
  Hook-->>Cursor: exit 0
  Page->>Reader: GET /graph
  Reader->>Log: tail new lines
  Reader-->>Page: node in progress, pulsing
```

Cursor starts the hook. The hook appends one line and exits 0. It never exits 2. On the next 5 second reload, the reader applies the line. A start with a known key sets that node in progress. A line with no key stays unassigned.
