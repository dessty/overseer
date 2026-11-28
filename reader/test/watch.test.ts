import { describe, expect, it } from 'vitest'
import { applyWatch, type TranscriptSnap } from '../src/watch.js'
import type { GraphNode } from '../src/types.js'

const now = 1_700_000_000_000

function node(patch: Partial<GraphNode> = {}): GraphNode {
  return {
    key: '1.9.1',
    title: 'One',
    description: '',
    mode: 'sdlc',
    state: 'pending',
    pulse: false,
    quiet: false,
    sessionId: null,
    worktree: '/wt/web',
    branch: null,
    diverged: false,
    unmerged: false,
    model: null,
    tokens: 'not recorded',
    files: [],
    decisions: [],
    openQuestions: [],
    execution: 'not found',
    workDone: 'not found',
    retried: false,
    startedAt: null,
    endedAt: null,
    ...patch,
  }
}

function snap(patch: Partial<TranscriptSnap> = {}): TranscriptSnap {
  return {
    path: '/transcripts/a.jsonl',
    sessionId: 'session-1',
    size: 20,
    previousSize: 10,
    mtimeMs: now,
    worktreeNames: ['web'],
    ended: 'running',
    ...patch,
  }
}

describe('transcript watch', () => {
  it('sets in-progress and pulse when the file grew', () => {
    const result = applyWatch([node()], [snap()], now, new Set(), new Set())
    expect(result.nodes).toHaveLength(1)
    expect(result.nodes[0].state).toBe('in-progress')
    expect(result.nodes[0].pulse).toBe(true)
    expect(result.nodes[0].key).toBe('1.9.1')
    expect(result.nodes[0].sessionId).toBe('session-1')
  })

  it('stays in progress and quiet after 2 minutes with no commit', () => {
    const result = applyWatch(
      [node({ state: 'in-progress', sessionId: 'session-1' })],
      [snap({ size: 20, previousSize: 20, mtimeMs: now - 120_000 })],
      now,
      new Set(),
      new Set(),
    )
    expect(result.nodes[0].state).toBe('in-progress')
    expect(result.nodes[0].pulse).toBe(false)
    expect(result.nodes[0].quiet).toBe(true)
  })

  it('sets recoverable for crash, timeout, and kill, and not failed', () => {
    for (const ended of ['crash', 'timeout', 'kill'] as const) {
      const result = applyWatch([node()], [snap({ ended })], now, new Set(), new Set())
      expect(result.nodes[0].state).toBe('recoverable')
      expect(result.nodes[0].state).not.toBe('failed')
    }
  })

  it('leaves the node alone when two worktrees match', () => {
    const nodes = [
      node(),
      node({ key: '1.10.2', worktree: '/wt/api' }),
    ]
    const result = applyWatch(
      nodes,
      [snap({ worktreeNames: ['web', 'api'] })],
      now,
      new Set(),
      new Set(),
    )
    expect(result.unassigned).toEqual(['/transcripts/a.jsonl'])
    expect(result.nodes[0].state).toBe('pending')
    expect(result.nodes[1].state).toBe('pending')
  })

  it('keeps the same node when a second session id arrives', () => {
    const first = applyWatch([node()], [snap()], now, new Set(), new Set())
    const second = applyWatch(
      first.nodes,
      [snap({ sessionId: 'session-2', size: 30, previousSize: 20 })],
      now,
      new Set(),
      new Set(),
    )
    expect(second.nodes).toHaveLength(1)
    expect(second.nodes[0].key).toBe('1.9.1')
    expect(second.nodes[0].sessionId).toBe('session-2')
  })

  it('does not let the transcript override a hook for the same ticket', () => {
    const result = applyWatch(
      [node()],
      [snap({ ended: 'crash' })],
      now,
      new Set(['1.9.1']),
      new Set(),
    )
    expect(result.nodes[0].state).toBe('pending')
  })
})
