import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Catalog } from './Catalog'

const section = (name: string) => screen.getByRole('region', { name })

describe('components page', () => {
  it('lists every component section', () => {
    render(<Catalog />)
    expect(screen.getByRole('heading', { level: 1, name: 'Components' })).toBeInTheDocument()
    for (const name of [
      'Hexagon node',
      'Edge',
      'Agent lane header',
      'Title bar',
      'Activity bar',
      'Tab bar',
      'Sidebar',
      'Graph toolbar',
      'Node summary panel',
      'Tooltip',
      'Status bar',
    ]) {
      expect(section(name)).toBeInTheDocument()
    }
  })

  it('shows each node state as default, hover, and selected', () => {
    render(<Catalog />)
    const nodes = within(section('Hexagon node'))
    for (const state of ['pending', 'in-progress', 'quiet', 'completed', 'failed', 'recoverable']) {
      const row = within(nodes.getByRole('row', { name: state }))
      const [plain, hover, selected] = row.getAllByRole('button')
      expect(plain).toHaveAttribute('aria-pressed', 'false')
      expect(plain).not.toHaveAttribute('data-hover')
      expect(hover).toHaveAttribute('data-hover', 'true')
      expect(selected).toHaveAttribute('aria-pressed', 'true')
    }
    const working = within(nodes.getByRole('row', { name: 'in-progress' })).getAllByRole('button')[0]
    expect(working.querySelectorAll('.hexagon-ripple')).toHaveLength(2)
  })

  it('shows the toolbar at default, min, and max zoom', () => {
    render(<Catalog />)
    const toolbar = within(section('Graph toolbar'))
    const zoomOut = toolbar.getAllByRole('button', { name: 'Zoom out' })
    const zoomIn = toolbar.getAllByRole('button', { name: 'Zoom in' })
    expect(zoomOut.some((button) => button.hasAttribute('disabled'))).toBe(true)
    expect(zoomIn.some((button) => button.hasAttribute('disabled'))).toBe(true)
    expect(toolbar.getAllByRole('checkbox', { name: 'Hide pending' }).map((box) => (box as HTMLInputElement).checked)).toEqual([
      true,
      false,
      true,
      true,
    ])
  })

  it('shows a filled and an empty node summary panel', () => {
    render(<Catalog />)
    const panels = within(section('Node summary panel')).getAllByRole('complementary', {
      name: 'Node summary',
    })
    expect(panels).toHaveLength(2)
    expect(panels[0]).toHaveTextContent('web/src/App.tsx')
    expect(panels[1]).toHaveTextContent('Files: not found')
  })
})
