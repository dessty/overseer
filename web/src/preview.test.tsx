import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ProjectConfig } from '@reader/types'
import { Page } from './App'
import { scenarios } from './mocks/scenarios'

const project: ProjectConfig = {
  id: 'async-pdf-processing',
  name: 'Async PDF',
  root: '/tmp/pdf',
  mode: 'sdlc',
}

describe('mock previews', () => {
  it.each(Object.keys(scenarios))('renders the %s preview', (name) => {
    render(
      <Page
        graph={scenarios[name]}
        projects={[project]}
        current={project.id}
        onProject={() => {}}
      />,
    )
    expect(screen.getByRole('region', { name: 'Graph' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /pause/i })).toBeNull()
    expect(document.body.textContent).not.toMatch(/\d+%/)
  })

  it('opens the side panel from a node click', async () => {
    const user = userEvent.setup()
    render(
      <Page
        graph={scenarios.working}
        projects={[project]}
        current={project.id}
        onProject={() => {}}
      />,
    )
    await user.click(screen.getByRole('button', { name: '1.9.1' }))
    const panel = screen.getByRole('complementary', { name: 'Node summary' })
    expect(panel).toHaveTextContent('web/src/App.tsx')
    expect(panel).toHaveTextContent('web/2.6.2-keyboard-axe')
    expect(panel).toHaveTextContent('unmerged')
    expect(panel).not.toHaveTextContent('"role"')
  })
})
