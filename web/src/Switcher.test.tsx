import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ProjectConfig } from '@reader/types'
import { Graph } from './Graph'
import { makeGraph, makeNode } from './mocks/scenarios'
import { Switcher } from './Switcher'

const projects: ProjectConfig[] = [
  { id: 'async-pdf-processing', name: 'Async PDF', root: '/tmp/a', mode: 'sdlc' },
  { id: 'side', name: 'Side project', root: '/tmp/b', mode: 'inference' },
]

const graphs = {
  'async-pdf-processing': makeGraph([makeNode({ key: '1.9.1', state: 'in-progress' })]),
  side: makeGraph(
    [makeNode({ key: 'unit:/wt/side', state: 'in-progress', mode: 'inference' })],
    [],
    { mode: 'inference', projectId: 'side', projectName: 'Side project' },
  ),
}

function Harness() {
  const [current, setCurrent] = useState(projects[0].id)
  return (
    <>
      <Switcher projects={projects} current={current} onChange={setCurrent} />
      <Graph graph={graphs[current as keyof typeof graphs]} />
    </>
  )
}

describe('switcher', () => {
  it('replaces the first project graph', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    expect(screen.getAllByRole('region', { name: 'Graph' })).toHaveLength(1)
    expect(screen.getByRole('button', { name: '1.9.1' })).toBeInTheDocument()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Project' }), 'side')
    expect(screen.queryByRole('button', { name: '1.9.1' })).toBeNull()
    expect(screen.getByRole('button', { name: 'unit:/wt/side' })).toBeInTheDocument()
    expect(screen.getAllByRole('region', { name: 'Graph' })).toHaveLength(1)
  })
})
