import { useId, type ReactNode } from 'react'
import type { GraphNode, ProjectConfig } from '@reader/types'
import { ActivityBar, StatusBar, TabBar, TitleBar } from './Chrome'
import { DiveIn } from './DiveIn'
import { GraphToolbar, LaneHeader } from './Graph'
import { lanesOf } from './lanes'
import { Hexagon, NodeTooltip } from './Hexagon'
import { makeGraph, makeNode, scenarios } from './mocks/scenarios'
import { Sidebar } from './Sidebar'
import { EDGE_ACTIVE, EDGE_MUTED, ZOOM_MAX, ZOOM_MIN } from './view'

const NODE_ROWS: Array<{ label: string; node: GraphNode; notes: string }> = [
  {
    label: 'pending',
    node: makeNode({ key: '1.10.2', state: 'pending' }),
    notes: 'Thin gray outline, muted label. Hidden while "Hide pending" is on.',
  },
  {
    label: 'in-progress',
    node: makeNode({ key: '1.9.1', state: 'in-progress' }),
    notes: 'Heavy amber outline. Two rings radiate out while the node is working.',
  },
  {
    label: 'quiet',
    node: makeNode({ key: '1.9.1', state: 'in-progress', pulse: false, quiet: true }),
    notes: 'In progress with no recent activity. Heavy outline, no rings.',
  },
  {
    label: 'completed',
    node: makeNode({ key: '1.8.4', state: 'completed' }),
    notes: 'Thin green outline.',
  },
  {
    label: 'failed',
    node: makeNode({ key: '1.8.5', state: 'failed', pulse: false }),
    notes: 'Thin red outline.',
  },
  {
    label: 'recoverable',
    node: makeNode({ key: '1.8.6', state: 'recoverable' }),
    notes: 'Thin slate outline.',
  },
]

const PROJECTS: ProjectConfig[] = [
  { id: 'async-pdf-processing', name: 'Async PDF', root: '', mode: 'sdlc' },
  { id: 'side', name: 'Side project', root: '', mode: 'inference' },
]

const DONE = makeGraph([
  makeNode({ key: '1.9.1', state: 'completed' }),
  makeNode({ key: '1.10.2', state: 'completed' }),
])

const LANES = lanesOf(scenarios.agents.nodes, scenarios.agents.edges).filter(
  (lane) => lane.detail || !lane.title,
)

const SIDEBARS = [
  { label: 'In progress, no ticket working', graph: scenarios.counts },
  { label: 'Agent working, model recorded', graph: scenarios.tokens },
  { label: 'Agent quiet', graph: scenarios.quiet },
  { label: 'Done', graph: DONE },
]

const FILLED: GraphNode = { ...scenarios.working.nodes[0], quiet: true }
const EMPTY = makeNode({ key: '1.10.2', state: 'pending' })
const TIP = makeNode({
  key: '1.9.1',
  state: 'in-progress',
  execution: 'edited App.tsx',
  workDone: 'file web/src/App.tsx',
})

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section className="catalog-section" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  )
}

function Specimen({
  label,
  className,
  children,
}: {
  label: string
  className?: string
  children: ReactNode
}) {
  return (
    <figure className="specimen">
      <div className={className ? `specimen-stage ${className}` : 'specimen-stage'}>{children}</div>
      <figcaption>{label}</figcaption>
    </figure>
  )
}

