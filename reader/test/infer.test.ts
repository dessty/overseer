import { describe, expect, it, vi } from 'vitest'
import { buildGraph } from '../src/build.js'

describe('inference mode', () => {
  it('keeps one node for two sessions on the same worktree and does not read tickets', () => {
    const readTickets = vi.fn(() => {
      throw new Error('opened tickets')
    })
    const graph = buildGraph({
      project: { id: 'p', name: 'P', root: '/tmp/p', mode: 'inference' },
      readTickets,
      ticketMarkdown: '### One\n- WBS: 1.9.1\n- After: none\n',
      sessions: [
        {
          sessionId: 'session-1',
          worktree: '/wt/web',
          branch: 'feat',
          files: ['a.ts'],
        },
        {
          sessionId: 'session-2',
          worktree: '/wt/web',
          branch: 'feat',
          files: ['b.ts'],
        },
      ],
    })
    expect(readTickets).not.toHaveBeenCalled()
    expect(graph.nodes).toHaveLength(1)
    expect(graph.edges).toEqual([])
    expect(graph.nodes[0].key).toBe('unit:/wt/web')
    expect(graph.nodes[0].key).not.toBe('session-1')
    expect(graph.nodes[0].key).not.toBe('1.9.1')
    expect(graph.nodes[0].sessionId).toBe('session-2')
    expect(graph.nodes[0].mode).toBe('inference')
    expect(graph.mode).toBe('inference')
  })

  it('builds one node from a hook line and does not read tickets', () => {
    const readTickets = vi.fn(() => {
      throw new Error('opened tickets')
    })
    const graph = buildGraph({
      project: { id: 'live', name: 'Live agents', root: '', mode: 'inference' },
      readTickets,
      events: [
        {
          at: 't',
          source: 'hook',
          kind: 'start',
          ticketId: null,
          sessionId: 'conv-1',
          worktree: '/Users/dessty/test',
          branch: null,
          detail: 'started',
          files: [],
          error: null,
        },
      ],
    })
    expect(readTickets).not.toHaveBeenCalled()
    expect(graph.nodes).toHaveLength(1)
    expect(graph.nodes[0].key).toBe('unit:/Users/dessty/test')
    expect(graph.nodes[0].state).toBe('in-progress')
    expect(graph.nodes[0].sessionId).toBe('conv-1')
  })

  it('seeds ticket nodes from the hook workspace', () => {
    const graph = buildGraph({
      project: { id: 'live', name: 'Live agents', root: '', mode: 'inference' },
      events: [
        {
          at: 't',
          source: 'hook',
          kind: 'start',
          ticketId: null,
          sessionId: 'conv-1',
          worktree: '/stub',
          branch: null,
          detail: 'started',
          files: [],
          error: null,
        },
      ],
      ticketsByRoot: {
        '/stub': [
          '- [x] 4.1.1 Add the manifest\n### Add the manifest\n- WBS: 4.1.1\n- After: none\n### Leave it pending\n- WBS: 4.1.2\n- After: 4.1.1\n',
        ],
      },
    })
    expect(
      graph.nodes
        .filter((node) => !node.key.startsWith('agent:'))
        .map((node) => [node.key, node.state]),
    ).toEqual([
      ['4.1.1', 'completed'],
      ['4.1.2', 'pending'],
    ])
    expect(graph.nodes.some((node) => node.key.startsWith('unit:'))).toBe(false)
    expect(graph.nodes.some((node) => node.key === 'agent:conv-1')).toBe(true)
  })

  it('marks a ticket in progress when the hook edits its file', () => {
    const graph = buildGraph({
      project: { id: 'live', name: 'Live agents', root: '', mode: 'inference' },
      events: [
        {
          at: 't',
          source: 'hook',
          kind: 'file',
          ticketId: null,
          sessionId: 'conv-1',
          worktree: '/stub',
          branch: null,
          detail: 'edited src/pending-note.ts',
          files: ['/stub/src/pending-note.ts'],
          error: null,
        },
      ],
      ticketsByRoot: {
        '/stub': [
          '### Leave a pending note\n- WBS: 4.1.4\n- After: none\n- Files: src/pending-note.ts\n',
        ],
      },
    })
    const ticket = graph.nodes.find((node) => node.key === '4.1.4')
    expect(ticket?.state).toBe('in-progress')
    expect(ticket?.pulse).toBe(true)
  })

  it('binds a WBS-prefixed worktree to its ticket without file edits', () => {
    const graph = buildGraph({
      project: {
        id: 'firedrill',
        name: 'FireDrill',
        root: '/Users/dessty/Dev/firedrill',
        mode: 'inference',
      },
      events: [
        {
          at: 't1',
          source: 'hook',
          kind: 'action',
          ticketId: null,
          sessionId: 'main-agent',
          worktree:
            '/Users/dessty/Dev/firedrill/.worktrees/1.1.1-monorepo-fake-stream',
          branch: 'chore/1.1.1',
          detail: 'git status',
          files: [],
          error: null,
        },
      ],
      ticketsByRoot: {
        '/Users/dessty/Dev/firedrill': [
          '### Set up monorepo\n- WBS: 1.1.1\n- After: none\n- Files: package.json\n### Build chat\n- WBS: 1.1.2\n- After: 1.1.1\n',
        ],
        '/Users/dessty/Dev/firedrill/.worktrees/1.1.1-monorepo-fake-stream': [
          '### Set up monorepo\n- WBS: 1.1.1\n- After: none\n- Files: package.json\n### Build chat\n- WBS: 1.1.2\n- After: 1.1.1\n',
        ],
      },
    })
    const ticket = graph.nodes.find((node) => node.key === '1.1.1')
    expect(ticket?.state).toBe('in-progress')
    expect(ticket?.pulse).toBe(true)
    expect(ticket?.sessionId).toBe('main-agent')
  })

  it('keeps a lane per live session when subagents share a ticket worktree', () => {
    const worktree =
      '/Users/dessty/Dev/firedrill/.worktrees/1.1.1-monorepo-fake-stream'
    const graph = buildGraph({
      project: {
        id: 'firedrill',
        name: 'FireDrill',
        root: '/Users/dessty/Dev/firedrill',
        mode: 'inference',
      },
      events: [
        {
          at: 't1',
          source: 'hook',
          kind: 'action',
          ticketId: null,
          sessionId: 'main-agent',
          worktree,
          branch: null,
          detail: 'spawn',
          files: [],
          error: null,
        },
        {
          at: 't2',
          source: 'hook',
          kind: 'action',
          ticketId: null,
          sessionId: 'sub-a',
          worktree,
          branch: null,
          detail: 'grep',
          files: [],
          error: null,
        },
        {
          at: 't3',
          source: 'hook',
          kind: 'action',
          ticketId: null,
          sessionId: 'sub-b',
          worktree,
          branch: null,
          detail: 'shell',
          files: [],
          error: null,
        },
      ],
      ticketsByRoot: {
        '/Users/dessty/Dev/firedrill': [
          '### Set up monorepo\n- WBS: 1.1.1\n- After: none\n- Files: package.json\n',
        ],
        [worktree]: [
          '### Set up monorepo\n- WBS: 1.1.1\n- After: none\n- Files: package.json\n',
        ],
      },
    })
    const sessions = new Set(
      graph.nodes.map((node) => node.sessionId).filter(Boolean),
    )
    expect(sessions).toEqual(new Set(['main-agent', 'sub-a', 'sub-b']))
    expect(graph.nodes.filter((node) => node.key.startsWith('agent:'))).toHaveLength(
      2,
    )
    expect(graph.nodes.find((node) => node.key === '1.1.1')?.state).toBe(
      'in-progress',
    )
  })
})
