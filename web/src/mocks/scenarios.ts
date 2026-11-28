import type { Graph, GraphEdge, GraphNode } from '@reader/types'

export function makeNode(
  patch: Partial<GraphNode> & Pick<GraphNode, 'key' | 'state'>,
): GraphNode {
  const node: GraphNode = {
    title: patch.title ?? patch.key,
    description: '',
    mode: 'sdlc',
    pulse: false,
    quiet: false,
    sessionId: null,
    worktree: null,
    branch: null,
    diverged: false,
    unmerged: false,
    model: null,
    tokens: 'not recorded',
    files: [],
    decisions: [],
    openQuestions: [],
    execution: 'not found',
    workDone: 'not found',
    retried: false,
    startedAt: null,
    endedAt: null,
    ...patch,
  }
  node.pulse = patch.pulse ?? patch.state === 'in-progress'
  return node
}

export function makeGraph(
  nodes: GraphNode[],
  edges: Array<Pick<GraphEdge, 'from' | 'to' | 'active'>> = [],
  patch: Partial<Graph> = {},
): Graph {
  const counts = {
    pending: nodes.filter((node) => node.state === 'pending').length,
    inProgress: nodes.filter((node) => node.state === 'in-progress').length,
    completed: nodes.filter((node) => node.state === 'completed').length,
    failed: nodes.filter((node) => node.state === 'failed').length,
    recoverable: nodes.filter((node) => node.state === 'recoverable').length,
  }
  return {
    projectId: 'async-pdf-processing',
    projectName: 'Async PDF',
    mode: 'sdlc',
    status: counts.completed === nodes.length && nodes.length > 0 ? 'done' : 'in-progress',
    completionCount: counts.completed,
    completionTotal: nodes.length,
    counts,
    models: [],
    tokens: 'not recorded',
    hooks: 'off',
    nodes,
    edges: edges.map((edge) => ({ ...edge, active: edge.active })),
    unassigned: [],
    ...patch,
  }
}

const work = makeNode({
  key: '1.9.1',
  state: 'in-progress',
  title: 'Add the web page',
  description: 'Build the page shell and wire the graph.',
  execution: 'edited App.tsx',
  workDone: 'file web/src/App.tsx',
  files: ['web/src/App.tsx'],
  decisions: ['feat: 1.9.1 page'],
  openQuestions: ['Is the page local?'],
  worktree: '/Users/dessty/.cursor/worktrees/async-pdf-processing/web',
  branch: 'web/2.6.2-keyboard-axe',
  unmerged: true,
  startedAt: '2026-11-27T16:00:00.000Z',
  endedAt: '2026-11-27T16:02:14.000Z',
})

const waiting = makeNode({ key: '1.10.2', state: 'pending', title: 'Write the README' })

