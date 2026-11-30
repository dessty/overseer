import { describe, expect, it } from 'vitest'
import { buildGraph } from '../src/build.js'

describe('inference quiet', () => {
  it('marks an in-progress ticket quiet when its last event is older than 2 minutes', () => {
    const graph = buildGraph({
      project: { id: 'p', name: 'P', root: '/stub', mode: 'inference' },
      now: Date.parse('2026-11-28T17:10:00.000Z'),
      events: [
        {
          at: '2026-11-28T17:00:00.000Z',
          source: 'hook',
          kind: 'action',
          ticketId: null,
          sessionId: 'sess-1',
          worktree: '/stub/.worktrees/1.1.2-build-chat',
          branch: null,
          detail: 'edit',
          files: [],
          error: null,
        },
      ],
      ticketsByRoot: {
        '/stub': [
          '### Build chat\n- WBS: 1.1.2\n- After: none\n- Files: a.ts\n',
        ],
        '/stub/.worktrees/1.1.2-build-chat': [
          '### Build chat\n- WBS: 1.1.2\n- After: none\n- Files: a.ts\n',
        ],
      },
    })
    const ticket = graph.nodes.find((node) => node.key === '1.1.2')
    expect(ticket?.state).toBe('in-progress')
    expect(ticket?.pulse).toBe(false)
    expect(ticket?.quiet).toBe(true)
  })

  it('keeps pulse when the last event is recent', () => {
    const graph = buildGraph({
      project: { id: 'p', name: 'P', root: '/stub', mode: 'inference' },
      now: Date.parse('2026-11-28T17:01:00.000Z'),
      events: [
        {
          at: '2026-11-28T17:00:00.000Z',
          source: 'hook',
          kind: 'action',
          ticketId: null,
          sessionId: 'sess-1',
          worktree: '/stub/.worktrees/1.1.2-build-chat',
          branch: null,
          detail: 'edit',
          files: [],
          error: null,
        },
      ],
      ticketsByRoot: {
        '/stub': [
          '### Build chat\n- WBS: 1.1.2\n- After: none\n- Files: a.ts\n',
        ],
        '/stub/.worktrees/1.1.2-build-chat': [
          '### Build chat\n- WBS: 1.1.2\n- After: none\n- Files: a.ts\n',
        ],
      },
    })
    const ticket = graph.nodes.find((node) => node.key === '1.1.2')
    expect(ticket?.pulse).toBe(true)
    expect(ticket?.quiet).toBe(false)
  })
})
