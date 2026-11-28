import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  Background,
  ReactFlow,
  type Node,
  type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import type { Graph, GraphNode } from '@reader/types'
import { Hexagon, NodeTooltip } from './Hexagon'
import { lanesOf, type Lane } from './lanes'
import {
  COLUMN,
  EDGE_ACTIVE,
  EDGE_MUTED,
  LANE_H,
  LANE_TRACK,
  NODE_H,
  NODE_W,
  NODE_Y,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
  clampZoom,
  spineSegments,
  zoomLabel,
} from './view'

type Actions = {
  onOpen: (node: GraphNode) => void
  onHover: (node: GraphNode | null, anchor?: DOMRect) => void
}

const ActionsContext = createContext<Actions | null>(null)

function FlowHexagon({
  data,
}: NodeProps<Node<{ node: GraphNode; x: number; y: number; selected: boolean }>>) {
  const actions = useContext(ActionsContext)
  return (
    <Hexagon
      node={data.node}
      x={data.x}
      y={data.y}
      selected={data.selected}
      onOpen={actions?.onOpen}
      onHover={actions?.onHover}
    />
  )
}

const nodeTypes = { hexagon: FlowHexagon }
const fitView = false
const noEdges: never[] = []

export function GraphToolbar({
  hidePending,
  onTogglePending,
  zoom,
  onZoom,
}: {
  hidePending: boolean
  onTogglePending?: (hide: boolean) => void
  zoom: number
  onZoom?: (zoom: number) => void
}) {
  return (
    <div className="toolbar">
      <label>
        <input
          type="checkbox"
          checked={hidePending}
          onChange={(event) => onTogglePending?.(event.target.checked)}
        />{' '}
        Hide pending
      </label>
      <span className="toolbar-fill" />
      <div className="zoom" role="group" aria-label="Zoom">
        <button
          type="button"
          className="icon-button"
          aria-label="Zoom out"
          disabled={zoom <= ZOOM_MIN}
          onClick={() => onZoom?.(clampZoom(zoom - ZOOM_STEP))}
        >
          −
        </button>
        <button
          type="button"
          className="zoom-value"
          aria-label="Reset zoom"
          title="Reset zoom"
          onClick={() => onZoom?.(1)}
        >
          {zoomLabel(zoom)}
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label="Zoom in"
          disabled={zoom >= ZOOM_MAX}
          onClick={() => onZoom?.(clampZoom(zoom + ZOOM_STEP))}
        >
          +
        </button>
      </div>
    </div>
  )
}

export function Graph({
  graph,
  hidePending = false,
  onTogglePending,
  onOpen,
  selectedKey,
}: {
  graph: Graph
  hidePending?: boolean
  onTogglePending?: (hide: boolean) => void
  onOpen?: (node: GraphNode) => void
  selectedKey?: string
}) {
  const [hover, setHover] = useState<{ node: GraphNode; anchor?: DOMRect } | null>(null)
  const [zoom, setZoom] = useState(1)
  const canvasRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = canvasRef.current
    if (!el) return
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      setZoom((current) => clampZoom(current * Math.exp(-event.deltaY * 0.002)))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])
  const visible = graph.nodes.filter((node) => !hidePending || node.state !== 'pending')
  const lanes = useMemo(() => lanesOf(visible, graph.edges), [visible, graph.edges])
  const activeKey = visible.find((node) => node.state === 'in-progress')?.key ?? ''
  useEffect(() => {
    const el = canvasRef.current
    if (!el || !activeKey) return
    const lane = lanes.find((item) => item.nodes.some((node) => node.key === activeKey))
    const index = lane?.nodes.findIndex((node) => node.key === activeKey) ?? -1
    if (index < 0) return
    const left = index * COLUMN * zoom
    const right = left + NODE_W * zoom
    const viewRight = el.scrollLeft + el.clientWidth
    if (left >= el.scrollLeft && right <= viewRight) return
    el.scrollLeft = Math.max(0, left - 48)
  }, [activeKey, lanes, zoom])
  const actions = useMemo<Actions>(
    () => ({
      onOpen: (node) => onOpen?.(node),
      onHover: (node, anchor) => setHover(node ? { node, anchor } : null),
    }),
    [onOpen],
  )
  const longest = Math.max(0, ...lanes.map((lane) => lane.nodes.length))
  const width = Math.max(640, longest * COLUMN + 80)
  const height = lanes.length * LANE_H

  return (
    <section className="graph" aria-label="Graph" data-mode={graph.mode}>
      <GraphToolbar
        hidePending={hidePending}
        onTogglePending={onTogglePending}
        zoom={zoom}
        onZoom={setZoom}
      />
      <div
        className="canvas"
        ref={canvasRef}
        data-testid="canvas"
        data-fit={String(fitView)}
        style={{ overflowX: 'auto', overflowY: 'auto' }}
        onScroll={() => setHover(null)}
      >
        {lanes.length === 0 && <p className="canvas-empty">No agent is working now.</p>}
        <div
          className="zoom-frame"
          data-testid="zoom-frame"
          style={{ width: width * zoom, height: height * zoom }}
        >
          <div
            data-testid="spine"
            style={{
              position: 'relative',
              width,
              height,
              transform: `scale(${zoom})`,
              transformOrigin: '0 0',
            }}
          >
            <ActionsContext.Provider value={actions}>
              {lanes.map((lane, row) => (
                <AgentLane
                  key={lane.id}
                  lane={lane}
                  row={row}
                  width={width}
                  selectedKey={selectedKey}
                />
              ))}
            </ActionsContext.Provider>
          </div>
        </div>
      </div>
      {hover && <NodeTooltip node={hover.node} anchor={hover.anchor} />}
    </section>
  )
}

