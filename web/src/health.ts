export type ReaderHealth = 'checking' | 'up' | 'down'

export const HEALTH_MS = 2500

export async function checkReaderHealth(reader: string): Promise<ReaderHealth> {
  try {
    const response = await fetch(`${reader}/health`)
    if (!response.ok) return 'down'
    const body = (await response.json()) as { ok?: boolean }
    return body.ok ? 'up' : 'down'
  } catch {
    return 'down'
  }
}
