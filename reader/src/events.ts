import { markNodeEnded, markNodeRunning } from './timing.js'
import type { GraphNode, HookEvent } from './types.js'

const RAW = /"role"|"message"/

export function parseEvents(text: string): HookEvent[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line) as HookEvent)
}

function cleanDetail(detail: string) {
  if (!detail || RAW.test(detail)) return 'not found'
  return detail
}

export function applyEvents(
  nodes: GraphNode[],
  events: HookEvent[],
): { nodes: GraphNode[]; unassigned: string[] } {
  const next = nodes.map((node) => ({ ...node, files: [...node.files] }))
  const unassigned: string[] = []
  for (const event of events) {
    const bySession =
      event.sessionId &&
      next.find((item) => item.sessionId && item.sessionId === event.sessionId)
    const byWorktree =
      event.worktree &&
      next.find((item) => item.worktree === event.worktree)
    const node = event.ticketId
      ? next.find((item) => item.key === event.ticketId)
      : bySession || byWorktree
    if (!node) {
      unassigned.push(event.detail || event.at)
      continue
    }
    if (event.sessionId) node.sessionId = event.sessionId
    if (event.worktree) node.worktree = event.worktree
    if (event.branch) node.branch = event.branch
    if (event.files.length > 0) {
      node.files = [...new Set([...node.files, ...event.files])]
    }
    const detail = cleanDetail(event.detail)
    if (event.kind === 'start') {
      node.state = 'in-progress'
      node.pulse = true
      node.quiet = false
      node.retried = false
      markNodeRunning(node, event.at, Boolean(node.endedAt))
      if (detail !== 'not found') node.execution = detail
    } else if (event.kind === 'error') {
      node.state = 'failed'
      node.pulse = false
      node.quiet = false
      markNodeEnded(node, event.at)
      node.execution = cleanDetail(event.error ?? event.detail)
    } else if (event.kind === 'complete') {
      node.pulse = false
      markNodeEnded(node, event.at)
    } else if (event.kind === 'file' || event.kind === 'action') {
      if (node.state === 'pending') node.state = 'in-progress'
      markNodeRunning(node, event.at)
      if (detail !== 'not found') node.execution = detail
    }
  }
  return { nodes: next, unassigned }
}
