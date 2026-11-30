import { useState } from 'react'
import type { Graph, GraphNode } from '@reader/types'
import { agentShortId, isIdleAgent, rowHoverTitle, rowKey } from './agents'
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

function stateLabel(node: GraphNode) {
  if (node.quiet && node.state === 'in-progress') return 'Quiet'
  return STATE_LABEL[node.state]
}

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
            const agent = agentShortId(node.sessionId)
            const showAgentChip = Boolean(agent) && !isAgentRow(node)
            return (
              <li key={node.key}>
                <button
                  type="button"
                  className="ticket-row"
                  data-state={node.quiet && node.state === 'in-progress' ? 'quiet' : node.state}
                  data-pulse={node.pulse ? 'true' : 'false'}
                  aria-pressed={selectedKey === node.key}
                  aria-label={`${key} ${node.title}${agent ? ` ${agent}` : ''}`}
                  title={rowHoverTitle(node)}
                  onClick={() => onOpen?.(node)}
                >
                  <span
                    className="ticket-dot"
                    style={{
                      background:
                        node.quiet && node.state === 'in-progress'
                          ? '#8b909a'
                          : STATE_COLOR[node.state],
                    }}
                    aria-hidden="true"
                  />
                  <span className="ticket-key">{key}</span>
                  <span className="ticket-title">
                    <span className="ticket-title-text">{node.title}</span>
                    {showAgentChip && <span className="ticket-agent">{agent}</span>}
                  </span>
                  <span className="ticket-meta">
                    {time !== 'not found' && (
                      <span className="ticket-time">{time}</span>
                    )}
                    <span className="ticket-state">{stateLabel(node)}</span>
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

function isAgentRow(node: GraphNode) {
  return node.key.startsWith('agent:')
}
