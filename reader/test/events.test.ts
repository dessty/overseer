import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { applyEvents, parseEvents } from '../src/events.js'
import { buildGraph } from '../src/build.js'
import type { GraphNode } from '../src/types.js'

const script = join(fileURLToPath(new URL('.', import.meta.url)), '../../hooks/overseer-event.sh')

function node(): GraphNode {
  return buildGraph({
    project: { id: 'p', name: 'P', root: '/tmp/p', mode: 'sdlc' },
    ticketMarkdown: '### One\n- WBS: 1.9.1\n- After: none\n',
  }).nodes[0]
}

function runHook(payload: unknown, file: string) {
  return spawnSync('sh', [script], {
    input: JSON.stringify(payload),
    env: { ...process.env, OVERSEER_EVENTS: file },
    encoding: 'utf8',
  })
}

describe('hook events', () => {
  it('appends a start line and exits 0', () => {
    const dir = mkdtempSync(join(tmpdir(), 'overseer-events-'))
    const file = join(dir, 'events.jsonl')
    const result = runHook(
      {
        hook_event_name: 'sessionStart',
        ticketId: '1.9.1',
        sessionId: 'session-1',
        cwd: '/wt/web',
        branch: 'web/2.6.2-keyboard-axe',
      },
      file,
    )
    expect(result.status).toBe(0)
    const line = JSON.parse(readFileSync(file, 'utf8').trim())
    expect(line.kind).toBe('start')
    expect(line.ticketId).toBe('1.9.1')
    expect(line.source).toBe('hook')
    expect(Object.keys(line).sort()).toEqual(
      [
        'at',
        'branch',
        'detail',
        'error',
        'files',
        'kind',
        'sessionId',
        'source',
        'ticketId',
        'worktree',
      ].sort(),
    )
  })

  it('marks the node in progress and does not complete it on stop', () => {
    const started = applyEvents([node()], [
      {
        at: 't',
        source: 'hook',
        kind: 'start',
        ticketId: '1.9.1',
        sessionId: 'session-1',
        worktree: '/wt/web',
        branch: 'feat',
        detail: 'started',
        files: [],
        error: null,
      },
    ])
    expect(started.nodes[0].state).toBe('in-progress')
    expect(started.nodes[0].pulse).toBe(true)
    const stopped = applyEvents(started.nodes, [
      {
        at: 't2',
        source: 'hook',
        kind: 'complete',
        ticketId: '1.9.1',
        sessionId: 'session-1',
        worktree: null,
        branch: null,
        detail: 'stop',
        files: [],
        error: null,
      },
    ])
    expect(stopped.nodes[0].state).not.toBe('completed')
    expect(stopped.nodes[0].pulse).toBe(false)
  })

  it('drops the failed state when a later start retries the node', () => {
    const failed = applyEvents([node()], [
      {
        at: 't',
        source: 'hook',
        kind: 'error',
        ticketId: '1.9.1',
        sessionId: 'session-1',
        worktree: null,
        branch: null,
        detail: 'tool failed',
        files: [],
        error: 'tool failed',
      },
    ])
    expect(failed.nodes[0].state).toBe('failed')
    const retried = applyEvents(failed.nodes, [
      {
        at: 't2',
        source: 'hook',
        kind: 'start',
        ticketId: '1.9.1',
        sessionId: 'session-2',
        worktree: null,
        branch: null,
        detail: 'retry',
        files: [],
        error: null,
      },
    ])
    expect(retried.nodes[0].state).toBe('in-progress')
    expect(retried.nodes[0].state).not.toBe('failed')
  })

  it('lets hook lines win over transcript growth', () => {
    const graph = buildGraph({
      project: { id: 'p', name: 'P', root: '/tmp/p', mode: 'sdlc' },
      ticketMarkdown: '### One\n- WBS: 1.9.1\n- After: none\n',
      transcripts: [
        {
          path: '/t.jsonl',
          sessionId: 'session-1',
          size: 10,
          previousSize: 1,
          mtimeMs: 1,
          worktreeNames: ['web'],
          ended: 'crash',
        },
      ],
      events: [
        {
          at: 't',
          source: 'hook',
          kind: 'start',
          ticketId: '1.9.1',
          sessionId: 'session-1',
          worktree: '/wt/web',
          branch: null,
          detail: 'started',
          files: [],
          error: null,
        },
      ],
      hooksInstalled: false,
    })
    expect(graph.nodes[0].state).toBe('in-progress')
    expect(graph.hooks).toBe('off')
  })

  it('records the workspace when Cursor sends no ticket id', () => {
    const dir = mkdtempSync(join(tmpdir(), 'overseer-events-'))
    const file = join(dir, 'events.jsonl')
    const result = runHook(
      {
        hook_event_name: 'sessionStart',
        conversation_id: 'conv-1',
        workspace_roots: ['/Users/dessty/test'],
      },
      file,
    )
    expect(result.status).toBe(0)
    const line = JSON.parse(readFileSync(file, 'utf8').trim())
    expect(line.ticketId).toBeNull()
    expect(line.sessionId).toBe('conv-1')
    expect(line.worktree).toBe('/Users/dessty/test')
    expect(line.kind).toBe('start')
  })

  it('does not store the assistant text', () => {
    const dir = mkdtempSync(join(tmpdir(), 'overseer-events-'))
    const file = join(dir, 'events.jsonl')
    const result = runHook(
      {
        hook_event_name: 'afterAgentResponse',
        conversation_id: 'conv-1',
        workspace_roots: ['/Users/dessty/test'],
        text: 'secret reply',
      },
      file,
    )
    expect(result.status).toBe(0)
    const line = JSON.parse(readFileSync(file, 'utf8').trim())
    expect(line.detail).toBe('response')
    expect(JSON.stringify(line)).not.toContain('secret')
  })

  it('exits 0 for a file event and a bad payload', () => {
    const dir = mkdtempSync(join(tmpdir(), 'overseer-events-'))
    const file = join(dir, 'events.jsonl')
    const fileEvent = runHook(
      {
        hook_event_name: 'afterFileEdit',
        ticketId: '1.9.1',
        file_path: 'web/src/App.tsx',
      },
      file,
    )
    expect(fileEvent.status).toBe(0)
    const lines = parseEvents(readFileSync(file, 'utf8'))
    expect(lines[0].kind).toBe('file')
    expect(lines[0].files).toEqual(['web/src/App.tsx'])
    const bad = runHook('not-json', file)
    expect(bad.status).toBe(0)
  })
})