export function LaneHeader({ lane }: { lane: Pick<Lane, 'label' | 'title' | 'detail' | 'nodes'> }) {
  const count = lane.nodes.length
  return (
    <div className="lane-header">
      <span className="lane-label" title={lane.title || undefined}>
        {lane.label}
      </span>
      {lane.detail && <span className="lane-detail">{lane.detail}</span>}
      <span className="lane-count">
        {count} {count === 1 ? 'ticket' : 'tickets'}
      </span>
    </div>
  )
}

function AgentLane({
  lane,
  row,
  width,
  selectedKey,
}: {
  lane: Lane
  row: number
  width: number
  selectedKey?: string
}) {
  const flowNodes = useMemo<Node[]>(
    () =>
      lane.nodes.map((node, index) => ({
        id: node.key,
        type: 'hexagon',
        position: { x: index * COLUMN, y: NODE_Y },
        width: NODE_W,
        height: NODE_H,
        data: { node, x: index * COLUMN, y: row, selected: node.key === selectedKey },
        draggable: false,
        className: 'nodrag nopan',
        style: { pointerEvents: 'all' },
      })),
    [lane.nodes, row, selectedKey],
  )
  const position = (key: string) => lane.nodes.findIndex((node) => node.key === key)
  return (
    <div className="lane" role="group" aria-label={lane.label} style={{ width, height: LANE_H }}>
      <LaneHeader lane={lane} />
      <div className="lane-track" style={{ height: LANE_TRACK }}>
        <ReactFlow
          nodes={flowNodes}
          edges={noEdges}
          nodeTypes={nodeTypes}
          fitView={fitView}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable
          panOnDrag={false}
          zoomOnScroll={false}
          zoomOnPinch={false}
          zoomOnDoubleClick={false}
          preventScrolling={false}
          proOptions={{ hideAttribution: true }}
          colorMode="dark"
        >
          <Background color="#3a3a3a" gap={22} size={1} />
        </ReactFlow>
        <svg
          className="lane-edges"
          width={width}
          height={LANE_TRACK}
          viewBox={`0 0 ${width} ${LANE_TRACK}`}
          style={{ zIndex: 1 }}
          aria-hidden="true"
        >
          {lane.edges.map((edge) => {
            const segments = spineSegments(position(edge.from), position(edge.to))
            if (segments.length === 0) return null
            const y = NODE_Y + NODE_H / 2
            const stroke = edge.active ? EDGE_ACTIVE : EDGE_MUTED
            return (
              <g
                key={`${edge.from}-${edge.to}`}
                data-edge={`${edge.from}-${edge.to}`}
                data-active={edge.active ? 'true' : 'false'}
              >
                {segments.map((segment) => (
                  <line
                    key={`${segment.x1}-${segment.x2}`}
                    x1={segment.x1}
                    y1={y}
                    x2={segment.x2}
                    y2={y}
                    stroke={stroke}
                    strokeWidth={1}
                  />
                ))}
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
