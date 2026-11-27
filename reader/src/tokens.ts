import { existsSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import type { GraphNode } from './types.js'

export const TRACKING_COLUMNS = ['conversationId', 'model']

export type TokenRow = {
  conversationId: string
  model: string | null
}

export function readTokenRows(dbPath: string): TokenRow[] {
  if (!existsSync(dbPath)) return []
  const db = new DatabaseSync(dbPath, { readOnly: true })
  try {
    const columns = db
      .prepare(`PRAGMA table_info(ai_code_hashes)`)
      .all() as { name: string }[]
    const names = new Set(columns.map((column) => column.name))
    if (TRACKING_COLUMNS.some((column) => !names.has(column))) return []
    const rows = db
      .prepare(
        `SELECT conversationId, model FROM ai_code_hashes WHERE model IS NOT NULL`,
      )
      .all() as TokenRow[]
    const seen = new Map<string, string | null>()
    for (const row of rows) {
      if (!seen.has(row.conversationId)) seen.set(row.conversationId, row.model)
    }
    return [...seen.entries()].map(([conversationId, model]) => ({
      conversationId,
      model,
    }))
  } finally {
    db.close()
  }
}

export function attachTokens(nodes: GraphNode[], rows: TokenRow[]): GraphNode[] {
  const byConversation = new Map(rows.map((row) => [row.conversationId, row.model]))
  return nodes.map((node) => {
    const model =
      node.sessionId && byConversation.has(node.sessionId)
        ? byConversation.get(node.sessionId) ?? null
        : null
    return { ...node, model, tokens: 'not recorded' }
  })
}
