import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

// Only the macOS state path has been checked against a real Cursor install.
export function cursorPaths(home = homedir(), platform: NodeJS.Platform = process.platform) {
  const appData =
    platform === 'darwin'
      ? join(home, 'Library', 'Application Support', 'Cursor')
      : platform === 'win32'
        ? join(process.env.APPDATA ?? join(home, 'AppData', 'Roaming'), 'Cursor')
        : join(home, '.config', 'Cursor')
  return {
    stateDb: join(appData, 'User', 'globalStorage', 'state.vscdb'),
    trackingDb: join(home, '.cursor', 'ai-tracking', 'ai-code-tracking.db'),
    hooksJson: join(home, '.cursor', 'hooks.json'),
    projectsDir: join(home, '.cursor', 'projects'),
  }
}

export function openReadOnly(path: string) {
  return new DatabaseSync(path, { readOnly: true })
}

export function missingColumns(path: string, table: string, columns: string[]) {
  if (!existsSync(path)) return columns
  const db = openReadOnly(path)
  try {
    const found = new Set(
      (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map(
        (column) => column.name,
      ),
    )
    return columns.filter((column) => !found.has(column))
  } finally {
    db.close()
  }
}
