import { ticketKeyFromWorktree } from './infer.js'
import type { GraphNode, HookEvent } from './types.js'

/** Same window as transcript watch: no activity for this long means quiet. */
export const QUIET_MS = 2 * 60 * 1000

function eventTime(at: string) {
  const ms = Date.parse(at)
  return Number.isNaN(ms) ? 0 : ms
}

/** Last activity time per session id and ticket key. */
export function lastActivityByNode(events: HookEvent[]) {
  const bySession = new Map<string, number>()
  const byTicket = new Map<string, number>()
  for (const event of events) {
    const at = eventTime(event.at)
    if (!at) continue
    if (event.sessionId) {
      bySession.set(event.sessionId, Math.max(bySession.get(event.sessionId) ?? 0, at))
    }
    if (event.ticketId) {
      byTicket.set(event.ticketId, Math.max(byTicket.get(event.ticketId) ?? 0, at))
    }
    if (event.worktree) {
      const wbs = ticketKeyFromWorktree(event.worktree)
      if (wbs) byTicket.set(wbs, Math.max(byTicket.get(wbs) ?? 0, at))
    }
  }
  return { bySession, byTicket }
}

/** Drop pulse and set quiet when in-progress work has gone silent. */
export function applyQuiet(
  nodes: GraphNode[],
  events: HookEvent[],
  now: number,
): GraphNode[] {
  const { bySession, byTicket } = lastActivityByNode(events)
  return nodes.map((node) => {
    if (node.state !== 'in-progress' || node.endedAt) return node
    let latest = 0
    if (node.sessionId) latest = Math.max(latest, bySession.get(node.sessionId) ?? 0)
    latest = Math.max(latest, byTicket.get(node.key) ?? 0)
    if (!latest && node.startedAt) latest = eventTime(node.startedAt)
    if (!latest) return node
    if (now - latest < QUIET_MS) return node
    return { ...node, pulse: false, quiet: true }
  })
}
