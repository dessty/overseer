/** Format a millisecond span as `4s`, `1m 05s`, or `1h 01m`. */
export function formatElapsed(ms: number) {
  const totalSec = Math.floor(Math.max(0, ms) / 1000)
  const hours = Math.floor(totalSec / 3600)
  const minutes = Math.floor((totalSec % 3600) / 60)
  const seconds = totalSec % 60
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m`
  }
  if (minutes > 0) {
    return `${minutes}m ${String(seconds).padStart(2, '0')}s`
  }
  return `${seconds}s`
}

/** Milliseconds between start and end (or now). Null when start is missing. */
export function elapsedMs(
  startedAt: string | null | undefined,
  endedAt: string | null | undefined,
  now: number,
) {
  if (!startedAt) return null
  const start = Date.parse(startedAt)
  if (Number.isNaN(start)) return null
  const end = endedAt ? Date.parse(endedAt) : now
  if (Number.isNaN(end)) return null
  return Math.max(0, end - start)
}

export function elapsedLabel(
  startedAt: string | null | undefined,
  endedAt: string | null | undefined,
  now: number,
) {
  const ms = elapsedMs(startedAt, endedAt, now)
  return ms === null ? 'not found' : formatElapsed(ms)
}
