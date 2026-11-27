/** True when worktree is the project root or a path under it. Empty root matches all. */
export function worktreeBelongsTo(worktree: string, root: string) {
  if (!root) return true
  const tree = worktree.replace(/\/+$/, '')
  const base = root.replace(/\/+$/, '')
  return tree === base || tree.startsWith(`${base}/`)
}

/** Worktrees whose ticket files to load for an inference project. */
export function inferenceRoots(projectRoot: string, eventWorktrees: string[]) {
  const unique = [...new Set(eventWorktrees.filter(Boolean))]
  if (!projectRoot) return unique
  const matched = unique.filter((tree) => worktreeBelongsTo(tree, projectRoot))
  return [...new Set([projectRoot, ...matched])]
}

/** Drop hook events from other projects so they do not seed loose nodes. */
export function filterEventsForProject<T extends { worktree: string | null }>(
  events: T[],
  projectRoot: string,
) {
  if (!projectRoot) return events
  return events.filter(
    (event) => !event.worktree || worktreeBelongsTo(event.worktree, projectRoot),
  )
}
