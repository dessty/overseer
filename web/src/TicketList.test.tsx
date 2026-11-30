import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TicketList } from './TicketList'
import { makeGraph, makeNode } from './mocks/scenarios'

const graph = makeGraph([
  makeNode({ key: '1.1.1', state: 'completed', title: 'Set up monorepo' }),
  makeNode({ key: '1.1.2', state: 'in-progress', title: 'Build chat' }),
  makeNode({ key: '1.1.3', state: 'pending', title: 'Wire Gemini' }),
])

describe('ticket list', () => {
  it('lists each ticket key, title, and state', () => {
    render(<TicketList graph={graph} hidePending={false} />)
    const list = screen.getByRole('list', { name: 'Tickets' })
    expect(list).toHaveTextContent('1.1.1')
    expect(list).toHaveTextContent('Set up monorepo')
    expect(list).toHaveTextContent('1.1.2')
    expect(list).toHaveTextContent('Build chat')
    expect(list).toHaveTextContent('1.1.3')
    expect(screen.getByRole('button', { name: /1.1.2/ })).toHaveAttribute(
      'data-state',
      'in-progress',
    )
  })

  it('shows elapsed time on a running ticket row', () => {
    const running = makeGraph([
      makeNode({
        key: '1.1.2',
        state: 'in-progress',
        title: 'Build chat',
        startedAt: '2026-11-27T16:00:00.000Z',
        endedAt: null,
      }),
    ])
    render(
      <TicketList
        graph={running}
        hidePending={false}
        now={Date.parse('2026-11-27T16:01:05.000Z')}
      />,
    )
    expect(screen.getByRole('button', { name: /1.1.2/ })).toHaveTextContent('1m 05s')
  })

  it('hides pending tickets when Hide pending is on', () => {
    render(<TicketList graph={graph} hidePending />)
    expect(screen.queryByRole('button', { name: /1.1.3/ })).toBeNull()
    expect(screen.getByRole('button', { name: /1.1.1/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /1.1.2/ })).toBeInTheDocument()
  })

  it('opens a ticket when its row is clicked', async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()
    render(<TicketList graph={graph} hidePending={false} onOpen={onOpen} />)
    await user.click(screen.getByRole('button', { name: /1.1.2/ }))
    expect(onOpen).toHaveBeenCalledWith(
      expect.objectContaining({ key: '1.1.2', state: 'in-progress' }),
    )
  })

  it('labels an agent by purpose and hides failed agents by default', () => {
    const agents = makeGraph([
      makeNode({
        key: 'agent:03741823-f053-4737-ae1d-69bbfe52fe5f',
        state: 'in-progress',
        title: 'On 1.1.1: Set up monorepo',
        sessionId: '03741823-f053-4737-ae1d-69bbfe52fe5f',
        pulse: true,
      }),
      makeNode({
        key: 'agent:deadbeef-0000-4000-8000-000000000001',
        state: 'failed',
        title: 'Old shell',
        sessionId: 'deadbeef-0000-4000-8000-000000000001',
        pulse: false,
        endedAt: '2026-11-27T16:00:00.000Z',
      }),
    ])
    render(<TicketList graph={agents} hidePending={false} />)
    expect(screen.getByRole('button', { name: /Agent 03741823/ })).toHaveTextContent(
      'On 1.1.1: Set up monorepo',
    )
    expect(screen.queryByRole('button', { name: /Agent deadbeef/ })).toBeNull()
  })

  it('shows the agent id on a ticket row and in the hover title', () => {
    const graph = makeGraph([
      makeNode({
        key: '1.1.2',
        state: 'in-progress',
        title: 'Build chat composer and transcript',
        sessionId: '03741823-f053-4737-ae1d-69bbfe52fe5f',
        quiet: true,
        pulse: false,
      }),
    ])
    render(<TicketList graph={graph} hidePending={false} />)
    const row = screen.getByRole('button', { name: /1.1.2/ })
    expect(row).toHaveTextContent('Agent 03741823')
    expect(row).toHaveTextContent('Quiet')
    expect(row).toHaveAttribute(
      'title',
      expect.stringContaining('03741823-f053-4737-ae1d-69bbfe52fe5f'),
    )
  })
})
