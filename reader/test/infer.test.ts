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
    expect(graph.nodes.map((node) => [node.key, node.state])).toEqual([
      ['4.1.1', 'completed'],
      ['4.1.2', 'pending'],
    ])
    expect(graph.nodes.some((node) => node.key.startsWith('unit:'))).toBe(false)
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
    expect(graph.nodes[0].state).toBe('in-progress')
    expect(graph.nodes[0].pulse).toBe(true)
  })
})
