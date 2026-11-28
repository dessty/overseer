import { describe, expect, it } from 'vitest'
import { buildGraph } from '../src/build.js'

describe('node timing', () => {
  it('sets startedAt on the first action and endedAt on complete', () => {
    const graph = buildGraph({
      project: { id: 'p', name: 'P', root: '/stub', mode: 'inference' },
      events: [
        {
          at: '2026-11-27T16:00:00.000Z',
          source: 'hook',
          kind: 'action',
          ticketId: null,
          sessionId: 's1',
          worktree: '/stub/.worktrees/1.1.1-task',
          branch: null,
          detail: 'start work',
          files: [],
          error: null,
        },
        {
          at: '2026-11-27T16:00:40.000Z',
          source: 'hook',
          kind: 'action',
          ticketId: null,
          sessionId: 's1',
          worktree: '/stub/.worktrees/1.1.1-task',
          branch: null,
          detail: 'more work',
          files: [],
          error: null,
        },
        {
          at: '2026-11-27T16:01:10.000Z',
          source: 'hook',
          kind: 'complete',
          ticketId: null,
          sessionId: 's1',
          worktree: '/stub/.worktrees/1.1.1-task',
          branch: null,
          detail: '',
          files: [],
          error: null,
        },
      ],
      ticketsByRoot: {
        '/stub': [
          '### Task\n- WBS: 1.1.1\n- After: none\n- Files: a.ts\n',
        ],
        '/stub/.worktrees/1.1.1-task': [
          '### Task\n- WBS: 1.1.1\n- After: none\n- Files: a.ts\n',
        ],
      },
    })
    const ticket = graph.nodes.find((node) => node.key === '1.1.1')
    expect(ticket?.startedAt).toBe('2026-11-27T16:00:00.000Z')
    expect(ticket?.endedAt).toBe('2026-11-27T16:01:10.000Z')
  })

  it('keeps startedAt unset when a ticket never ran', () => {
    const graph = buildGraph({
      project: { id: 'p', name: 'P', root: '/stub', mode: 'inference' },
      ticketsByRoot: {
        '/stub': ['### Task\n- WBS: 1.1.1\n- After: none\n'],
      },
    })
    expect(graph.nodes[0].startedAt).toBeNull()
    expect(graph.nodes[0].endedAt).toBeNull()
  })
})
