import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Graph } from './Graph'
import { makeGraph, makeNode, scenarios } from './mocks/scenarios'
import type { Graph as GraphData } from '@reader/types'
import { OCTAGON } from './view'

function Harness({ graph }: { graph: GraphData }) {
  const [hide, setHide] = useState(true)
  return <Graph graph={graph} hidePending={hide} onTogglePending={setHide} />
}

describe('graph', () => {
  it('shows only the working node until pending nodes are shown', async () => {
    const user = userEvent.setup()
    render(<Harness graph={scenarios.working} />)
    expect(screen.getByRole('button', { name: '1.9.1' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '1.10.2' })).toBeNull()
    expect(screen.getByRole('button', { name: '1.9.1' })).toHaveAttribute('data-pulse', 'true')
    await user.click(screen.getByRole('checkbox', { name: 'Hide pending' }))
    expect(screen.getByRole('button', { name: '1.10.2' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Hide pending' })).not.toBeChecked()
  })

  it('colors pending, working, completed, and failed nodes', () => {
    const { rerender } = render(<Harness graph={scenarios.pending} />)
    rerender(<Graph graph={scenarios.pending} hidePending={false} />)
    expect(screen.getByRole('button', { name: '1.9.1' })).toHaveStyle({
      backgroundColor: '#8b909a',
      clipPath: OCTAGON,
    })
    rerender(<Graph graph={scenarios.working} hidePending={false} />)
    expect(screen.getByRole('button', { name: '1.9.1' })).toHaveStyle({
      backgroundColor: '#e0a100',
    })
    rerender(<Graph graph={scenarios.completed} hidePending={false} />)
    expect(screen.getByRole('button', { name: '1.9.1' })).toHaveStyle({
      backgroundColor: '#2f9e62',
    })
    rerender(<Graph graph={scenarios.failed} hidePending={false} />)
    expect(screen.getByRole('button', { name: '1.9.1' })).toHaveStyle({
      backgroundColor: '#c4544a',
    })
    expect(screen.getByRole('button', { name: '1.9.1' })).toHaveAttribute('data-state', 'failed')
  })

  it('drops the failed color after a retry', () => {
    render(<Graph graph={scenarios.retry} hidePending={false} />)
    const node = screen.getByRole('button', { name: '1.9.1' })
    expect(node).toHaveAttribute('data-state', 'in-progress')
    expect(node).toHaveStyle({ backgroundColor: '#e0a100' })
    expect(node).not.toHaveAttribute('data-state', 'failed')
  })

  it('scrolls an in-progress node into view', () => {
    const nodes = [
      ...Array.from({ length: 8 }, (_, index) =>
        makeNode({ key: `4.1.${index + 1}`, state: 'completed' }),
      ),
      makeNode({ key: '4.2.3', state: 'in-progress' }),
    ]
    render(<Graph graph={makeGraph(nodes)} />)
    expect(screen.getByTestId('canvas').scrollLeft).toBe(8 * 240 - 48)
  })

  it('lays the spine left to right on one row and scrolls', async () => {
    const user = userEvent.setup()
    render(<Harness graph={scenarios.spine} />)
    await user.click(screen.getByRole('checkbox', { name: 'Hide pending' }))
    const keys = ['1.9.1', '1.9.2', '1.10.1', '1.10.2']
    keys.forEach((key, index) => {
      const node = screen.getByRole('button', { name: key })
      expect(node).toHaveAttribute('data-x', String(index * 240))
      expect(node).toHaveAttribute('data-y', '0')
    })
    expect(screen.getByTestId('canvas')).toHaveStyle({ overflowX: 'scroll' })
    expect(screen.getByTestId('canvas')).toHaveAttribute('data-fit', 'false')
    expect(screen.getByTestId('spine')).toHaveStyle({ width: '1040px' })
  })

  it('draws thin muted edges and a brighter edge when a node is working', async () => {
    const user = userEvent.setup()
    render(<Harness graph={scenarios.spine} />)
    await user.click(screen.getByRole('checkbox', { name: 'Hide pending' }))
    const edges = document.querySelectorAll('[data-edge]')
    expect(edges.length).toBeGreaterThan(0)
    const muted = document.querySelector('[data-active="false"]')
    expect(muted).toHaveAttribute('stroke-width', '1')
    expect(muted).toHaveAttribute('stroke', '#3d4556')
    expect(document.querySelector('[data-active="true"]')).toHaveAttribute('stroke', '#d7dde8')
  })

  it('shows execution and work on hover, not the raw log', async () => {
    const user = userEvent.setup()
    render(<Graph graph={scenarios.hover} />)
    await user.hover(screen.getByRole('button', { name: '1.9.1' }))
    const tip = screen.getByRole('tooltip')
    expect(tip).toHaveTextContent('not found')
    expect(tip).toHaveTextContent('file web/src/App.tsx')
    expect(tip).not.toHaveTextContent('secret log')
    expect(tip).not.toHaveTextContent('raw transcript')
  })

  it('keeps inference nodes off the ticket ids', () => {
    render(<Graph graph={scenarios.inference} />)
    expect(screen.getByRole('region', { name: 'Graph' })).toHaveAttribute('data-mode', 'inference')
    expect(screen.getByRole('button', { name: 'unit:/wt/web' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '1.9.1' })).toBeNull()
  })
})
