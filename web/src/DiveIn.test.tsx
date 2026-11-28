import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DiveIn } from './DiveIn'
import { makeNode, scenarios } from './mocks/scenarios'

describe('dive in', () => {
  it('shows files, a decision, a question, the worktree, and the branch', () => {
    render(<DiveIn node={scenarios.working.nodes[0]} />)
    const panel = screen.getByRole('complementary', { name: 'Node summary' })
    expect(panel).toHaveTextContent('web/src/App.tsx')
    expect(panel).toHaveTextContent('feat: 1.9.1 page')
    expect(panel).toHaveTextContent('Is the page local?')
    expect(panel).toHaveTextContent('/Users/dessty/.cursor/worktrees/async-pdf-processing/web')
    expect(panel).toHaveTextContent('web/2.6.2-keyboard-axe')
    expect(panel).toHaveTextContent('unmerged')
    expect(panel).toHaveTextContent('Build the page shell and wire the graph.')
    expect(panel).toHaveTextContent('Time: 2m 14s')
    expect(screen.queryByRole('button', { name: /pause|start|retry|edit/i })).toBeNull()
  })

  it('says not found when the summary is empty', () => {
    render(<DiveIn node={makeNode({ key: '1.10.2', state: 'pending' })} />)
    expect(screen.getByText('Description: not found')).toBeInTheDocument()
    expect(screen.getByText('Time: not found')).toBeInTheDocument()
    expect(screen.getByText('Files: not found')).toBeInTheDocument()
    expect(screen.getByText('Decisions: not found')).toBeInTheDocument()
    expect(screen.getByText('Open questions: not found')).toBeInTheDocument()
    expect(screen.getByText('Worktree: not found')).toBeInTheDocument()
    expect(screen.getByText('Branch: not found')).toBeInTheDocument()
  })

  it('hides a raw transcript line and shows quiet without calling it failed', () => {
    render(
      <DiveIn
        node={makeNode({
          key: '1.9.1',
          state: 'in-progress',
          pulse: false,
          quiet: true,
          decisions: ['{"role":"user","message":"secret log"}'],
        })}
      />,
    )
    expect(screen.getByText('quiet')).toBeInTheDocument()
    expect(screen.getByText('Decisions: not found')).toBeInTheDocument()
    expect(screen.queryByText(/secret log/)).toBeNull()
    expect(screen.queryByText('failed')).toBeNull()
  })
})
