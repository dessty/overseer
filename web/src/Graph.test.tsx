import { useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Graph } from './Graph'
import { makeGraph, makeNode, scenarios } from './mocks/scenarios'
import type { Graph as GraphData } from '@reader/types'
import {
  COLUMN,
  HEAVY,
  HEX_FILL,
  HEX_LEFT,
  HEX_RIGHT,
  HEXAGON,
  NODE_H,
  NODE_W,
  THIN,
  spineSegments,
} from './view'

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

  it('outlines pending, working, completed, and failed nodes as hexagons with a canvas fill', () => {
    const outline = () => screen.getByRole('button', { name: '1.9.1' }).querySelector('.hexagon-shape')
    const { rerender } = render(<Harness graph={scenarios.pending} />)
    rerender(<Graph graph={scenarios.pending} hidePending={false} />)
    expect(outline()).toHaveAttribute('points', HEXAGON)
    expect(outline()).toHaveAttribute('fill', HEX_FILL)
    expect(outline()).toHaveAttribute('stroke', '#8b909a')
    rerender(<Graph graph={scenarios.working} hidePending={false} />)
    expect(outline()).toHaveAttribute('stroke', '#e0a100')
    rerender(<Graph graph={scenarios.completed} hidePending={false} />)
    expect(outline()).toHaveAttribute('stroke', '#2f9e62')
    rerender(<Graph graph={scenarios.failed} hidePending={false} />)
    expect(outline()).toHaveAttribute('stroke', '#c4544a')
    expect(screen.getByRole('button', { name: '1.9.1' })).toHaveAttribute('data-state', 'failed')
  })

  it('draws a thin line by default and a heavy line while in progress', () => {
    const outline = () => screen.getByRole('button', { name: '1.9.1' }).querySelector('.hexagon-shape')
    const { rerender } = render(<Graph graph={scenarios.pending} hidePending={false} />)
    expect(outline()).toHaveAttribute('stroke-width', String(THIN))
    rerender(<Graph graph={scenarios.completed} hidePending={false} />)
    expect(outline()).toHaveAttribute('stroke-width', String(THIN))
    rerender(<Graph graph={scenarios.working} hidePending={false} />)
    expect(outline()).toHaveAttribute('stroke-width', String(HEAVY))
    expect(HEAVY).toBeGreaterThan(THIN)
  })

  it('keeps nodes small', () => {
    render(<Graph graph={scenarios.working} />)
    expect(screen.getByRole('button', { name: '1.9.1' })).toHaveStyle({
      width: `${NODE_W}px`,
      height: `${NODE_H}px`,
    })
    expect(NODE_W).toBeLessThanOrEqual(80)
  })

  it('drops the failed color after a retry', () => {
    render(<Graph graph={scenarios.retry} hidePending={false} />)
    const node = screen.getByRole('button', { name: '1.9.1' })
    expect(node).toHaveAttribute('data-state', 'in-progress')
    expect(node.querySelector('.hexagon-shape')).toHaveAttribute('stroke', '#e0a100')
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
    expect(screen.getByTestId('canvas').scrollLeft).toBe(8 * 120 - 48)
  })

  it('lays the spine left to right on one row and scrolls', async () => {
    const user = userEvent.setup()
    render(<Harness graph={scenarios.spine} />)
    await user.click(screen.getByRole('checkbox', { name: 'Hide pending' }))
    const keys = ['1.9.1', '1.9.2', '1.10.1', '1.10.2']
    keys.forEach((key, index) => {
      const node = screen.getByRole('button', { name: key })
      expect(node).toHaveAttribute('data-x', String(index * 120))
      expect(node).toHaveAttribute('data-y', '0')
    })
    expect(screen.getByTestId('canvas')).toHaveStyle({ overflowX: 'auto', overflowY: 'auto' })
    expect(screen.getByTestId('canvas')).toHaveAttribute('data-fit', 'false')
    expect(screen.getByTestId('spine')).toHaveStyle({ width: '640px' })
  })

  it('draws thin muted edges and a brighter edge when a node is working', async () => {
    const user = userEvent.setup()
    render(<Harness graph={scenarios.spine} />)
    await user.click(screen.getByRole('checkbox', { name: 'Hide pending' }))
    const edges = document.querySelectorAll('[data-edge]')
    expect(edges.length).toBeGreaterThan(0)
    const muted = document.querySelector('[data-active="false"]')
    expect(muted).toHaveAttribute('data-active', 'false')
    expect(muted?.querySelector('line')).toHaveAttribute('stroke-width', '1')
    expect(muted?.querySelector('line')).toHaveAttribute('stroke', '#3d4556')
    expect(document.querySelector('[data-active="true"] line')).toHaveAttribute(
      'stroke',
      '#d7dde8',
    )
  })

  it('attaches each edge at the hex tips so the line does not cross the node body', async () => {
    const user = userEvent.setup()
    render(<Harness graph={scenarios.spine} />)
    await user.click(screen.getByRole('checkbox', { name: 'Hide pending' }))
    const edge = document.querySelector('[data-edge="1.9.1-1.9.2"] line')
    expect(edge).toHaveAttribute('x1', String(0 * COLUMN + HEX_RIGHT))
    expect(edge).toHaveAttribute('x2', String(1 * COLUMN + HEX_LEFT))
  })

  it('breaks a spanning edge into tip-to-tip gap segments when pending nodes are shown', () => {
    const spanning = makeGraph(
      [
        makeNode({ key: '1.1.1', state: 'completed' }),
        makeNode({ key: '2.1.1', state: 'pending' }),
        makeNode({ key: '1.1.2', state: 'in-progress' }),
      ],
      [{ from: '1.1.1', to: '1.1.2', active: true }],
    )
    render(<Graph graph={spanning} hidePending={false} />)
    const lines = document.querySelectorAll('[data-edge="1.1.1-1.1.2"] line')
    expect(lines).toHaveLength(2)
    expect(lines[0]).toHaveAttribute('x1', String(spineSegments(0, 2)[0].x1))
    expect(lines[0]).toHaveAttribute('x2', String(spineSegments(0, 2)[0].x2))
    expect(lines[1]).toHaveAttribute('x1', String(spineSegments(0, 2)[1].x1))
    expect(lines[1]).toHaveAttribute('x2', String(spineSegments(0, 2)[1].x2))
    expect(Number(lines[0].getAttribute('x2'))).toBeLessThanOrEqual(1 * COLUMN + HEX_LEFT)
    expect(Number(lines[1].getAttribute('x1'))).toBeGreaterThanOrEqual(1 * COLUMN + HEX_RIGHT)
  })

  it('does not let React Flow draw its own edge paths through nodes', () => {
    render(<Graph graph={scenarios.spine} hidePending={false} />)
    expect(document.querySelectorAll('.react-flow__edge-path')).toHaveLength(0)
    expect(document.querySelectorAll('[data-edge] line').length).toBeGreaterThan(0)
  })

  it('keeps the edge SVG above the React Flow pane so gap segments stay visible', () => {
    render(<Graph graph={scenarios.spine} hidePending={false} />)
    const edges = document.querySelector('.lane-edges')
    expect(edges).toHaveStyle({ zIndex: '1' })
    expect(edges?.querySelector('mask')).toBeNull()
    expect(edges?.querySelectorAll('line').length).toBeGreaterThan(0)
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

  it('marks the selected node', () => {
    render(<Graph graph={scenarios.working} hidePending={false} selectedKey="1.10.2" />)
    expect(screen.getByRole('button', { name: '1.10.2' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '1.9.1' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('zooms in and out with the buttons, between 0.5x and 2x', async () => {
    const user = userEvent.setup()
    render(<Graph graph={scenarios.spine} hidePending={false} />)
    const spine = screen.getByTestId('spine')
    const reset = screen.getByRole('button', { name: 'Reset zoom' })
    expect(reset).toHaveTextContent('1×')
    expect(spine).toHaveStyle({ transform: 'scale(1)' })
    await user.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(reset).toHaveTextContent('1.25×')
    expect(spine).toHaveStyle({ transform: 'scale(1.25)' })
    expect(screen.getByTestId('zoom-frame')).toHaveStyle({ width: `${640 * 1.25}px` })
    for (let i = 0; i < 5; i += 1) await user.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(reset).toHaveTextContent('2×')
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeDisabled()
    await user.click(reset)
    expect(reset).toHaveTextContent('1×')
    await user.click(screen.getByRole('button', { name: 'Zoom out' }))
    await user.click(screen.getByRole('button', { name: 'Zoom out' }))
    await user.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(reset).toHaveTextContent('0.5×')
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled()
  })

  it('zooms with ctrl or cmd plus scroll, and plain scroll does not zoom', () => {
    render(<Graph graph={scenarios.spine} hidePending={false} />)
    const canvas = screen.getByTestId('canvas')
    const reset = screen.getByRole('button', { name: 'Reset zoom' })
    fireEvent.wheel(canvas, { deltaY: -100 })
    expect(reset).toHaveTextContent('1×')
    fireEvent.wheel(canvas, { deltaY: -100, ctrlKey: true })
    expect(reset).toHaveTextContent('1.22×')
    fireEvent.wheel(canvas, { deltaY: 100, metaKey: true })
    expect(reset).toHaveTextContent('1×')
    for (let i = 0; i < 20; i += 1) fireEvent.wheel(canvas, { deltaY: 100, ctrlKey: true })
    expect(reset).toHaveTextContent('0.5×')
  })

  it('floats the tooltip just below the hovered node and hides it on leave or scroll', async () => {
    const user = userEvent.setup()
    render(<Graph graph={scenarios.hover} />)
    const node = screen.getByRole('button', { name: '1.9.1' })
    vi.spyOn(node, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 100, y: 100, width: 72, height: 40 }),
    )
    await user.hover(node)
    const tip = screen.getByRole('tooltip')
    expect(tip).toHaveTextContent('file web/src/App.tsx')
    expect(tip).toHaveStyle({ position: 'fixed', left: '100px', top: '148px' })
    await user.unhover(node)
    expect(screen.queryByRole('tooltip')).toBeNull()
    await user.hover(node)
    fireEvent.scroll(screen.getByTestId('canvas'))
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('keeps a floating tooltip inside the window', async () => {
    const user = userEvent.setup()
    render(<Graph graph={scenarios.hover} />)
    const node = screen.getByRole('button', { name: '1.9.1' })
    vi.spyOn(node, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: window.innerWidth - 40, y: 100, width: 72, height: 40 }),
    )
    await user.hover(node)
    expect(screen.getByRole('tooltip')).toHaveStyle({ left: `${window.innerWidth - 328}px` })
  })

  it('stacks one graph per agent, each labeled with the agent id', () => {
    render(<Graph graph={scenarios.agents} hidePending={false} />)
    const lanes = screen.getAllByRole('group', { name: /^Agent |^Not tied/ })
    expect(lanes.map((lane) => lane.getAttribute('aria-label'))).toEqual([
      'Agent a1b2c3d4',
      'Agent e5f6a7b8',
      'Agent 9c8d7e6f',
      'Not tied to an agent',
    ])
    expect(within(lanes[0]).getByText('Agent a1b2c3d4')).toHaveAttribute(
      'title',
      'a1b2c3d4-0000-4000-8000-000000000001',
    )
    expect(within(lanes[0]).getByText('web · web/1.9-page')).toBeInTheDocument()
    const reader = within(lanes[1])
    expect(reader.getByRole('button', { name: '1.3.1' })).toHaveAttribute('data-x', '0')
    expect(reader.getByRole('button', { name: '1.3.3' })).toHaveAttribute('data-x', String(COLUMN))
    expect(reader.getByRole('button', { name: '1.3.3' })).toHaveAttribute('data-y', '1')
    expect(document.querySelector('[data-edge="1.9.2-1.10.2"]')).toBeNull()
    expect(document.querySelector('[data-edge="1.3.1-1.3.3"]')).not.toBeNull()
  })

  it('drops a lane whose nodes are all hidden', () => {
    render(<Graph graph={scenarios.agents} hidePending />)
    expect(screen.getAllByRole('group', { name: /^Agent / })).toHaveLength(3)
    expect(screen.queryByRole('group', { name: 'Not tied to an agent' })).toBeNull()
  })

  it('keeps inference nodes off the ticket ids', () => {
    render(<Graph graph={scenarios.inference} />)
    expect(screen.getByRole('region', { name: 'Graph' })).toHaveAttribute('data-mode', 'inference')
    expect(screen.getByRole('button', { name: 'unit:/wt/web' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '1.9.1' })).toBeNull()
  })
})
