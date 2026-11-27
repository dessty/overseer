import type { GraphEdge, GraphNode } from '@reader/types'

export type Lane = {
  id: string
  label: string
  title: string
  detail: string
  nodes: GraphNode[]
  edges: GraphEdge[]
}

const NO_AGENT = 'none'

// The reader stores no agent or chat name, so the label is built from the session id.
export function agentLabel(sessionId: string | null) {
  return sessionId ? `Agent ${sessionId.slice(0, 8)}` : 'Not tied to an agent'
}

function laneDetail(nodes: GraphNode[]) {
  const bound = nodes.find((node) => node.worktree || node.branch)
  if (!bound) return ''
  const folder = bound.worktree?.split('/').filter(Boolean).pop()
  return [folder, bound.branch].filter(Boolean).join(' · ')
}

export function lanesOf(nodes: GraphNode[], edges: GraphEdge[]): Lane[] {
  const groups = new Map<string, GraphNode[]>()
  for (const node of nodes) {
    const id = node.sessionId ?? NO_AGENT
    groups.set(id, [...(groups.get(id) ?? []), node])
  }
  const ids = [...groups.keys()].filter((id) => id !== NO_AGENT)
  if (groups.has(NO_AGENT)) ids.push(NO_AGENT)
  return ids.map((id) => {
    const laneNodes = groups.get(id) ?? []
    const keys = new Set(laneNodes.map((node) => node.key))
    const sessionId = id === NO_AGENT ? null : id
    return {
      id,
      label: agentLabel(sessionId),
      title: sessionId ?? '',
      detail: laneDetail(laneNodes),
      nodes: laneNodes,
      edges: edges.filter((edge) => keys.has(edge.from) && keys.has(edge.to)),
    }
  })
}
