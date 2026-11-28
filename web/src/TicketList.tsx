import { useState } from 'react'
import type { Graph, GraphNode } from '@reader/types'
import { isIdleAgent, rowKey } from './agents'
import { elapsedLabel } from './elapsed'
import { useNow } from './useNow'
import { STATE_COLOR } from './view'

const STATE_LABEL = {
  pending: 'Pending',
  'in-progress': 'In progress',
  completed: 'Completed',
  failed: 'Failed',
  recoverable: 'Recoverable',
} as const

export { isIdleAgent, rowKey } from './agents'

export function TicketList({
  graph,
  hidePending = false,
  onTogglePending,
  selectedKey,
  onOpen,
  now: fixedNow,
}: {
  graph: Graph
  hidePending?: boolean
  onTogglePending?: (hide: boolean) => void
  selectedKey?: string
  onOpen?: (node: GraphNode) => void
  now?: number
}) {
  const [showIdleAgents, setShowIdleAgents] = useState(false)
  const rows = graph.nodes.filter((node) => {
    if (hidePending && node.state === 'pending') return false
    if (!showIdleAgents && isIdleAgent(node)) return false
    return true
  })
  const running = rows.some((node) => node.startedAt && !node.endedAt)
  const now = useNow(running, 1000, fixedNow)
  const idleCount = graph.nodes.filter(isIdleAgent).length
  return (
    <section className="ticket-list" aria-label="Ticket list">
      <div className="toolbar">
        <label>
          <input
            type="checkbox"
            checked={hidePending}
            onChange={(event) => onTogglePending?.(event.target.checked)}
          />{' '}
          Hide pending
        </label>
        {idleCount > 0 && (
          <label>
            <input
              type="checkbox"
              checked={showIdleAgents}
              onChange={(event) => setShowIdleAgents(event.target.checked)}
            />{' '}
            Show idle agents
          </label>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="canvas-empty">No tickets to show.</p>
      ) : (
        <ul className="ticket-rows" aria-label="Tickets">
          {rows.map((node) => {
            const time = elapsedLabel(node.startedAt, node.endedAt, now)
            const key = rowKey(node)
            return (
              <li key={node.key}>
                <button
                  type="button"
                  className="ticket-row"
                  data-state={node.state}
                  data-pulse={node.pulse ? 'true' : 'false'}
                  aria-pressed={selectedKey === node.key}
                  aria-label={`${key} ${node.title}`}
                  onClick={() => onOpen?.(node)}
                >
                  <span
                    className="ticket-dot"
                    style={{ background: STATE_COLOR[node.state] }}
                    aria-hidden="true"
                  />
                  <span className="ticket-key">{key}</span>
                  <span className="ticket-title">{node.title}</span>
                  <span className="ticket-meta">
                    {time !== 'not found' && (
                      <span className="ticket-time">{time}</span>
                    )}
                    <span className="ticket-state">{STATE_LABEL[node.state]}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
