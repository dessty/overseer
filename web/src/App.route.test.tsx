import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Page } from './App'
import { makeGraph, makeNode } from './mocks/scenarios'

const graph = makeGraph([
  makeNode({ key: '1.1.1', state: 'pending', title: 'Set up monorepo' }),
  makeNode({ key: '1.1.2', state: 'in-progress', title: 'Build chat' }),
])

const projects = [
  {
    id: 'overseer-stub',
    name: 'Overseer stub',
    root: '/tmp/stub',
    mode: 'inference' as const,
  },
  {
    id: 'firedrill',
    name: 'FireDrill',
    root: '/tmp/firedrill',
    mode: 'inference' as const,
  },
]

describe('page defaults and routing props', () => {
  it('shows pending tickets until Hide pending is checked', async () => {
    const user = userEvent.setup()
    render(
      <Page
        graph={graph}
        projects={projects}
        current="firedrill"
        onProject={() => {}}
        view="list"
        onView={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: /1.1.1/ })).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: /Hide pending/i }))
    expect(screen.queryByRole('button', { name: /1.1.1/ })).toBeNull()
  })

  it('starts on the list view when view is list', () => {
    render(
      <Page
        graph={graph}
        projects={projects}
        current="firedrill"
        onProject={() => {}}
        view="list"
        onView={() => {}}
      />,
    )
    expect(screen.getByRole('list', { name: 'Tickets' })).toBeInTheDocument()
  })
})
