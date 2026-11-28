import { describe, expect, it } from 'vitest'
import { elapsedMs, formatElapsed } from './elapsed'

describe('elapsed', () => {
  it('formats seconds, minutes, and hours', () => {
    expect(formatElapsed(4_000)).toBe('4s')
    expect(formatElapsed(65_000)).toBe('1m 05s')
    expect(formatElapsed(3_661_000)).toBe('1h 01m')
  })

  it('uses endedAt when present, otherwise now', () => {
    const startedAt = '2026-11-27T16:00:00.000Z'
    const endedAt = '2026-11-27T16:02:14.000Z'
    expect(elapsedMs(startedAt, endedAt, Date.parse('2026-11-27T99:00:00.000Z'))).toBe(
      134_000,
    )
    expect(elapsedMs(startedAt, null, Date.parse('2026-11-27T16:00:30.000Z'))).toBe(30_000)
    expect(elapsedMs(null, null, 0)).toBeNull()
  })
})
