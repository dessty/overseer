import { useEffect, useState } from 'react'
import type { Graph, GraphNode, ProjectConfig } from '@reader/types'
import { Catalog } from './Catalog'
import { ActivityBar, StatusBar, TabBar, TitleBar, type ActivityView } from './Chrome'
import { DiveIn } from './DiveIn'
import { Graph as GraphView } from './Graph'
import { checkReaderHealth, HEALTH_MS, type ReaderHealth } from './health'
import { pollEvery, READER } from './poll'
import { useRoute } from './route'
import { scenarios } from './mocks/scenarios'
import { Sidebar } from './Sidebar'
import { TicketList } from './TicketList'
import { emptyGraph } from '@reader/types'

export function Page({
  graph,
  projects,
  current,
  onProject,
  readerHealth = 'checking',
}: {
  graph: Graph
  projects: ProjectConfig[]
  current: string
  onProject: (projectId: string) => void
  readerHealth?: ReaderHealth
}) {
  const [hidePending, setHidePending] = useState(true)
  const [open, setOpen] = useState<GraphNode | null>(null)
  const [view, setView] = useState<ActivityView>('graph')
  return (
    <div className="ide">
      <TitleBar title={graph.projectName} route="graph" reader={readerHealth} />
      <div className="workbench">
        <ActivityBar view={view} onView={setView} />
        <aside className="sidebar" aria-label="Sidebar">
          <Sidebar graph={graph} projects={projects} current={current} onProject={onProject} />
        </aside>
        <div className="editor">
          <TabBar label={view === 'graph' ? 'Graph' : 'Tickets'} />
          <div className="editor-body">
            {view === 'graph' ? (
              <GraphView
                graph={graph}
                hidePending={hidePending}
                onTogglePending={setHidePending}
                onOpen={setOpen}
                selectedKey={open?.key}
              />
            ) : (
              <TicketList
                graph={graph}
                hidePending={hidePending}
                onTogglePending={setHidePending}
                onOpen={setOpen}
                selectedKey={open?.key}
              />
            )}
          </div>
        </div>
        <DiveIn node={open} onClose={() => setOpen(null)} />
      </div>
      <StatusBar mode={graph.mode} done={graph.completionCount} total={graph.completionTotal} />
    </div>
  )
}

export function Root({ preview }: { preview?: string }) {
  const route = useRoute()
  return route === 'components' ? <Catalog /> : <App preview={preview} />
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
  const [readerHealth, setReaderHealth] = useState<ReaderHealth>('checking')

  useEffect(() => {
    let stop = false
    const load = () => {
      checkReaderHealth(reader).then((next) => {
        if (!stop) setReaderHealth(next)
      })
    }
    load()
    const cancel = pollEvery(load, HEALTH_MS)
    return () => {
      stop = true
      cancel()
    }
  }, [reader])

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
        readerHealth={readerHealth}
      />
    )
  }

  return (
    <Page
      graph={graph ?? emptyGraph()}
      projects={projects}
      current={current}
      onProject={setCurrent}
      readerHealth={readerHealth}
    />
  )
}
