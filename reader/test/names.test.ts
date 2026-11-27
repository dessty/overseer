import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { cursorPaths, missingColumns } from '../src/cursor.js'
import { agentLabel, readAgentNames } from '../src/names.js'

function stateDb(rows: Array<[string, Record<string, unknown>]>) {
  const dir = mkdtempSync(join(tmpdir(), 'overseer-state-'))
  const path = join(dir, 'state.vscdb')
  const db = new DatabaseSync(path)
  db.exec(`CREATE TABLE composerHeaders (composerId TEXT PRIMARY KEY, value TEXT, isSubagent INTEGER)`)
  for (const [id, value] of rows) {
    db.prepare(`INSERT INTO composerHeaders (composerId, value, isSubagent) VALUES (?, ?, 0)`).run(
      id,
      JSON.stringify(value),
    )
  }
  db.close()
  return path
}

describe('agent names', () => {
  it('maps a composer id to its chat name and skips empty names', () => {
    const path = stateDb([
      ['a1b2c3d4-0000-4000-8000-000000000001', { name: 'Fix the reader' }],
      ['e5f6a7b8-0000-4000-8000-000000000002', { name: '' }],
      ['9c8d7e6f-0000-4000-8000-000000000003', {}],
    ])
    const names = readAgentNames(path)
    expect([...names.entries()]).toEqual([
      ['a1b2c3d4-0000-4000-8000-000000000001', 'Fix the reader'],
    ])
  })

  it('falls back to the short id when a chat has no name', () => {
    const names = new Map([['a1b2c3d4-0000-4000-8000-000000000001', 'Fix the reader']])
    expect(agentLabel('a1b2c3d4-0000-4000-8000-000000000001', names)).toBe('Fix the reader')
    expect(agentLabel('e5f6a7b8-0000-4000-8000-000000000002', names)).toBe('Agent e5f6a7b8')
    expect(agentLabel(null, names)).toBe('Not tied to an agent')
  })

  it('returns no names when the file or the table is missing', () => {
    expect(readAgentNames('/nowhere/state.vscdb').size).toBe(0)
    const dir = mkdtempSync(join(tmpdir(), 'overseer-state-'))
    const path = join(dir, 'state.vscdb')
    new DatabaseSync(path).close()
    expect(readAgentNames(path).size).toBe(0)
    expect(missingColumns(path, 'composerHeaders', ['composerId', 'value'])).toEqual([
      'composerId',
      'value',
    ])
  })
})

describe('cursor paths', () => {
  it('uses the macOS Application Support folder for the state database', () => {
    expect(cursorPaths('/Users/me', 'darwin').stateDb).toBe(
      '/Users/me/Library/Application Support/Cursor/User/globalStorage/state.vscdb',
    )
    expect(cursorPaths('/home/me', 'linux').stateDb).toBe(
      '/home/me/.config/Cursor/User/globalStorage/state.vscdb',
    )
    expect(cursorPaths('/Users/me', 'darwin').trackingDb).toBe(
      '/Users/me/.cursor/ai-tracking/ai-code-tracking.db',
    )
    expect(cursorPaths('/Users/me', 'darwin').projectsDir).toBe('/Users/me/.cursor/projects')
  })
})
