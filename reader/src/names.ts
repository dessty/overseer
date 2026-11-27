import { existsSync } from 'node:fs'
import { missingColumns, openReadOnly } from './cursor.js'

export const NAME_COLUMNS = ['composerId', 'value']

export function readAgentNames(dbPath: string): Map<string, string> {
  if (!existsSync(dbPath) || missingColumns(dbPath, 'composerHeaders', NAME_COLUMNS).length > 0) {
    return new Map()
  }
  const db = openReadOnly(dbPath)
  try {
    const rows = db
      .prepare(
        `SELECT composerId, json_extract(value, '$.name') AS name
         FROM composerHeaders
         WHERE json_valid(value) AND json_extract(value, '$.name') <> ''`,
      )
      .all() as { composerId: string; name: string }[]
    return new Map(rows.map((row) => [row.composerId, String(row.name)]))
  } finally {
    db.close()
  }
}

export function agentLabel(sessionId: string | null, names: Map<string, string>) {
  if (!sessionId) return 'Not tied to an agent'
  return names.get(sessionId) ?? `Agent ${sessionId.slice(0, 8)}`
}
