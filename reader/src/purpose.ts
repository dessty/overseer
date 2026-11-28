import { agentLabel } from './names.js'
import { ticketKeyFromWorktree } from './infer.js'
import type { GraphNode } from './types.js'

const AGENT_PREFIX = 'agent:'

export function isAgentNode(node: Pick<GraphNode, 'key'>) {
  return node.key.startsWith(AGENT_PREFIX)
}

/** Short list/lane id: `Agent a59240b1`, never the raw `agent:<uuid>` key. */
export function agentDisplayKey(node: Pick<GraphNode, 'key' | 'sessionId'>) {
  if (!isAgentNode(node)) return node.key
  const id = node.sessionId ?? node.key.slice(AGENT_PREFIX.length)
  return `Agent ${id.slice(0, 8)}`
}

/**
 * Purpose text for an agent row:
 * chat name → linked ticket → last execution → Agent <id>.
 */
export function purposeForAgent(
  node: GraphNode,
  tickets: GraphNode[],
  names: Map<string, string>,
) {
  if (node.sessionId) {
    const named = names.get(node.sessionId)
    if (named) return named
  }
  const wbs = node.worktree ? ticketKeyFromWorktree(node.worktree) : null
  const ticket = wbs ? tickets.find((item) => item.key === wbs) : undefined
  if (ticket) return `On ${ticket.key}: ${ticket.title}`
  if (node.execution && node.execution !== 'not found') {
    return node.execution.length > 72
      ? `${node.execution.slice(0, 69)}...`
      : node.execution
  }
  return agentLabel(node.sessionId, names)
}

export function applyAgentPurpose(
  nodes: GraphNode[],
  names: Map<string, string> = new Map(),
) {
  const tickets = nodes.filter((node) => !isAgentNode(node))
  return nodes.map((node) => {
    if (!isAgentNode(node)) return node
    return { ...node, title: purposeForAgent(node, tickets, names) }
  })
}
