import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

export type TranscriptFile = {
  sessionId: string
  project: string
  path: string
  size: number
  mtimeMs: number
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function listTranscripts(projectsDir: string): TranscriptFile[] {
  let projects: string[]
  try {
    projects = readdirSync(projectsDir)
  } catch {
    return []
  }
  const out: TranscriptFile[] = []
  for (const project of projects) {
    const dir = join(projectsDir, project, 'agent-transcripts')
    let entries: string[]
    try {
      entries = readdirSync(dir)
    } catch {
      continue
    }
    for (const entry of entries) {
      if (!UUID.test(entry)) continue
      const path = join(dir, entry)
      let nested: string[]
      try {
        nested = readdirSync(path)
      } catch {
        continue
      }
      const file = nested.find((name) => name === `${entry}.jsonl`)
      if (!file) continue
      const full = join(path, file)
      try {
        const stat = statSync(full)
        out.push({
          sessionId: entry,
          project,
          path: full,
          size: stat.size,
          mtimeMs: stat.mtimeMs,
        })
      } catch {
        continue
      }
    }
  }
  return out
}
