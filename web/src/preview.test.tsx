import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import type { ProjectConfig } from '@reader/types'
import { Page, Root } from './App'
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
    expect(screen.getByRole('button', { name: '1.9.1' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.getByRole('button', { name: '1.9.1' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('links to the components page from the header', () => {
    render(
      <Page
        graph={scenarios.working}
        projects={[project]}
        current={project.id}
        onProject={() => {}}
      />,
    )
    const header = screen.getByRole('navigation', { name: 'Pages' })
    expect(header.closest('.titlebar')).not.toBeNull()
    expect(within(header).getByRole('link', { name: 'Components' })).toHaveAttribute(
      'href',
      '#/components',
    )
    expect(within(header).getByRole('link', { name: 'Graph' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })
})

describe('routes', () => {
  afterEach(() => {
    window.location.hash = ''
  })

  it('opens the components page from the header link and comes back', async () => {
    const user = userEvent.setup()
    render(<Root preview="working" />)
    expect(screen.getByRole('region', { name: 'Graph' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Components' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Components' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Graph' })).toBeNull()
    await user.click(
      within(screen.getAllByRole('navigation', { name: 'Pages' })[0]).getByRole('link', {
        name: 'Graph',
      }),
    )
    expect(await screen.findByRole('region', { name: 'Graph' })).toBeInTheDocument()
  })
})