export function Catalog() {
  return (
    <div className="ide">
      <TitleBar title="Components" route="components" />
      <main className="catalog">
        <h1>Components</h1>
        <p className="catalog-lead">Each part of the Overseer page, in every state it can show.</p>

        <Section title="Hexagon node">
          <table className="state-table">
            <thead>
              <tr>
                <th scope="col">State</th>
                <th scope="col">Default</th>
                <th scope="col">Hover</th>
                <th scope="col">Selected</th>
                <th scope="col">Notes</th>
              </tr>
            </thead>
            <tbody>
              {NODE_ROWS.map((row) => (
                <tr key={row.label} aria-label={row.label}>
                  <th scope="row">{row.label}</th>
                  <td>
                    <Hexagon node={row.node} />
                  </td>
                  <td>
                    <Hexagon node={row.node} hover />
                  </td>
                  <td>
                    <Hexagon node={row.node} selected />
                  </td>
                  <td className="state-notes">{row.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section title="Edge">
          <div className="specimen-row">
            <Specimen label="Muted, between idle nodes">
              <svg width="120" height="12" aria-hidden="true">
                <line x1="0" y1="6" x2="120" y2="6" stroke={EDGE_MUTED} strokeWidth={1} />
              </svg>
            </Specimen>
            <Specimen label="Active, leaving a working node">
              <svg width="120" height="12" aria-hidden="true">
                <line x1="0" y1="6" x2="120" y2="6" stroke={EDGE_ACTIVE} strokeWidth={1} />
              </svg>
            </Specimen>
          </div>
        </Section>

        <Section title="Agent lane header">
          <div className="specimen-column">
            {LANES.map((lane) => (
              <Specimen key={lane.id} label={lane.title ? 'Agent with a session' : 'Tickets with no agent'} className="stage-wide">
                <LaneHeader lane={lane} />
              </Specimen>
            ))}
          </div>
        </Section>

        <Section title="Title bar">
          <div className="specimen-column">
            <Specimen label="On the graph page" className="stage-wide">
              <TitleBar title="Async PDF" route="graph" />
            </Specimen>
            <Specimen label="On the components page" className="stage-wide">
              <TitleBar title="Components" route="components" />
            </Specimen>
          </div>
        </Section>

        <Section title="Activity bar">
          <div className="specimen-row">
            <Specimen label="Active" className="stage-activity">
              <ActivityBar />
            </Specimen>
            <Specimen label="Inactive" className="stage-activity">
              <ActivityBar active={false} />
            </Specimen>
          </div>
        </Section>

        <Section title="Tab bar">
          <Specimen label="Active tab" className="stage-wide">
            <TabBar label="Graph" />
          </Specimen>
        </Section>

        <Section title="Sidebar">
          <div className="specimen-row">
            {SIDEBARS.map((sidebar) => (
              <Specimen key={sidebar.label} label={sidebar.label} className="stage-sidebar">
                <div className="sidebar">
                  <Sidebar
                    graph={sidebar.graph}
                    projects={PROJECTS}
                    current={PROJECTS[0].id}
                    onProject={() => {}}
                  />
                </div>
              </Specimen>
            ))}
          </div>
        </Section>

        <Section title="Graph toolbar">
          <div className="specimen-column">
            <Specimen label="Default: pending hidden, 1× zoom" className="stage-wide">
              <GraphToolbar hidePending zoom={1} />
            </Specimen>
            <Specimen label="Pending shown" className="stage-wide">
              <GraphToolbar hidePending={false} zoom={1} />
            </Specimen>
            <Specimen label="Minimum zoom, zoom out disabled" className="stage-wide">
              <GraphToolbar hidePending zoom={ZOOM_MIN} />
            </Specimen>
            <Specimen label="Maximum zoom, zoom in disabled" className="stage-wide">
              <GraphToolbar hidePending zoom={ZOOM_MAX} />
            </Specimen>
          </div>
        </Section>

        <Section title="Node summary panel">
          <div className="specimen-row">
            <Specimen label="Filled, with quiet and unmerged tags" className="stage-panel">
              <DiveIn node={FILLED} onClose={() => {}} />
            </Specimen>
            <Specimen label="Empty summary" className="stage-panel">
              <DiveIn node={EMPTY} onClose={() => {}} />
            </Specimen>
          </div>
        </Section>

        <Section title="Tooltip">
          <div className="specimen-row">
            <Specimen label="Node hover">
              <NodeTooltip node={TIP} />
            </Specimen>
          </div>
        </Section>

        <Section title="Status bar">
          <div className="specimen-column">
            <Specimen label="SDLC mode" className="stage-wide">
              <StatusBar mode="sdlc" done={2} total={4} />
            </Specimen>
            <Specimen label="Inference mode" className="stage-wide">
              <StatusBar mode="inference" done={0} total={1} />
            </Specimen>
          </div>
        </Section>
      </main>
    </div>
  )
}
