const RAW = /"role"|"message"/

export const STATE_COLOR = {
  pending: '#8b909a',
  'in-progress': '#e0a100',
  completed: '#2f9e62',
  failed: '#c4544a',
  recoverable: '#6e7f93',
} as const

export const OCTAGON =
  'polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)'

export const COLUMN = 240

export function publicText(value: string | null | undefined) {
  if (!value || RAW.test(value)) return 'not found'
  return value
}

export function fieldText(values: string[]) {
  const clean = values.map((value) => publicText(value)).filter((value) => value !== 'not found')
  return clean.length > 0 ? clean.join(', ') : 'not found'
}
