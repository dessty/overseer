import type { CSSProperties } from 'react'
import type { GraphNode } from '@reader/types'
import {
  HEAVY,
  HEX_FILL,
  HEXAGON,
  HEXAGON_RING,
  NODE_H,
  NODE_W,
  STATE_COLOR,
  THIN,
  publicText,
} from './view'

export function Hexagon({
  node,
  x = 0,
  y = 0,
  selected = false,
  hover = false,
  onOpen,
  onHover,
}: {
  node: GraphNode
  x?: number
  y?: number
  selected?: boolean
  hover?: boolean
  onOpen?: (node: GraphNode) => void
  onHover?: (node: GraphNode | null, anchor?: DOMRect) => void
}) {
  const color = STATE_COLOR[node.state]
  return (
    <button
      type="button"
      className="hexagon"
      title={node.key}
      aria-pressed={selected}
      data-node={node.key}
      data-state={node.state}
      data-pulse={node.pulse ? 'true' : 'false'}
      data-hover={hover ? 'true' : undefined}
      data-x={x}
      data-y={y}
      style={
        {
          width: NODE_W,
          height: NODE_H,
          pointerEvents: 'all',
          '--node-color': color,
        } as CSSProperties
      }
      onMouseDown={(event) => event.stopPropagation()}
      onMouseEnter={(event) => onHover?.(node, event.currentTarget.getBoundingClientRect())}
      onMouseLeave={() => onHover?.(null)}
      onClick={(event) => {
        event.stopPropagation()
        onOpen?.(node)
      }}
    >
      <svg
        className="hexagon-outline"
        width={NODE_W}
        height={NODE_H}
        viewBox={`0 0 ${NODE_W} ${NODE_H}`}
        aria-hidden="true"
      >
        {node.pulse && (
          <>
            <polygon className="hexagon-ripple" points={HEXAGON} />
            <polygon className="hexagon-ripple" points={HEXAGON} />
          </>
        )}
        <polygon
          className="hexagon-shape"
          points={HEXAGON}
          fill={HEX_FILL}
          stroke={color}
          strokeWidth={node.state === 'in-progress' ? HEAVY : THIN}
          strokeLinejoin="round"
        />
        {selected && <polygon className="hexagon-ring" points={HEXAGON_RING} />}
      </svg>
      <span className="hexagon-label">{node.key}</span>
    </button>
  )
}

export const TOOLTIP_W = 320

export function NodeTooltip({ node, anchor }: { node: GraphNode; anchor?: DOMRect }) {
  const style = anchor
    ? {
        position: 'fixed' as const,
        left: Math.max(8, Math.min(anchor.left, window.innerWidth - TOOLTIP_W - 8)),
        top: anchor.bottom + 8,
      }
    : undefined
  return (
    <div className={anchor ? 'tooltip is-floating' : 'tooltip'} role="tooltip" style={style}>
      <p>{publicText(node.execution)}</p>
      <p>{publicText(node.workDone)}</p>
    </div>
  )
}
