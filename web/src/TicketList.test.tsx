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
})
