import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Page } from './App'
import type { ActivityView } from './Chrome'
import { makeGraph, makeNode } from './mocks/scenarios'

const graph = makeGraph([
  makeNode({ key: '1.1.1', state: 'completed', title: 'Set up monorepo' }),
  makeNode({ key: '1.1.2', state: 'in-progress', title: 'Build chat' }),
])

const project = {
  id: 'firedrill',
  name: 'FireDrill',
  root: '/tmp/firedrill',
  mode: 'inference' as const,
}

function Harness({ start = 'graph' as ActivityView }) {
  const [view, setView] = useState<ActivityView>(start)
  return (
    <Page
      graph={graph}
      projects={[project]}
      current={project.id}
      onProject={() => {}}
      view={view}
      onView={setView}
    />
  )
}

describe('activity views', () => {
  it('switches from the graph to a ticket list from the activity bar', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    expect(screen.getByRole('region', { name: 'Graph' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'List view' }))
    expect(screen.getByRole('list', { name: 'Tickets' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /1.1.1/ })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Graph' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Graph view' }))
    expect(screen.getByRole('region', { name: 'Graph' })).toBeInTheDocument()
  })
})
