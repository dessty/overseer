import { describe, expect, it } from 'vitest'
import { projectsOrLive } from '../src/live.js'

describe('live project', () => {
  it('uses one inference project when projects.json is empty', () => {
    expect(projectsOrLive([])).toEqual([
      { id: 'live', name: 'Live agents', root: '', mode: 'inference' },
    ])
  })

  it('keeps a configured project list', () => {
    const configured = [
      {
        id: 'stub',
        name: 'Stub',
        root: '/Users/dessty/test',
        mode: 'sdlc' as const,
      },
    ]
    expect(projectsOrLive(configured)).toBe(configured)
  })
})