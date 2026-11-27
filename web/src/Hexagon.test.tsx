import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Hexagon } from './Hexagon'
import { makeNode } from './mocks/scenarios'

describe('hexagon node', () => {
  it('gives the hover fill the state color', () => {
    render(<Hexagon node={makeNode({ key: '1.9.1', state: 'completed' })} />)
    expect(screen.getByRole('button', { name: '1.9.1' })).toHaveStyle({
      '--node-color': '#2f9e62',
    })
  })

  it('can show the hover look without a pointer', () => {
    render(<Hexagon node={makeNode({ key: '1.9.1', state: 'completed' })} hover />)
    expect(screen.getByRole('button', { name: '1.9.1' })).toHaveAttribute('data-hover', 'true')
  })

  it('draws a selection ring only when selected', () => {
    const node = makeNode({ key: '1.9.1', state: 'completed' })
    const { rerender } = render(<Hexagon node={node} />)
    const button = () => screen.getByRole('button', { name: '1.9.1' })
    expect(button()).toHaveAttribute('aria-pressed', 'false')
    expect(button().querySelector('.hexagon-ring')).toBeNull()
    rerender(<Hexagon node={node} selected />)
    expect(button()).toHaveAttribute('aria-pressed', 'true')
    expect(button().querySelector('.hexagon-ring')).not.toBeNull()
  })

  it('radiates only while a node is working', () => {
    const ripples = (key: string) =>
      screen.getByRole('button', { name: key }).querySelectorAll('.hexagon-ripple')
    render(
      <>
        <Hexagon node={makeNode({ key: 'working', state: 'in-progress' })} />
        <Hexagon node={makeNode({ key: 'quiet', state: 'in-progress', pulse: false, quiet: true })} />
        <Hexagon node={makeNode({ key: 'done', state: 'completed' })} />
      </>,
    )
    expect(ripples('working')).toHaveLength(2)
    expect(ripples('quiet')).toHaveLength(0)
    expect(ripples('done')).toHaveLength(0)
  })
})
