import type { Graph, GraphNode } from '@reader/types'
import { STATE_COLOR } from './view'

const STATE_LABEL = {
  pending: 'Pending',
  'in-progress': 'In progress',
  completed: 'Completed',
  failed: 'Failed',
  recoverable: 'Recoverable',
} as const

export function TicketList({
  graph,
  hidePending = true,
  onTogglePending,
  selectedKey,
  onOpen,
}: {
  graph: Graph
  hidePending?: boolean
  onTogglePending?: (hide: boolean) => void
  selectedKey?: string
  onOpen?: (node: GraphNode) => void
}) {
  const rows = graph.nodes.filter((node) => !hidePending || node.state !== 'pending')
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
      </div>
      {rows.length === 0 ? (
        <p className="canvas-empty">No tickets to show.</p>
      ) : (
        <ul className="ticket-rows" aria-label="Tickets">
          {rows.map((node) => (
            <li key={node.key}>
              <button
                type="button"
                className="ticket-row"
                data-state={node.state}
                data-pulse={node.pulse ? 'true' : 'false'}
                aria-pressed={selectedKey === node.key}
                aria-label={`${node.key} ${node.title}`}
                onClick={() => onOpen?.(node)}
              >
                <span
                  className="ticket-dot"
                  style={{ background: STATE_COLOR[node.state] }}
                  aria-hidden="true"
                />
                <span className="ticket-key">{node.key}</span>
                <span className="ticket-title">{node.title}</span>
                <span className="ticket-state">{STATE_LABEL[node.state]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
