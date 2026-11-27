import type { GraphNode } from './types.js'

export type GitSnapshot = {
  worktrees: { path: string; branch: string }[]
  commits: { subject: string; files: string[]; worktree?: string }[]
  unmerged: string[]
  diverged: string[]
}

export const emptyGit = (): GitSnapshot => ({
  worktrees: [],
  commits: [],
  unmerged: [],
  diverged: [],
})

export function parsePorcelain(text: string): { path: string; branch: string }[] {
  const rows: { path: string; branch: string }[] = []
  let path = ''
  let branch = ''
  const push = () => {
    if (path) rows.push({ path, branch })
  }
  for (const line of text.split('\n')) {
    if (line.startsWith('worktree ')) {
      push()
      path = line.slice('worktree '.length).trim()
      branch = ''
    } else if (line.startsWith('branch ')) {
      branch = line.slice('branch '.length).trim().replace(/^refs\/heads\//, '')
    }
  }
  push()
  return rows
}

export function parseLog(text: string): { subject: string; files: string[] }[] {
  const commits: { subject: string; files: string[] }[] = []
  for (const chunk of text.split('\n\n')) {
    const [subject, ...files] = chunk.split('\n')
    const clean = subject?.replace(/\u001e/g, '').trim()
    if (!clean) continue
    commits.push({
      subject: clean,
      files: files.map((file) => file.trim()).filter(Boolean),
    })
  }
  return commits
}

export function collectGit(root: string, run: (args: string[]) => string): GitSnapshot {
  const porcelain = run(['git', '-C', root, 'worktree', 'list', '--porcelain'])
  const log = run([
    'git',
    '-C',
    root,
    'log',
    '--all',
    '--name-only',
    '--pretty=format:%s%x1e',
  ])
  const worktrees = parsePorcelain(porcelain)
  const commits = parseLog(log).map((commit) => ({
    ...commit,
    worktree: worktrees[0]?.path,
  }))
  const unmerged: string[] = []
  const diverged: string[] = []
  for (const tree of worktrees) {
    if (!tree.branch) continue
    const ahead = run([
      'git',
      '-C',
      root,
      'rev-list',
      '--count',
      `main..${tree.branch}`,
    ])
    if (Number(ahead) > 0) {
      for (const commit of commits) {
        const key = commit.subject.match(/\b\d+\.\d+\.\d+\b/)?.[0]
        if (!key) continue
        if (!unmerged.includes(key)) unmerged.push(key)
        if (!diverged.includes(key)) diverged.push(key)
      }
    }
  }
  return { worktrees, commits, unmerged, diverged }
}

export function applyGit(nodes: GraphNode[], git: GitSnapshot): GraphNode[] {
  return nodes.map((node) => {
    const commits = git.commits.filter((commit) => commit.subject.includes(node.key))
    const files = [
      ...new Set([...node.files, ...commits.flatMap((commit) => commit.files)]),
    ]
    const linked = commits.find((commit) => commit.worktree)
    const worktree =
      git.worktrees.find((item) => item.path === linked?.worktree) ??
      (commits.length > 0 ? git.worktrees[0] : undefined) ??
      null
    const committed =
      node.files.length > 0 &&
      node.files.every((file) => commits.some((commit) => commit.files.includes(file)))
    const state = node.state === 'completed' || committed ? 'completed' : node.state
    return {
      ...node,
      state,
      files,
      worktree: worktree?.path ?? node.worktree,
      branch: worktree?.branch ?? node.branch,
      unmerged: git.unmerged.includes(node.key),
      diverged: git.diverged.includes(node.key),
      decisions: commits.map((commit) => commit.subject),
    }
  })
}
