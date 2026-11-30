import { QUIET_MS } from './quiet.js'
import type { GraphNode } from './types.js'

export type TranscriptSnap = {
  path: string
  sessionId: string
  size: number
  previousSize: number
  mtimeMs: number
  worktreeNames: string[]
  ended: 'running' | 'crash' | 'timeout' | 'kill' | 'ok'
}

function matches(node: GraphNode, name: string) {
  if (!node.worktree) return false
  return node.worktree === name || node.worktree.endsWith(`/${name}`)
}

export function applyWatch(
  nodes: GraphNode[],
  transcripts: TranscriptSnap[],
  now: number,
  hookKeys: Set<string>,
  freshCommitKeys: Set<string>,
): { nodes: GraphNode[]; unassigned: string[] } {
  const next = nodes.map((node) => ({ ...node }))
  const unassigned: string[] = []

  for (const transcript of transcripts) {
    const keys = next
      .filter((node) => transcript.worktreeNames.some((name) => matches(node, name)))
      .map((node) => node.key)
    if (keys.length !== 1) {
      unassigned.push(transcript.path)
      continue
    }
    const node = next.find((item) => item.key === keys[0])
    if (!node || hookKeys.has(node.key)) continue
    node.sessionId = transcript.sessionId
    if (transcript.ended === 'crash' || transcript.ended === 'timeout' || transcript.ended === 'kill') {
      node.state = 'recoverable'
      node.pulse = false
      node.quiet = false
      continue
    }
    const grew = transcript.size > transcript.previousSize
    if (grew) {
      node.state = node.state === 'completed' ? node.state : 'in-progress'
      node.pulse = node.state === 'in-progress'
      node.quiet = false
      continue
    }
    const stale = now - transcript.mtimeMs >= QUIET_MS
    if (
      node.state === 'in-progress' &&
      stale &&
      !freshCommitKeys.has(node.key)
    ) {
      node.pulse = false
      node.quiet = true
    }
  }

  return { nodes: next, unassigned }
}
