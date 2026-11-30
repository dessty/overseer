import { applyEvents, parseEvents } from './events.js'
import { applyGit, emptyGit, type GitSnapshot } from './git.js'
import {
  inferAgentSessions,
  inferSessions,
  sessionsFromEvents,
  ticketKeyFromWorktree,
  type InferenceSession,
} from './infer.js'
import { seedTicketFiles } from './seed.js'
import { applyAgentPurpose } from './purpose.js'
import { applyQuiet } from './quiet.js'
import { markNodeEnded, markNodeRunning } from './timing.js'
import { attachTokens, type TokenRow } from './tokens.js'
import { applyWatch, type TranscriptSnap } from './watch.js'
import {
  emptyGraph,
  type Graph,
  type GraphNode,
  type HookEvent,
  type ProjectConfig,
} from './types.js'

export type BuildInput = {
  project?: ProjectConfig
  ticketMarkdown?: string
  ticketFiles?: string[]
  readTickets?: () => string[]
  git?: GitSnapshot
  transcripts?: TranscriptSnap[]
  events?: HookEvent[]
  eventsText?: string
  ticketsByRoot?: Record<string, string[]>
  tokenRows?: TokenRow[]
  agentNames?: Map<string, string>
  sessions?: InferenceSession[]
  now?: number
  hooksInstalled?: boolean
  freshCommitKeys?: string[]
}

function sameFile(eventFile: string, named: string) {
  const left = eventFile.replaceAll('\\', '/')
  const right = named.replaceAll('\\', '/')
  return left === right || left.endsWith('/' + right)
}

function applyFileProgress(nodes: GraphNode[], events: HookEvent[]) {
  const next = nodes.map((node) => ({ ...node, files: [...node.files] }))
  for (const event of events) {
    if (event.files.length === 0) continue
    for (const node of next) {
      if (node.state === 'completed') continue
      const hit = event.files.some((file) => node.files.some((named) => sameFile(file, named)))
      if (!hit) continue
      if (event.sessionId) node.sessionId = event.sessionId
      if (event.worktree) node.worktree = event.worktree
      if (event.branch) node.branch = event.branch
      if (event.kind === 'error') {
        node.state = 'failed'
        node.pulse = false
        node.quiet = false
        markNodeEnded(node, event.at)
        continue
      }
      node.state = 'in-progress'
      node.pulse = true
      node.quiet = false
      markNodeRunning(node, event.at)
      if (event.detail) node.execution = event.detail
    }
  }
  return next
}

/** Bind hook activity to a ticket when ticketId is set or the worktree folder starts with the WBS id. */
function bindWorktreeTickets(nodes: GraphNode[], events: HookEvent[]) {
  const next = nodes.map((node) => ({ ...node, files: [...node.files] }))
  const byKey = new Map(next.map((node) => [node.key, node]))
  for (const event of events) {
    const key =
      event.ticketId ??
      (event.worktree ? ticketKeyFromWorktree(event.worktree) : null)
    if (!key) continue
    const node = byKey.get(key)
    if (!node || node.state === 'completed') continue
    if (event.sessionId) node.sessionId = event.sessionId
    if (event.worktree) node.worktree = event.worktree
    if (event.branch) node.branch = event.branch
    if (event.kind === 'error') {
      node.state = 'failed'
      node.pulse = false
      node.quiet = false
      markNodeEnded(node, event.at)
      if (event.error || event.detail) {
        node.execution = event.error ?? event.detail
      }
      continue
    }
    if (event.kind === 'complete') {
      node.pulse = false
      markNodeEnded(node, event.at)
      continue
    }
    node.state = 'in-progress'
    node.pulse = true
    node.quiet = false
    markNodeRunning(node, event.at)
    if (event.detail) node.execution = event.detail
  }
  return next
}

function blankNode(
  seed: ReturnType<typeof seedTicketFiles>['nodes'][number],
): GraphNode {
  return {
    key: seed.key,
    title: seed.title,
    description: seed.description,
    mode: 'sdlc',
    state: seed.state,
    pulse: false,
    quiet: false,
    sessionId: null,
    worktree: null,
    branch: null,
    diverged: false,
    unmerged: false,
    model: null,
    tokens: 'not recorded',
    files: seed.files,
    decisions: [],
    openQuestions: seed.openQuestions,
    execution: 'not found',
    workDone: 'not found',
    retried: false,
    startedAt: null,
    endedAt: null,
  }
}

function describe(node: GraphNode): GraphNode {
  const work = [
    ...node.files.map((file) => `file ${file}`),
    ...node.decisions.map((decision) => `decision ${decision}`),
  ]
  return {
    ...node,
    workDone: work.length > 0 ? work.join('; ') : 'not found',
  }
}

