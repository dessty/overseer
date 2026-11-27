import { mkdtempSync, readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/server.js'
import { emptyGraph } from '../src/types.js'

describe('local reader', () => {
  it('GET /health on 127.0.0.1 returns 200', async () => {
    const app = createApp()
    const running = await app.listen(0)
    const response = await fetch(`http://127.0.0.1:${running.port}/health`)
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ ok: true, hooks: 'off' })
    await running.close()
  })

  it('refuses to listen on 0.0.0.0', async () => {
    const app = createApp()
    await expect(app.listen(0, '0.0.0.0')).rejects.toThrow(/127\.0\.0\.1/)
  })

  it('GET /graph is empty when no project is configured', async () => {
    const app = createApp()
    const running = await app.listen(0)
    const response = await fetch(`http://127.0.0.1:${running.port}/graph`)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(emptyGraph())
    await running.close()
  })

  it('does not write a file inside the watched project', async () => {
    const root = mkdtempSync(join(tmpdir(), 'overseer-project-'))
    writeFileSync(join(root, 'keep.txt'), 'a')
    const app = createApp({
      projects: [
        { id: 'async-pdf-processing', name: 'Async PDF', root, mode: 'sdlc' },
      ],
      graphFor: () => emptyGraph(),
    })
    const running = await app.listen(0)
    await fetch(`http://127.0.0.1:${running.port}/graph?project=async-pdf-processing`)
    expect(readdirSync(root)).toEqual(['keep.txt'])
    expect(readFileSync(join(root, 'keep.txt'), 'utf8')).toBe('a')
    await running.close()
  })

  it('has no write route', async () => {
    const app = createApp()
    const running = await app.listen(0)
    const response = await fetch(`http://127.0.0.1:${running.port}/graph`, {
      method: 'POST',
    })
    expect(response.status).toBe(405)
    await running.close()
  })
})
