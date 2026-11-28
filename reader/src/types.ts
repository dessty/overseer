export type Mode = 'sdlc' | 'inference'

export type NodeState =
  | 'pending'
  | 'in-progress'
  | 'completed'
  | 'failed'
  | 'recoverable'

export type ProjectConfig = {
  id: string
  name: string
  root: string
  mode: Mode
}

export type GraphNode = {
  key: string
  title: string
  /** Goal or Agent does from the ticket. Empty string means not found. */
  description: string
  mode: Mode
  state: NodeState
  pulse: boolean
  quiet: boolean
  sessionId: string | null
  worktree: string | null
  branch: string | null
  diverged: boolean
  unmerged: boolean
  model: string | null
  tokens: string
  files: string[]
  decisions: string[]
  openQuestions: string[]
  execution: string
  workDone: string
  retried: boolean
  /** ISO time of the first hook activity for this run. */
  startedAt: string | null
  /** ISO time when the run completed or failed. Null while still running. */
  endedAt: string | null
  /** Present only so tests can prove the page never renders it. */
  rawLog?: string
}

export type GraphEdge = {
  from: string
  to: string
  active: boolean
}

export type GraphCounts = {
  pending: number
  inProgress: number
  completed: number
  failed: number
  recoverable: number
}

export type Graph = {
  projectId: string
  projectName: string
  mode: Mode
  status: 'done' | 'in-progress'
  completionCount: number
  completionTotal: number
  counts: GraphCounts
  models: string[]
  tokens: string
  hooks: 'on' | 'off'
  nodes: GraphNode[]
  edges: GraphEdge[]
  unassigned: string[]
}

export type HookEvent = {
  at: string
  source: string
  kind: 'start' | 'action' | 'file' | 'complete' | 'error'
  ticketId: string | null
  sessionId: string | null
  worktree: string | null
  branch: string | null
  detail: string
  files: string[]
  error: string | null
}

export function emptyGraph(project?: Partial<ProjectConfig>): Graph {
  return {
    projectId: project?.id ?? '',
    projectName: project?.name ?? '',
    mode: project?.mode ?? 'sdlc',
    status: 'in-progress',
    completionCount: 0,
    completionTotal: 0,
    counts: {
      pending: 0,
      inProgress: 0,
      completed: 0,
      failed: 0,
      recoverable: 0,
    },
    models: [],
    tokens: 'not recorded',
    hooks: 'off',
    nodes: [],
    edges: [],
    unassigned: [],
  }
}
