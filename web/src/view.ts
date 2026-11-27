const RAW = /"role"|"message"/

export const STATE_COLOR = {
  pending: '#8b909a',
  'in-progress': '#e0a100',
  completed: '#2f9e62',
  failed: '#c4544a',
  recoverable: '#6e7f93',
} as const

export const NODE_W = 72
export const NODE_H = 40

export const LANE_HEADER = 32
export const LANE_TRACK = 96
export const LANE_H = LANE_HEADER + LANE_TRACK
export const NODE_Y = (LANE_TRACK - NODE_H) / 2

export const THIN = 1
export const HEAVY = 2.5

/** Same as --editor. Opaque so edge lines do not show through the hollow hex. */
export const HEX_FILL = '#181818'
/** Left and right tip of HEXAGON, where edge lines attach. */
export const HEX_LEFT = 1.5
export const HEX_RIGHT = 70.5

export const HEXAGON = '12,1.5 60,1.5 70.5,20 60,38.5 12,38.5 1.5,20'
export const HEXAGON_RING = '9.7,-2.5 62.3,-2.5 75.1,20 62.3,42.5 9.7,42.5 -3.1,20'

export const EDGE_MUTED = '#3d4556'
export const EDGE_ACTIVE = '#d7dde8'

export const ZOOM_MIN = 0.5
export const ZOOM_MAX = 2
export const ZOOM_STEP = 0.25

export function clampZoom(zoom: number) {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(zoom * 100) / 100))
}

// The page shows no percentages, so zoom reads as a multiplier.
export function zoomLabel(zoom: number) {
  return `${Number(zoom.toFixed(2))}×`
}

export const COLUMN = 120

/** One tip-to-tip segment per column gap. Never draws through a hex body. */
export function spineSegments(fromIndex: number, toIndex: number) {
  const left = Math.min(fromIndex, toIndex)
  const right = Math.max(fromIndex, toIndex)
  if (left < 0 || right < 0 || left === right) return []
  const segments: Array<{ x1: number; x2: number }> = []
  for (let index = left; index < right; index += 1) {
    segments.push({
      x1: index * COLUMN + HEX_RIGHT,
      x2: (index + 1) * COLUMN + HEX_LEFT,
    })
  }
  return segments
}

export function publicText(value: string | null | undefined) {
  if (!value || RAW.test(value)) return 'not found'
  return value
}

export function fieldText(values: string[]) {
  const clean = values.map((value) => publicText(value)).filter((value) => value !== 'not found')
  return clean.length > 0 ? clean.join(', ') : 'not found'
}