function finish(graph: Graph) {
  for (const node of graph.nodes) {
    if (node.state === 'pending') graph.counts.pending += 1
    if (node.state === 'in-progress') graph.counts.inProgress += 1
    if (node.state === 'completed') graph.counts.completed += 1
    if (node.state === 'failed') graph.counts.failed += 1
    if (node.state === 'recoverable') graph.counts.recoverable += 1
  }
  graph.completionCount = graph.counts.completed
  graph.completionTotal = graph.nodes.length
  graph.status =
    graph.nodes.length > 0 && graph.counts.completed === graph.nodes.length
      ? 'done'
      : 'in-progress'
  graph.models = [
    ...new Set(
      graph.nodes
        .map((node) => node.model)
        .filter((model): model is string => Boolean(model)),
    ),
  ]
  graph.tokens = 'not recorded'
  return graph
}

export function buildGraph(input: BuildInput): Graph {
  const project = input.project
  if (!project) return emptyGraph()
  const graph = emptyGraph(project)
  graph.hooks = input.hooksInstalled ? 'on' : 'off'

  if (project.mode === 'inference') {
    const events = input.events ?? parseEvents(input.eventsText ?? '')
    const sessions = input.sessions ?? sessionsFromEvents(events)
    const covered = new Set<string>()
    const parts: string[] = []
    for (const [root, files] of Object.entries(input.ticketsByRoot ?? {})) {
      if (seedTicketFiles(files).nodes.length === 0) continue
      covered.add(root)
      parts.push(...files)
    }
    if (covered.size > 0) {
      const seeded = seedTicketFiles(parts)
      const coveredEvents = events.filter(
        (event) => event.worktree && covered.has(event.worktree),
      )
      let ticketNodes = applyFileProgress(
        seeded.nodes.map(blankNode),
        coveredEvents,
      )
      ticketNodes = bindWorktreeTickets(ticketNodes, events)
      const boundSessions = new Set(
        ticketNodes
          .map((node) => node.sessionId)
          .filter((id): id is string => Boolean(id)),
      )
      const agentSessions = sessions.filter(
        (item) => item.sessionId && !boundSessions.has(item.sessionId),
      )
      const uncoveredSessions = sessions.filter(
        (item) => !covered.has(item.worktree) && !item.sessionId,
      )
      const extra = [
        ...inferAgentSessions(agentSessions),
        ...inferSessions(uncoveredSessions),
      ]
      const loose = events.filter((event) => {
        if (event.sessionId && !boundSessions.has(event.sessionId)) return true
        return !event.worktree || !covered.has(event.worktree)
      })
      const applied = applyEvents(extra, loose)
      const clock = input.now ?? Date.now()
      graph.nodes = applyQuiet(
        applyAgentPurpose(
          attachTokens(
            [...ticketNodes, ...applied.nodes],
            input.tokenRows ?? [],
          ).map(describe),
          input.agentNames ?? new Map(),
        ),
        events,
        clock,
      )
      graph.unassigned = applied.unassigned
      const live = new Map(graph.nodes.map((node) => [node.key, node]))
      graph.edges = seeded.edges.map((edge) => ({
        ...edge,
        active:
          live.get(edge.from)?.state === 'in-progress' ||
          live.get(edge.to)?.state === 'in-progress',
      }))
      return finish(graph)
    }
    const seeded = inferSessions(sessions)
    const applied = applyEvents(seeded, events)
    const clock = input.now ?? Date.now()
    graph.nodes = applyQuiet(
      applyAgentPurpose(
        attachTokens(applied.nodes, input.tokenRows ?? []).map(describe),
        input.agentNames ?? new Map(),
      ),
      events,
      clock,
    )
    graph.unassigned = applied.unassigned
    graph.edges = []
    return finish(graph)
  }

  const ticketParts =
    input.ticketFiles ??
    (input.readTickets ? input.readTickets() : [input.ticketMarkdown ?? ''])
  const seeded = seedTicketFiles(ticketParts)
  let nodes = seeded.nodes.map(blankNode)
  nodes = applyGit(nodes, input.git ?? emptyGit())
  const events = input.events ?? parseEvents(input.eventsText ?? '')
  const hookKeys = new Set(
    events.map((event) => event.ticketId).filter((id): id is string => Boolean(id)),
  )
  const watched = applyWatch(
    nodes,
    input.transcripts ?? [],
    input.now ?? Date.now(),
    hookKeys,
    new Set(input.freshCommitKeys ?? []),
  )
  const applied = applyEvents(watched.nodes, events)
  nodes = attachTokens(applied.nodes, input.tokenRows ?? [])
  graph.nodes = nodes.map(describe)
  graph.unassigned = [...watched.unassigned, ...applied.unassigned]
  const live = new Map(graph.nodes.map((node) => [node.key, node]))
  graph.edges = seeded.edges.map((edge) => ({
    ...edge,
    active:
      live.get(edge.from)?.state === 'in-progress' ||
      live.get(edge.to)?.state === 'in-progress',
  }))
  return finish(graph)
}
