import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { attachTokens, readTokenRows } from '../src/tokens.js'
import { buildGraph } from '../src/build.js'
import type { GraphNode } from '../src/types.js'

function node(sessionId: string | null): GraphNode {
  return {
    key: '1.9.1',
    title: 'One',
    description: '',
    mode: 'sdlc',
    state: 'in-progress',
    pulse: true,
    quiet: false,
    sessionId,
    worktree: null,
    branch: null,
    diverged: false,
    unmerged: false,
    model: null,
    tokens: 'pending',
    files: [],
    decisions: [],
    openQuestions: [],
    execution: 'not found',
    workDone: 'not found',
    retried: false,
    startedAt: null,
    endedAt: null,
  }
}

describe('tokens', () => {
  it('shows the model tied to the node and not recorded tokens', () => {
    const dir = mkdtempSync(join(tmpdir(), 'overseer-db-'))
    const dbPath = join(dir, 'ai-code-tracking.db')
    const db = new DatabaseSync(dbPath)
    db.exec(`CREATE TABLE ai_code_hashes (
      hash TEXT,
      conversationId TEXT,
      model TEXT
    )`)
    db.prepare(
      `INSERT INTO ai_code_hashes (hash, conversationId, model) VALUES (?, ?, ?)`,
    ).run('h1', 'conv-1', 'grok-4.7')
    db.prepare(
      `INSERT INTO ai_code_hashes (hash, conversationId, model) VALUES (?, ?, ?)`,
    ).run('h2', 'conv-other', 'other-model')
    db.close()

    const rows = readTokenRows(dbPath)
    const [tied, loose] = attachTokens(
      [node('conv-1'), node(null)],
      rows,
    )
    expect(tied.model).toBe('grok-4.7')
    expect(tied.tokens).toBe('not recorded')
    expect(loose.model).toBeNull()
    expect(loose.tokens).toBe('not recorded')

    const graph = buildGraph({
      project: { id: 'p', name: 'P', root: '/tmp/p', mode: 'sdlc' },
      ticketMarkdown: '### One\n- WBS: 1.9.1\n- After: none\n',
      transcripts: [
        {
          path: '/t.jsonl',
          sessionId: 'conv-1',
          size: 5000,
          previousSize: 1,
          mtimeMs: Date.now(),
          worktreeNames: ['web'],
          ended: 'running',
        },
      ],
      tokenRows: rows,
    })
    const seeded = graph.nodes[0]
    seeded.worktree = '/wt/web'
    const again = attachTokens([{ ...seeded, sessionId: 'conv-1' }], rows)
    expect(again[0].tokens).toBe('not recorded')
    expect(again[0].model).toBe('grok-4.7')
    expect(String(again[0].tokens)).not.toMatch(/^\d+$/)
  })
})
