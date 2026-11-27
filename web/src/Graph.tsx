import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  Background,
  ReactFlow,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import type { Graph, GraphNode } from '@reader/types'
import { COLUMN, OCTAGON, STATE_COLOR, publicText } from './view'

type Actions = {
  onOpen: (node: GraphNode) => void
  onHover: (node: GraphNode | null) => void
}

const ActionsContext = createContext<Actions | null>(null)

function Octagon({ data }: NodeProps<Node<{ node: GraphNode; x: number }>>) {
  const actions = useContext(ActionsContext)
  const node = data.node
  return (
    <button
      type="button"
      className="octagon"
      data-node={node.key}
      data-state={node.state}
      data-pulse={node.pulse ? 'true' : 'false'}
      data-x={data.x}
      data-y={0}
      style={{
        background: STATE_COLOR[node.state],
        clipPath: OCTAGON,
        pointerEvents: 'all',
      }}
      onMouseDown={(event) => event.stopPropagation()}
      onMouseEnter={() => actions?.onHover(node)}
      onMouseLeave={() => actions?.onHover(null)}
      onClick={(event) => {
        event.stopPropagation()
        actions?.onOpen(node)
      }}
    >
      {node.key}
    </button>
  )
}

function SpineEdge(_props: EdgeProps<Edge<{ active: boolean }>>) {
  return null
}

const nodeTypes = { octagon: Octagon }
const edgeTypes = { spine: SpineEdge }
const fitView = false

export function Graph({
  graph,
  hidePending = true,
  onTogglePending,
  onOpen,
}: {
  graph: Graph
  hidePending?: boolean
  onTogglePending?: (hide: boolean) => void
  onOpen?: (node: GraphNode) => void
}) {
  const [hover, setHover] = useState<GraphNode | null>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = canvasRef.current
    if (!el) return
    const onWheel = (event: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return
      if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return
      el.scrollLeft += event.deltaY
      event.preventDefault()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])
  const visible = graph.nodes.filter((node) => !hidePending || node.state !== 'pending')
  const activeKey = visible.find((node) => node.state === 'in-progress')?.key ?? ''
  useEffect(() => {
    const el = canvasRef.current
    if (!el || !activeKey) return
    const index = visible.findIndex((node) => node.key === activeKey)
    if (index < 0) return
    const left = index * COLUMN
    const right = left + 140
    const viewRight = el.scrollLeft + el.clientWidth
    if (left >= el.scrollLeft && right <= viewRight) return
    el.scrollLeft = Math.max(0, left - 48)
  }, [activeKey, visible])
  const shown = new Set(visible.map((node) => node.key))
  const flowNodes = useMemo<Node[]>(
    () =>
      visible.map((node, index) => ({
        id: node.key,
        type: 'octagon',
        position: { x: index * COLUMN, y: 40 },
        width: 140,
        height: 88,
        data: { node, x: index * COLUMN },
        draggable: false,
        className: 'nodrag nopan',
        style: { pointerEvents: 'all' },
      })),
    [visible],
  )
  const flowEdges = useMemo<Edge[]>(
    () =>
      graph.edges
        .filter((edge) => shown.has(edge.from) && shown.has(edge.to))
        .map((edge) => ({
          id: `${edge.from}-${edge.to}`,
          source: edge.from,
          target: edge.to,
          type: 'spine',
          data: { active: edge.active },
        })),
    [graph.edges, shown],
  )
  const actions = useMemo<Actions>(
    () => ({
      onOpen: (node) => onOpen?.(node),
      onHover: setHover,
    }),
    [onOpen],
  )
  const width = Math.max(640, visible.length * COLUMN + 80)

  return (
    <section aria-label="Graph" data-mode={graph.mode}>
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
      <div
        className="canvas"
        ref={canvasRef}
        data-testid="canvas"
        data-fit={String(fitView)}
        style={{ overflowX: 'scroll' }}
      >
        <div data-testid="spine" style={{ position: 'relative', width, height: 520 }}>
          <ActionsContext.Provider value={actions}>
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              fitView={fitView}
              nodesDraggable={false}
              nodesConnectable={false}
              elementsSelectable
              panOnDrag={false}
              zoomOnScroll={false}
              zoomOnDoubleClick={false}
              preventScrolling={false}
              proOptions={{ hideAttribution: true }}
              colorMode="dark"
            >
              <Background color="#2c3340" />
            </ReactFlow>
          </ActionsContext.Provider>
          <svg
            data-testid="edges"
            style={{
              position: 'absolute',
              inset: 0,
              width,
              height: 520,
              pointerEvents: 'none',
              zIndex: 2,
            }}
          >
            {graph.edges
              .filter((edge) => shown.has(edge.from) && shown.has(edge.to))
              .map((edge) => {
                const from = visible.findIndex((node) => node.key === edge.from)
                const to = visible.findIndex((node) => node.key === edge.to)
                return (
                  <line
                    key={`${edge.from}-${edge.to}`}
                    data-edge={`${edge.from}-${edge.to}`}
                    data-active={edge.active ? 'true' : 'false'}
                    x1={from * COLUMN + 140}
                    y1={84}
                    x2={to * COLUMN}
                    y2={84}
                    stroke={edge.active ? '#d7dde8' : '#3d4556'}
                    strokeWidth={1}
                  />
                )
              })}
          </svg>
        </div>
      </div>
      {hover && (
        <div role="tooltip">
          <p>{publicText(hover.execution)}</p>
          <p>{publicText(hover.workDone)}</p>
        </div>
      )}
    </section>
  )
}
