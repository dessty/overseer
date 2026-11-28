import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createApp } from './server.js'
import { buildGraph } from './build.js'
import { parseEvents } from './events.js'
import { readTokenRows } from './tokens.js'
import { cursorPaths } from './cursor.js'
import { readAgentNames } from './names.js'
import { projectsOrLive } from './live.js'
import { filterEventsForProject, inferenceRoots } from './scope.js'
import type { ProjectConfig } from './types.js'

export function overseerHome() {
  return process.env.OVERSEER_HOME ?? join(homedir(), '.overseer')
}

export function loadProjects(home = overseerHome()): ProjectConfig[] {
  const file = join(home, 'projects.json')
  if (!existsSync(file)) return []
  return JSON.parse(readFileSync(file, 'utf8')) as ProjectConfig[]
}

function readIf(path: string) {
  return existsSync(path) ? readFileSync(path, 'utf8') : ''
}

const port = Number(process.env.PORT ?? 8787)
const home = overseerHome()
mkdirSync(home, { recursive: true })
const projects = projectsOrLive(loadProjects(home))
const hooksInstalled = existsSync(join(homedir(), '.cursor', 'hooks.json'))
  ? readFileSync(join(homedir(), '.cursor', 'hooks.json'), 'utf8').includes(
      'overseer-event.sh',
    )
  : false

const app = createApp({
  projects,
  hooksInstalled,
  graphFor(projectId) {
    const project = projects.find((item) => item.id === projectId)
    if (!project) return buildGraph({ project: projects[0], ticketMarkdown: '' })
    const eventsText = readIf(join(home, 'events.jsonl'))
    const allEvents = parseEvents(eventsText)
    const ticketFiles =
      project.mode === 'sdlc'
        ? [
            join(project.root, '.work', 'tickets.md'),
            join(project.root, '.work', 'web', 'tickets.md'),
          ].map((file) => readIf(file))
        : []
    const ticketsByRoot: Record<string, string[]> = {}
    const scopedEvents =
      project.mode === 'inference'
        ? filterEventsForProject(allEvents, project.root)
        : allEvents
    if (project.mode === 'inference') {
      const roots = inferenceRoots(
        project.root,
        scopedEvents
          .map((event) => event.worktree)
          .filter((root): root is string => Boolean(root)),
      )
      for (const root of roots) {
        ticketsByRoot[root] = [
          readIf(join(root, '.work', 'tickets.md')),
          readIf(join(root, '.work', 'web', 'tickets.md')),
        ].filter(Boolean)
      }
    }
    const paths = cursorPaths()
    const graph = buildGraph({
      project,
      ticketFiles,
      ticketsByRoot,
      events: scopedEvents,
      tokenRows: readTokenRows(paths.trackingDb),
      agentNames: readAgentNames(paths.stateDb),
      hooksInstalled,
    })
    writeFileSync(join(home, 'graph.json'), JSON.stringify(graph))
    return graph
  },
})

const running = await app.listen(port)
console.log(`overseer reader on http://127.0.0.1:${running.port}`)
