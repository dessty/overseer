import { mkdirSync, writeFileSync } from 'node:fs'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { listTranscripts } from '../src/transcripts.js'

describe('transcripts', () => {
  it('lists only uuid transcript files under agent-transcripts', () => {
    const root = mkdtempSync(join(tmpdir(), 'overseer-tx-'))
    const id = 'a1b2c3d4-0000-4000-8000-000000000001'
    const dir = join(root, 'proj', 'agent-transcripts', id)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, `${id}.jsonl`), '{"ok":true}\n')
    mkdirSync(join(root, 'proj', 'agent-transcripts', 'not-a-uuid'), { recursive: true })
    writeFileSync(join(root, 'proj', 'agent-transcripts', 'readme.txt'), 'x')
    const listed = listTranscripts(root)
    expect(listed).toHaveLength(1)
    expect(listed[0].sessionId).toBe(id)
    expect(listed[0].project).toBe('proj')
    expect(listed[0].size).toBeGreaterThan(0)
  })

  it('returns nothing when the projects folder is missing', () => {
    expect(listTranscripts('/nowhere/projects')).toEqual([])
  })
})
