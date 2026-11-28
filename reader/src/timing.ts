import type { GraphNode } from './types.js'

/** First activity sets startedAt. A fresh start after an end resets the clock. */
export function markNodeRunning(node: GraphNode, at: string, restart = false) {
  if (restart || !node.startedAt) node.startedAt = at
  if (restart) node.endedAt = null
}

export function markNodeEnded(node: GraphNode, at: string) {
  if (!node.startedAt) node.startedAt = at
  if (!node.endedAt) node.endedAt = at
}
