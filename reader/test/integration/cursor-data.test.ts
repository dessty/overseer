/**
 * Integration tests against real local Cursor data.
 * They open Cursor's SQLite files and disk paths, not mocks.
 * Skip only with OVERSEER_SKIP_CURSOR_INTEGRATION=1.
 * Otherwise missing paths or schema changes fail the build.
 */
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cursorPaths, missingColumns, openReadOnly } from '../../src/cursor.js'
import { parseEvents } from '../../src/events.js'
import { agentLabel, NAME_COLUMNS, readAgentNames } from '../../src/names.js'
import { attachTokens, readTokenRows, TRACKING_COLUMNS } from '../../src/tokens.js'
import { listTranscripts } from '../../src/transcripts.js'
import type { GraphNode } from '../../src/types.js'

const skip = process.env.OVERSEER_SKIP_CURSOR_INTEGRATION === '1'
const paths = cursorPaths()
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const COMPOSER_ID = /^(bc-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function requirePath(path: string, label: string) {
  expect(existsSync(path), `${label} missing at ${path}. Cursor schema or path changed.`).toBe(true)
}

describe.skipIf(skip)('cursor integration: state.vscdb composerHeaders', () => {
  it('opens composerHeaders read-only with the expected columns', () => {
    requirePath(paths.stateDb, 'Cursor state database')
    const missing = missingColumns(paths.stateDb, 'composerHeaders', NAME_COLUMNS)
    expect(
      missing,
      `composerHeaders missing columns ${missing.join(', ')}. Cursor schema changed.`,
    ).toEqual([])
    const db = openReadOnly(paths.stateDb)
    try {
      const count = (
        db.prepare(`SELECT count(*) AS n FROM composerHeaders`).get() as { n: number }
      ).n
      expect(count).toBeGreaterThan(0)
      expect(() => db.exec(`INSERT INTO composerHeaders (composerId, value) VALUES ('x', '{}')`)).toThrow()
    } finally {
      db.close()
    }
  })

  it('looks up chat names by composerId and falls back to a short id', () => {
    requirePath(paths.stateDb, 'Cursor state database')
    const names = readAgentNames(paths.stateDb)
    expect(names.size).toBeGreaterThan(0)
    for (const [id, name] of names) {
      expect(id).toMatch(COMPOSER_ID)
      expect(name.trim().length).toBeGreaterThan(0)
    }
    const [id, name] = [...names.entries()][0]
    expect(agentLabel(id, names)).toBe(name)
    expect(agentLabel('ffffffff-ffff-4fff-8fff-ffffffffffff', names)).toBe('Agent ffffffff')
    expect(agentLabel(null, names)).toBe('Not tied to an agent')
  })
})

describe.skipIf(skip)('cursor integration: tracking database models', () => {
  it('maps conversationId to model through readTokenRows', () => {
    requirePath(paths.trackingDb, 'Cursor tracking database')
    const missing = missingColumns(paths.trackingDb, 'ai_code_hashes', TRACKING_COLUMNS)
    expect(
      missing,
      `ai_code_hashes missing columns ${missing.join(', ')}. Cursor schema changed.`,
    ).toEqual([])
    const rows = readTokenRows(paths.trackingDb)
    expect(rows.length).toBeGreaterThan(0)
    for (const row of rows) {
      expect(row.conversationId).toMatch(UUID)
      expect(row.model && row.model.length).toBeGreaterThan(0)
    }
    const sample = rows[0]
    const node: GraphNode = {
      key: '1.0.0',
      title: 'probe',
      description: '',
      mode: 'sdlc',
      state: 'in-progress',
      pulse: true,
      quiet: false,
      sessionId: sample.conversationId,
      worktree: null,
      branch: null,
      diverged: false,
      unmerged: false,
      model: null,
      tokens: 'not recorded',
      files: [],
      decisions: [],
      openQuestions: [],
      execution: 'not found',
      workDone: 'not found',
      retried: false,
      startedAt: null,
      endedAt: null,
    }
    const [tied] = attachTokens([node], rows)
    expect(tied.model).toBe(sample.model)
    expect(tied.tokens).toBe('not recorded')
  })

  it('ties tracking conversation ids to composerHeaders ids', () => {
    requirePath(paths.stateDb, 'Cursor state database')
    requirePath(paths.trackingDb, 'Cursor tracking database')
    const composers = new Set(readAgentNames(paths.stateDb).keys())
    const db = openReadOnly(paths.stateDb)
    try {
      const all = (
        db.prepare(`SELECT composerId FROM composerHeaders`).all() as { composerId: string }[]
      ).map((row) => row.composerId)
      for (const id of all) composers.add(id)
    } finally {
      db.close()
    }
    const rows = readTokenRows(paths.trackingDb)
    const hits = rows.filter((row) => composers.has(row.conversationId))
    expect(hits.length).toBe(rows.length)
  })
})

describe.skipIf(skip)('cursor integration: transcripts and hook events', () => {
  it('finds transcript files whose session ids match composerHeaders', () => {
    requirePath(paths.projectsDir, 'Cursor projects directory')
    const listed = listTranscripts(paths.projectsDir)
    expect(listed.length).toBeGreaterThan(0)
    const composers = new Set(
      (
        openAndAllComposerIds(paths.stateDb)
      ),
    )
    for (const file of listed) {
      expect(file.sessionId).toMatch(UUID)
      expect(composers.has(file.sessionId), `transcript ${file.sessionId} not in composerHeaders`).toBe(
        true,
      )
      expect(file.size).toBeGreaterThan(0)
    }
  })

  it('parses ~/.overseer/events.jsonl and matches session ids to composerHeaders', () => {
    const eventsPath = join(homedir(), '.overseer', 'events.jsonl')
    requirePath(eventsPath, 'Overseer events log')
    requirePath(paths.hooksJson, 'Cursor hooks.json')
    const hooks = JSON.parse(readFileSync(paths.hooksJson, 'utf8')) as {
      hooks?: Record<string, unknown>
    }
    expect(hooks.hooks && Object.keys(hooks.hooks).length).toBeGreaterThan(0)
    expect(readFileSync(paths.hooksJson, 'utf8')).toContain('overseer-event.sh')
    const events = parseEvents(readFileSync(eventsPath, 'utf8'))
    expect(events.length).toBeGreaterThan(0)
    const composers = new Set(openAndAllComposerIds(paths.stateDb))
    const withSession = events.filter((event) => event.sessionId)
    expect(withSession.length).toBeGreaterThan(0)
    for (const event of withSession) {
      expect(event.sessionId).toMatch(UUID)
      expect(
        composers.has(event.sessionId!),
        `event session ${event.sessionId} not in composerHeaders`,
      ).toBe(true)
    }
  })
})

function openAndAllComposerIds(stateDb: string) {
  requirePath(stateDb, 'Cursor state database')
  const db = openReadOnly(stateDb)
  try {
    return (db.prepare(`SELECT composerId FROM composerHeaders`).all() as { composerId: string }[]).map(
      (row) => row.composerId,
    )
  } finally {
    db.close()
  }
}