export const scenarios: Record<string, Graph> = {
  pending: makeGraph([
    makeNode({ key: '1.9.1', state: 'pending' }),
    makeNode({ key: '1.10.2', state: 'pending' }),
  ], [{ from: '1.9.1', to: '1.10.2', active: false }]),
  working: makeGraph([work, waiting], [{ from: '1.9.1', to: '1.10.2', active: true }]),
  completed: makeGraph([
    makeNode({ key: '1.9.1', state: 'completed', workDone: 'file README.md', files: ['README.md'] }),
  ]),
  failed: makeGraph([
    makeNode({
      key: '1.9.1',
      state: 'failed',
      pulse: false,
      execution: 'tool failed',
    }),
  ]),
  retry: makeGraph([
    makeNode({
      key: '1.9.1',
      state: 'in-progress',
      execution: 'retry',
      workDone: 'file web/src/App.tsx',
    }),
  ]),
  quiet: makeGraph([
    makeNode({
      key: '1.9.1',
      state: 'in-progress',
      pulse: false,
      quiet: true,
      execution: 'waiting',
      workDone: 'file web/src/App.tsx',
    }),
    makeNode({ key: '1.10.2', state: 'recoverable', pulse: false }),
  ]),
  counts: makeGraph([
    makeNode({ key: '1.9.1', state: 'completed' }),
    makeNode({ key: '1.9.2', state: 'completed' }),
    makeNode({ key: '1.10.1', state: 'pending' }),
    makeNode({ key: '1.10.2', state: 'failed', pulse: false }),
  ]),
  tokens: makeGraph(
    [makeNode({ key: '1.9.1', state: 'in-progress', model: 'grok-4.7', tokens: 'not recorded' })],
    [],
    { models: ['grok-4.7'], tokens: 'not recorded' },
  ),
  unmerged: makeGraph([work]),
  hover: makeGraph([
    makeNode({
      key: '1.9.1',
      state: 'in-progress',
      execution: '{"role":"assistant","message":"raw transcript line"}',
      workDone: 'file web/src/App.tsx',
      rawLog: '{"role":"user","message":"secret log"}',
    }),
  ]),
  spine: makeGraph(
    ['1.9.1', '1.9.2', '1.10.1', '1.10.2'].map((key, index) =>
      makeNode({
        key,
        state: index === 0 ? 'in-progress' : 'pending',
      }),
    ),
    [
      { from: '1.9.1', to: '1.9.2', active: true },
      { from: '1.9.2', to: '1.10.1', active: false },
      { from: '1.10.1', to: '1.10.2', active: false },
    ],
  ),
  /** A: 2 done, 2 working, 3 pending. B: 1 done, 3 pending. C: 1 failed, 4 pending. */
  mixed: makeGraph(
    [
      makeNode({
        key: '1.9.1',
        state: 'completed',
        title: 'Add the web page',
        sessionId: 'a1b2c3d4-0000-4000-8000-000000000001',
        worktree: '/wt/async-pdf/web',
        branch: 'web/1.9-page',
      }),
      makeNode({
        key: '1.9.2',
        state: 'completed',
        title: 'Wire the route',
        sessionId: 'a1b2c3d4-0000-4000-8000-000000000001',
        worktree: '/wt/async-pdf/web',
        branch: 'web/1.9-page',
      }),
      makeNode({
        key: '1.10.1',
        state: 'in-progress',
        title: 'Draft the README',
        execution: 'edited README.md',
        sessionId: 'a1b2c3d4-0000-4000-8000-000000000001',
        worktree: '/wt/async-pdf/web',
        branch: 'web/1.9-page',
      }),
      makeNode({
        key: '1.10.2',
        state: 'in-progress',
        title: 'Polish the copy',
        execution: 'edited README.md',
        sessionId: 'a1b2c3d4-0000-4000-8000-000000000001',
        worktree: '/wt/async-pdf/web',
        branch: 'web/1.9-page',
      }),
      makeNode({
        key: '1.11.1',
        state: 'pending',
        title: 'Add screenshots',
        sessionId: 'a1b2c3d4-0000-4000-8000-000000000001',
        worktree: '/wt/async-pdf/web',
        branch: 'web/1.9-page',
      }),
      makeNode({
        key: '1.11.2',
        state: 'pending',
        title: 'Link the docs',
        sessionId: 'a1b2c3d4-0000-4000-8000-000000000001',
        worktree: '/wt/async-pdf/web',
        branch: 'web/1.9-page',
      }),
      makeNode({
        key: '1.11.3',
        state: 'pending',
        title: 'Cut the release notes',
        sessionId: 'a1b2c3d4-0000-4000-8000-000000000001',
        worktree: '/wt/async-pdf/web',
        branch: 'web/1.9-page',
      }),
      makeNode({
        key: '1.3.1',
        state: 'completed',
        title: 'Add the status line',
        sessionId: 'e5f6a7b8-0000-4000-8000-000000000002',
        worktree: '/wt/async-pdf/reader',
        branch: 'reader/1.3-status',
      }),
      makeNode({
        key: '1.3.2',
        state: 'pending',
        title: 'Wire the badge',
        sessionId: 'e5f6a7b8-0000-4000-8000-000000000002',
        worktree: '/wt/async-pdf/reader',
        branch: 'reader/1.3-status',
      }),
      makeNode({
        key: '1.3.3',
        state: 'pending',
        title: 'Cover the quiet state',
        sessionId: 'e5f6a7b8-0000-4000-8000-000000000002',
        worktree: '/wt/async-pdf/reader',
        branch: 'reader/1.3-status',
      }),
      makeNode({
        key: '1.3.4',
        state: 'pending',
        title: 'Document the reader',
        sessionId: 'e5f6a7b8-0000-4000-8000-000000000002',
        worktree: '/wt/async-pdf/reader',
        branch: 'reader/1.3-status',
      }),
      makeNode({
        key: '1.4.1',
        state: 'failed',
        pulse: false,
        title: 'Install the hook',
        execution: 'tool failed',
        sessionId: '9c8d7e6f-0000-4000-8000-000000000003',
        worktree: '/wt/async-pdf/hooks',
        branch: 'hooks/1.4-install',
      }),
      makeNode({
        key: '1.4.2',
        state: 'pending',
        title: 'Log session start',
        sessionId: '9c8d7e6f-0000-4000-8000-000000000003',
        worktree: '/wt/async-pdf/hooks',
        branch: 'hooks/1.4-install',
      }),
      makeNode({
        key: '1.4.3',
        state: 'pending',
        title: 'Log file edits',
        sessionId: '9c8d7e6f-0000-4000-8000-000000000003',
        worktree: '/wt/async-pdf/hooks',
        branch: 'hooks/1.4-install',
      }),
      makeNode({
        key: '1.4.4',
        state: 'pending',
        title: 'Log tool failures',
        sessionId: '9c8d7e6f-0000-4000-8000-000000000003',
        worktree: '/wt/async-pdf/hooks',
        branch: 'hooks/1.4-install',
      }),
      makeNode({
        key: '1.4.5',
        state: 'pending',
        title: 'Cover the hook tests',
        sessionId: '9c8d7e6f-0000-4000-8000-000000000003',
        worktree: '/wt/async-pdf/hooks',
        branch: 'hooks/1.4-install',
      }),
    ],
    [
      { from: '1.9.1', to: '1.9.2', active: false },
      { from: '1.9.2', to: '1.10.1', active: true },
      { from: '1.10.1', to: '1.10.2', active: true },
      { from: '1.10.2', to: '1.11.1', active: false },
      { from: '1.11.1', to: '1.11.2', active: false },
      { from: '1.11.2', to: '1.11.3', active: false },
      { from: '1.3.1', to: '1.3.2', active: false },
      { from: '1.3.2', to: '1.3.3', active: false },
      { from: '1.3.3', to: '1.3.4', active: false },
      { from: '1.4.1', to: '1.4.2', active: false },
      { from: '1.4.2', to: '1.4.3', active: false },
      { from: '1.4.3', to: '1.4.4', active: false },
      { from: '1.4.4', to: '1.4.5', active: false },
    ],
  ),
  inference: makeGraph(
    [
      makeNode({
        key: 'unit:/wt/web',
        state: 'in-progress',
        mode: 'inference',
        title: 'web',
        sessionId: 'session-2',
      }),
    ],
    [],
    { mode: 'inference', projectId: 'side', projectName: 'Side project' },
  ),
  agents: makeGraph(
    [
      makeNode({
        key: '1.9.1',
        state: 'completed',
        sessionId: 'a1b2c3d4-0000-4000-8000-000000000001',
        worktree: '/wt/async-pdf/web',
        branch: 'web/1.9-page',
      }),
      makeNode({
        key: '1.3.1',
        state: 'completed',
        sessionId: 'e5f6a7b8-0000-4000-8000-000000000002',
        worktree: '/wt/async-pdf/reader',
        branch: 'reader/1.3-status',
      }),
      makeNode({
        key: '1.9.2',
        state: 'in-progress',
        sessionId: 'a1b2c3d4-0000-4000-8000-000000000001',
        worktree: '/wt/async-pdf/web',
        branch: 'web/1.9-page',
      }),
      makeNode({
        key: '1.3.3',
        state: 'in-progress',
        sessionId: 'e5f6a7b8-0000-4000-8000-000000000002',
        worktree: '/wt/async-pdf/reader',
        branch: 'reader/1.3-status',
      }),
      makeNode({
        key: '1.4.2',
        state: 'recoverable',
        sessionId: '9c8d7e6f-0000-4000-8000-000000000003',
      }),
      makeNode({ key: '1.10.2', state: 'pending' }),
    ],
    [
      { from: '1.9.1', to: '1.9.2', active: true },
      { from: '1.3.1', to: '1.3.3', active: true },
      { from: '1.9.2', to: '1.10.2', active: false },
    ],
  ),
}
