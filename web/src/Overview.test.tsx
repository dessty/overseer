import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Overview } from './Overview'
import { makeGraph, makeNode, scenarios } from './mocks/scenarios'

describe('overview', () => {
  it('shows 2 of 4 and the hidden counts, with no percent', () => {
    const { container } = render(<Overview graph={scenarios.counts} />)
    expect(screen.getByText('2 of 4')).toBeInTheDocument()
    expect(screen.getByText('pending 1')).toBeInTheDocument()
    expect(screen.getByText('recoverable 0')).toBeInTheDocument()
    expect(screen.getByText('failed 1')).toBeInTheDocument()
    expect(screen.getByText('in-progress')).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/%/)
  })

  it('is done only when every node is completed', () => {
    const graph = makeGraph([
      makeNode({ key: '1.9.1', state: 'completed' }),
      makeNode({ key: '1.10.2', state: 'completed' }),
    ])
    render(<Overview graph={graph} />)
    expect(screen.getByText('done')).toBeInTheDocument()
    expect(screen.getByText('2 of 2')).toBeInTheDocument()
  })

  it('shows the model, not recorded tokens, and hooks off', () => {
    render(<Overview graph={scenarios.tokens} />)
    expect(screen.getByText('model grok-4.7')).toBeInTheDocument()
    expect(screen.getByText('tokens not recorded')).toBeInTheDocument()
    expect(screen.getByText('hooks off')).toBeInTheDocument()
  })
})
