import type { ProjectConfig } from './types.js'

export const liveProject: ProjectConfig = {
  id: 'live',
  name: 'Live agents',
  root: '',
  mode: 'inference',
}

export function projectsOrLive(configured: ProjectConfig[]): ProjectConfig[] {
  return configured.length > 0 ? configured : [liveProject]
}
