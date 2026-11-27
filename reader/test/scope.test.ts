import { describe, expect, it } from 'vitest'
import {
  filterEventsForProject,
  inferenceRoots,
  worktreeBelongsTo,
} from '../src/scope.js'

describe('project scope', () => {
  it('matches the project root and paths under it', () => {
    expect(worktreeBelongsTo('/Users/dessty/Dev/firedrill', '/Users/dessty/Dev/firedrill')).toBe(
      true,
    )
    expect(
      worktreeBelongsTo('/Users/dessty/Dev/firedrill/packages/web', '/Users/dessty/Dev/firedrill'),
    ).toBe(true)
    expect(worktreeBelongsTo('/Users/dessty/Dev/overseer', '/Users/dessty/Dev/firedrill')).toBe(
      false,
    )
  })

  it('matches every worktree when the project root is empty', () => {
    expect(worktreeBelongsTo('/any/path', '')).toBe(true)
  })

  it('keeps the project root and only event worktrees under it', () => {
    expect(
      inferenceRoots('/Users/dessty/Dev/firedrill', [
        '/Users/dessty/Dev/overseer',
        '/Users/dessty/Dev/firedrill',
        '/Users/dessty/Dev/firedrill/packages/web',
      ]),
    ).toEqual([
      '/Users/dessty/Dev/firedrill',
      '/Users/dessty/Dev/firedrill/packages/web',
    ])
  })

  it('keeps all event worktrees for the live project with an empty root', () => {
    expect(inferenceRoots('', ['/a', '/b'])).toEqual(['/a', '/b'])
  })

  it('drops events whose worktree is outside the project', () => {
    const events = [
      { worktree: '/Users/dessty/Dev/firedrill' },
      { worktree: '/Users/dessty/Dev/overseer' },
      { worktree: null },
    ]
    expect(filterEventsForProject(events, '/Users/dessty/Dev/firedrill')).toEqual([
      { worktree: '/Users/dessty/Dev/firedrill' },
      { worktree: null },
    ])
  })
})
