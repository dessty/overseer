import type { GraphNode, HookEvent } from './types.js'

export type InferenceSession = {
  sessionId: string
  worktree: string
  branch: string | null
  files: string[]
  title?: string
}

export function workUnitKey(worktree: string) {
  return `unit:${worktree}`
}

export function agentUnitKey(sessionId: string) {
  return `agent:${sessionId}`
}

/** WBS id at the start of the worktree folder, e.g. `1.1.1-monorepo`. */
export function ticketKeyFromWorktree(worktree: string) {
  const base = worktree.split('/').filter(Boolean).pop() ?? ''
  return base.match(/^(\d+(?:\.\d+)+)\b/)?.[1] ?? null
}

export function sessionsFromEvents(events: HookEvent[]): InferenceSession[] {
  return events.flatMap((event) => {
    if (!event.worktree) return []
    return [
      {
        sessionId: event.sessionId ?? '',
        worktree: event.worktree,
        branch: event.branch,
        files: event.files,
      },
    ]
  })
}

function blankInferenceNode(
  key: string,
  title: string,
  session: InferenceSession,
): GraphNode {
  return {
    key,
    title,
    description: '',
    mode: 'inference',
    state: 'in-progress',
    pulse: true,
    quiet: false,
    sessionId: session.sessionId,
    worktree: session.worktree,
    branch: session.branch,
    diverged: false,
    unmerged: false,
    model: null,
    tokens: 'not recorded',
    files: [...session.files],
    decisions: [],
    openQuestions: [],
    execution: 'not found',
    workDone: 'not found',
    retried: false,
    startedAt: null,
    endedAt: null,
  }
}

export function inferSessions(sessions: InferenceSession[]): GraphNode[] {
  const seen = new Map<string, GraphNode>()
  for (const session of sessions) {
    const key = workUnitKey(session.worktree)
    const existing = seen.get(key)
    if (existing) {
      existing.sessionId = session.sessionId
      existing.files = [...new Set([...existing.files, ...session.files])]
      if (session.branch) existing.branch = session.branch
      continue
    }
    const name = session.worktree.split('/').filter(Boolean).pop() ?? 'run'
    seen.set(
      key,
      blankInferenceNode(key, session.title || name, session),
    )
  }
  return [...seen.values()]
}

/** One node per session so each live agent gets its own lane. */
export function inferAgentSessions(sessions: InferenceSession[]): GraphNode[] {
  const seen = new Map<string, GraphNode>()
  for (const session of sessions) {
    if (!session.sessionId) continue
    const key = agentUnitKey(session.sessionId)
    const existing = seen.get(key)
    if (existing) {
      existing.files = [...new Set([...existing.files, ...session.files])]
      if (session.branch) existing.branch = session.branch
      existing.worktree = session.worktree
      continue
    }
    const name = session.worktree.split('/').filter(Boolean).pop() ?? 'agent'
    seen.set(
      key,
      blankInferenceNode(key, session.title || name, session),
    )
  }
  return [...seen.values()]
}
