import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Graph, ProjectConfig } from '@reader/types'
import { emptyGraph } from '@reader/types'
import { Sidebar } from './Sidebar'
import { makeGraph, makeNode, scenarios } from './mocks/scenarios'

const projects: ProjectConfig[] = [
  { id: 'async-pdf-processing', name: 'Async PDF', root: '/tmp/a', mode: 'sdlc' },
]

function show(graph: Graph) {
  return render(
    <Sidebar graph={graph} projects={projects} current={projects[0].id} onProject={() => {}} />,
  )
}

function value(label: string) {
  return screen.getByText(label, { selector: 'dt' }).nextElementSibling
}

const done = makeGraph([
  makeNode({ key: '1.9.1', state: 'completed' }),
  makeNode({ key: '1.10.2', state: 'completed' }),
])

describe('sidebar', () => {
  it('has the Overview, Tickets, Agent, and Project sections in that order', () => {
    show(scenarios.counts)
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'Overview',
      'Tickets',
      'Agent',
      'Project',
    ])
  })

  it('puts the status and the ticket count on one line, with no percent', () => {
    const { container } = show(scenarios.counts)
    const overview = within(screen.getByRole('region', { name: 'Overview' }))
    const line = overview.getByText('2 of 4').closest('.status-line')
    expect(line).toHaveTextContent('In progress')
    expect(line?.getAttribute('data-status')).toBe('in-progress')
    expect(overview.getByText('No ticket working')).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/%/)
  })

  it('fills the circle by the share of completed tickets', () => {
    show(scenarios.counts)
    const ring = screen.getByRole('img', { name: '2 of 4 tickets completed' })
    expect(ring).toHaveAttribute('data-fraction', '0.5')
    expect(ring).toHaveTextContent('2 left')
  })

  it('is done only when every ticket is completed', () => {
    show(done)
    const line = screen.getByText('2 of 2').closest('.status-line')
    expect(line).toHaveTextContent('Done')
    expect(screen.getByText('All tickets completed')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '2 of 2 tickets completed' })).toHaveAttribute(
      'data-fraction',
      '1',
    )
  })

  it('breaks down the tickets that are not completed', () => {
    show(scenarios.counts)
    expect(value('In progress')).toHaveTextContent('0')
    expect(value('Pending')).toHaveTextContent('1')
    expect(value('Recoverable')).toHaveTextContent('0')
    expect(value('Failed')).toHaveTextContent('1')
  })

  it('shows the live agent, the model, and the tokens', () => {
    show(scenarios.tokens)
    expect(value('Ticket')).toHaveTextContent('1.9.1')
    expect(value('Activity')).toHaveTextContent('Working')
    expect(value('Model')).toHaveTextContent('grok-4.7')
    expect(value('Tokens')).toHaveTextContent('not recorded')
  })

  it('says quiet and idle instead of hiding the agent rows', () => {
    const { unmount } = show(scenarios.quiet)
    expect(value('Activity')).toHaveTextContent('Quiet')
    unmount()
    show(emptyGraph())
    expect(value('Ticket')).toHaveTextContent('none')
    expect(value('Activity')).toHaveTextContent('Idle')
    expect(value('Model')).toHaveTextContent('not recorded')
  })

  it('keeps the project select, mode, and hooks in Project', () => {
    show(scenarios.tokens)
    const project = within(screen.getByRole('region', { name: 'Project' }))
    expect(project.getByRole('combobox', { name: 'Project' })).toBeInTheDocument()
    expect(value('Mode')).toHaveTextContent('SDLC')
    expect(value('Hooks')).toHaveTextContent('off')
  })

  it('keeps every row in the same place whatever the state', () => {
    const labels = () => [...document.querySelectorAll('dt')].map((term) => term.textContent)
    const { unmount } = show(scenarios.counts)
    const first = labels()
    unmount()
    for (const graph of [done, scenarios.tokens, scenarios.quiet, emptyGraph()]) {
      const view = show(graph)
      expect(labels()).toEqual(first)
      expect(document.querySelectorAll('.status-line')).toHaveLength(1)
      expect(document.querySelectorAll('[role="img"].ring')).toHaveLength(1)
      view.unmount()
    }
  })
})
