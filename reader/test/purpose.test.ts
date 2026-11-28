import { describe, expect, it } from 'vitest'
import { buildGraph } from '../src/build.js'

const tickets = {
  '/stub': [
    '### Set up monorepo\n- WBS: 1.1.1\n- After: none\n- Files: package.json\n',
  ],
  '/stub/.worktrees/1.1.1-monorepo': [
    '### Set up monorepo\n- WBS: 1.1.1\n- After: none\n- Files: package.json\n',
  ],
}

describe('agent purpose', () => {
  it('uses the Cursor chat name when present', () => {
    const graph = buildGraph({
      project: { id: 'p', name: 'P', root: '/stub', mode: 'inference' },
      agentNames: new Map([['sub-a', 'FireDrill multi-agent app']]),
      events: [
        {
          at: 't1',
          source: 'hook',
          kind: 'action',
          ticketId: null,
          sessionId: 'sub-a',
          worktree: '/stub/.worktrees/1.1.1-monorepo',
          branch: null,
          detail: 'grep',
          files: [],
          error: null,
        },
        {
          at: 't2',
          source: 'hook',
          kind: 'action',
          ticketId: null,
          sessionId: 'owner',
          worktree: '/stub/.worktrees/1.1.1-monorepo',
          branch: null,
          detail: 'spawn',
          files: [],
          error: null,
        },
      ],
      ticketsByRoot: tickets,
    })
    // Last session owns the ticket; the other session becomes an agent row.
    expect(graph.nodes.find((node) => node.key === '1.1.1')?.sessionId).toBe('owner')
    const agent = graph.nodes.find((node) => node.key === 'agent:sub-a')
    expect(agent?.title).toBe('FireDrill multi-agent app')
  })

  it('falls back to the linked ticket when there is no chat name', () => {
    const graph = buildGraph({
      project: { id: 'p', name: 'P', root: '/stub', mode: 'inference' },
      events: [
        {
          at: 't1',
          source: 'hook',
          kind: 'action',
          ticketId: null,
          sessionId: 'sub-a',
          worktree: '/stub/.worktrees/1.1.1-monorepo',
          branch: null,
          detail: 'grep',
          files: [],
          error: null,
        },
        {
          at: 't2',
          source: 'hook',
          kind: 'action',
          ticketId: null,
          sessionId: 'owner',
          worktree: '/stub/.worktrees/1.1.1-monorepo',
          branch: null,
          detail: 'spawn',
          files: [],
          error: null,
        },
      ],
      ticketsByRoot: tickets,
    })
    const agent = graph.nodes.find((node) => node.key === 'agent:sub-a')
    expect(agent?.title).toBe('On 1.1.1: Set up monorepo')
  })
})
