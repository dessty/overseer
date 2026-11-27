import { useEffect, useState } from 'react'
import type { Graph, GraphNode, ProjectConfig } from '@reader/types'
import { DiveIn } from './DiveIn'
import { Graph as GraphView } from './Graph'
import { Overview } from './Overview'
import { pollEvery, READER } from './poll'
import { scenarios } from './mocks/scenarios'
import { Switcher } from './Switcher'
import { emptyGraph } from '@reader/types'

export function Page({
  graph,
  projects,
  current,
  onProject,
}: {
  graph: Graph
  projects: ProjectConfig[]
  current: string
  onProject: (projectId: string) => void
}) {
  const [hidePending, setHidePending] = useState(true)
  const [open, setOpen] = useState<GraphNode | null>(null)
  return (
    <div className="page">
      <div className="main">
        <Overview graph={graph} />
        <Switcher projects={projects} current={current} onChange={onProject} />
        <GraphView
          graph={graph}
          hidePending={hidePending}
          onTogglePending={setHidePending}
          onOpen={setOpen}
        />
      </div>
      <DiveIn node={open} onClose={() => setOpen(null)} />
    </div>
  )
}

export function App({
  preview,
  reader = READER,
}: {
  preview?: string
  reader?: string
}) {
  const previewGraph = preview ? scenarios[preview] : undefined
  const [projects, setProjects] = useState<ProjectConfig[]>([])
  const [current, setCurrent] = useState('')
  const [graph, setGraph] = useState<Graph | null>(previewGraph ?? null)

  useEffect(() => {
    if (previewGraph) return
    let stop = false
    fetch(`${reader}/projects`)
      .then((response) => response.json())
      .then((body: { projects: ProjectConfig[]; current: string | null }) => {
        if (stop) return
        setProjects(body.projects)
        setCurrent(body.current ?? body.projects[0]?.id ?? '')
      })
      .catch(() => {
        if (!stop) setProjects([])
      })
    return () => {
      stop = true
    }
  }, [previewGraph, reader])

  useEffect(() => {
    if (previewGraph || !current) return
    let stop = false
    const load = () => {
      fetch(`${reader}/graph?project=${encodeURIComponent(current)}`)
        .then((response) => response.json())
        .then((body: Graph) => {
          if (!stop) setGraph(body)
        })
        .catch(() => {})
    }
    load()
    const cancel = pollEvery(load, 5000)
    return () => {
      stop = true
      cancel()
    }
  }, [previewGraph, current, reader])

  if (previewGraph) {
    const project: ProjectConfig = {
      id: previewGraph.projectId || 'preview',
      name: previewGraph.projectName || 'Preview',
      root: '',
      mode: previewGraph.mode,
    }
    return (
      <Page
        graph={previewGraph}
        projects={[project]}
        current={project.id}
        onProject={() => {}}
      />
    )
  }

  return (
    <Page
      graph={graph ?? emptyGraph()}
      projects={projects}
      current={current}
      onProject={setCurrent}
    />
  )
}
