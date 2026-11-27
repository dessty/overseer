import { describe, expect, it } from 'vitest'
import { applyGit, collectGit, type GitSnapshot } from '../src/git.js'
import { buildGraph } from '../src/build.js'
import type { GraphNode } from '../src/types.js'

const PATH = '/Users/dessty/.cursor/worktrees/async-pdf-processing/web'
const BRANCH = 'web/2.6.2-keyboard-axe'

function node(): GraphNode {
  return buildGraph({
    project: { id: 'p', name: 'P', root: '/tmp/p', mode: 'sdlc' },
    ticketMarkdown: `### One\n- WBS: 1.9.1\n- After: none\n- Files: web/src/App.tsx\n`,
  }).nodes[0]
}

describe('git flags', () => {
  it('shows the worktree, branch, and unmerged flag', () => {
    const git: GitSnapshot = {
      worktrees: [{ path: PATH, branch: BRANCH }],
      commits: [
        {
          subject: 'feat: 1.9.1 page',
          files: ['web/src/App.tsx'],
          worktree: PATH,
        },
      ],
      unmerged: ['1.9.1'],
      diverged: ['1.9.1'],
    }
    const next = applyGit([node()], git)[0]
    expect(next.worktree).toBe(PATH)
    expect(next.branch).toBe(BRANCH)
    expect(next.unmerged).toBe(true)
    expect(next.diverged).toBe(true)
    expect(next.state).toBe('completed')
    expect(next.decisions).toEqual(['feat: 1.9.1 page'])
  })

  it('asks git for porcelain and log, and never creates a worktree', () => {
    const calls: string[][] = []
    const snapshot = collectGit('/tmp/p', (args) => {
      calls.push(args)
      expect(args).not.toContain('add')
      if (args.includes('--porcelain')) {
        return `worktree ${PATH}\nbranch refs/heads/${BRANCH}\n`
      }
      if (args.includes('--count')) return '2'
      return 'feat: 1.9.1 page\u001e\nweb/src/App.tsx\n'
    })
    expect(calls.some((args) => args.includes('--porcelain'))).toBe(true)
    expect(calls.some((args) => args.includes('log'))).toBe(true)
    expect(calls.some((args) => args.includes('add'))).toBe(false)
    expect(snapshot.worktrees[0]).toEqual({ path: PATH, branch: BRANCH })
    expect(snapshot.unmerged).toContain('1.9.1')
    expect(snapshot.diverged).toContain('1.9.1')
  })
})
