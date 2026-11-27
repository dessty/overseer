import type { GraphEdge, GraphNode } from './types.js'

export type Seed = {
  nodes: Array<
    Pick<
      GraphNode,
      'key' | 'title' | 'description' | 'state' | 'files' | 'openQuestions'
    >
  >
  edges: Array<Pick<GraphEdge, 'from' | 'to'>>
}

const TICKET = /^###\s+(.+)$/m
const WBS = /^-\s+WBS:\s+(\S+)\s*$/m
const AFTER = /^-\s+After:\s*(.*)\s*$/m
const GOAL = /^-\s+Goal:\s+(.+)$/m
const AGENT_DOES = /^-\s+Agent does:\s+(.+)$/m

export function seedTicketFiles(parts: string[]): Seed {
  const combined = parts.join('\n\n')
  const blocks = combined.split(/\n(?=###\s+)/)
  const parsed: Seed['nodes'] = []
  const after = new Map<string, string>()
  const seen = new Set<string>()
  const order: string[] = []

  for (const block of blocks) {
    const title = block.match(TICKET)?.[1]?.trim()
    const key = block.match(WBS)?.[1]
    if (!title || !key || seen.has(key)) continue
    seen.add(key)
    const files = [
      ...block.matchAll(/^- Files:\s+(.+)$/gm),
    ].flatMap((match) => match[1].split(',').map((file) => file.trim()).filter(Boolean))
    const questions = block
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.endsWith('?'))
      .map((line) => line.replace(/^- /, ''))
    const answered = block.split('\n').some((line) => /^-\s+Answer:/i.test(line.trim()))
    const description =
      block.match(GOAL)?.[1]?.trim() ||
      block.match(AGENT_DOES)?.[1]?.trim() ||
      ''
    order.push(key)
    after.set(key, (block.match(AFTER)?.[1] ?? '').trim())
    parsed.push({
      key,
      title,
      description,
      state: new RegExp(`- \\[[xX]\\] ${escapeRegExp(key)}\\b`).test(combined)
        ? 'completed'
        : 'pending',
      files,
      openQuestions: answered ? [] : questions,
    })
  }

  const edges: Seed['edges'] = []
  for (const key of order) {
    const raw = after.get(key) ?? ''
    if (raw === '' || raw === 'none') {
      if (raw === 'none') continue
      const index = order.indexOf(key)
      if (index > 0) edges.push({ from: order[index - 1], to: key })
      continue
    }
    for (const parent of raw.split(',').map((item) => item.trim()).filter(Boolean)) {
      if (parent !== 'none') edges.push({ from: parent, to: key })
    }
  }
  return { nodes: parsed, edges }
}

export function seedTickets(markdown: string): Seed {
  return seedTicketFiles([markdown])
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
