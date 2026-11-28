import type { GraphNode } from '@reader/types'

export function isAgentKey(key: string) {
  return key.startsWith('agent:')
}

/** List/panel label: WBS id, or `Agent a59240b1` for session rows. */
export function rowKey(node: Pick<GraphNode, 'key' | 'sessionId'>) {
  if (!isAgentKey(node.key)) return node.key
  const id = node.sessionId ?? node.key.slice('agent:'.length)
  return `Agent ${id.slice(0, 8)}`
}

export function isIdleAgent(node: GraphNode) {
  if (!isAgentKey(node.key)) return false
  if (node.state === 'failed') return true
  if (node.endedAt) return true
  return node.state !== 'in-progress'
}
