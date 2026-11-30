import type { GraphNode } from '@reader/types'

export function isAgentKey(key: string) {
  return key.startsWith('agent:')
}

export function agentShortId(sessionId: string | null | undefined) {
  if (!sessionId) return null
  return `Agent ${sessionId.slice(0, 8)}`
}

/** List/panel label: WBS id, or `Agent a59240b1` for session rows. */
export function rowKey(node: Pick<GraphNode, 'key' | 'sessionId'>) {
  if (!isAgentKey(node.key)) return node.key
  return agentShortId(node.sessionId ?? node.key.slice('agent:'.length)) ?? node.key
}

/** Native hover text: purpose plus full session id when tied to an agent. */
export function rowHoverTitle(node: Pick<GraphNode, 'key' | 'title' | 'sessionId'>) {
  const parts = [rowKey(node), node.title]
  if (node.sessionId) parts.push(node.sessionId)
  return parts.filter(Boolean).join(' · ')
}

export function isIdleAgent(node: GraphNode) {
  if (!isAgentKey(node.key)) return false
  if (node.state === 'failed') return true
  if (node.endedAt) return true
  return node.state !== 'in-progress'
}
