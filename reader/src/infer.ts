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
    seen.set(key, {
      key,
      title: session.title || name,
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
    })
  }
  return [...seen.values()]
}
