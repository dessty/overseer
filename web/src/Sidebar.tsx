import { useId, type ReactNode } from 'react'
import type { Graph, NodeState, ProjectConfig } from '@reader/types'
import { Switcher } from './Switcher'
import { STATE_COLOR } from './view'

const RING_R = 26
const RING_C = 2 * Math.PI * RING_R

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section className="sidebar-section" aria-labelledby={id}>
      <h2 id={id} className="sidebar-heading">
        {title}
      </h2>
      {children}
    </section>
  )
}

function Row({
  label,
  value,
  state,
}: {
  label: string
  value: ReactNode
  state?: NodeState
}) {
  return (
    <div className="stat-row">
      <dt>
        {state && (
          <svg className="stat-dot" width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
            <circle cx="4" cy="4" r="3.5" fill={STATE_COLOR[state]} />
          </svg>
        )}
        {label}
      </dt>
      <dd title={typeof value === 'string' ? value : undefined}>{value}</dd>
    </div>
  )
}

function StatusIcon({ done }: { done: boolean }) {
  return done ? (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="7" fill="none" stroke={STATE_COLOR.completed} strokeWidth="1.5" />
      <path d="M5 8.2 7.1 10.3 11 6" fill="none" stroke={STATE_COLOR.completed} strokeWidth="1.5" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="7" fill="none" stroke={STATE_COLOR['in-progress']} strokeWidth="1.5" />
      <path d="M8 1a7 7 0 0 1 0 14z" fill={STATE_COLOR['in-progress']} />
    </svg>
  )
}

function describe(graph: Graph) {
  if (graph.completionTotal === 0) return 'No tickets yet'
  if (graph.status === 'done') return 'All tickets completed'
  const working = graph.counts.inProgress
  if (working === 0) return 'No ticket working'
  return `${working} ${working === 1 ? 'ticket' : 'tickets'} working`
}

function Ring({ done, total }: { done: number; total: number }) {
  const fraction = total > 0 ? done / total : 0
  return (
    <div
      className="ring"
      role="img"
      aria-label={`${done} of ${total} tickets completed`}
      data-fraction={String(fraction)}
    >
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
        <circle className="ring-track" cx="32" cy="32" r={RING_R} />
        <circle
          className="ring-fill"
          cx="32"
          cy="32"
          r={RING_R}
          stroke={STATE_COLOR.completed}
          strokeDasharray={`${RING_C * fraction} ${RING_C}`}
          transform="rotate(-90 32 32)"
        />
      </svg>
      <span className="ring-label">{total - done} left</span>
    </div>
  )
}

export function Sidebar({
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
  const done = graph.status === 'done'
  const working = graph.nodes.filter((node) => node.state === 'in-progress')
  const agent = working[0]
  const ticket = agent ? `${agent.key}${working.length > 1 ? ` +${working.length - 1}` : ''}` : 'none'
  const activity = !agent ? 'Idle' : agent.pulse ? 'Working' : 'Quiet'
  const model = graph.models.length > 0 ? graph.models.join(', ') : 'not recorded'
  return (
    <>
      <Section title="Overview">
        <div className="status-line" data-status={graph.status}>
          <StatusIcon done={done} />
          <span className="status-label">{done ? 'Done' : 'In progress'}</span>
          <span className="status-count">
            {graph.completionCount} of {graph.completionTotal}
          </span>
        </div>
        <p className="status-note">{describe(graph)}</p>
        <Ring done={graph.completionCount} total={graph.completionTotal} />
      </Section>
      <Section title="Tickets">
        <dl className="stats">
          <Row label="In progress" value={graph.counts.inProgress} state="in-progress" />
          <Row label="Pending" value={graph.counts.pending} state="pending" />
          <Row label="Recoverable" value={graph.counts.recoverable} state="recoverable" />
          <Row label="Failed" value={graph.counts.failed} state="failed" />
        </dl>
      </Section>
      <Section title="Agent">
        <dl className="stats">
          <Row label="Ticket" value={ticket} />
          <Row label="Activity" value={activity} />
          <Row label="Model" value={model} />
          <Row label="Tokens" value={graph.tokens} />
        </dl>
      </Section>
      <Section title="Project">
        <Switcher projects={projects} current={current} onChange={onProject} />
        <dl className="stats">
          <Row label="Mode" value={graph.mode === 'sdlc' ? 'SDLC' : 'Inference'} />
          <Row label="Hooks" value={graph.hooks} />
        </dl>
      </Section>
    </>
  )
}
