import type { GraphNode } from '@reader/types'
import { fieldText, publicText } from './view'

export function DiveIn({
  node,
  onClose,
}: {
  node: GraphNode | null
  onClose?: () => void
}) {
  if (!node) return null
  return (
    <aside className="panel" aria-label="Node summary">
      <h2>{node.key}</h2>
      <p>{node.title}</p>
      {node.quiet && <p>quiet</p>}
      <p>Files: {fieldText(node.files)}</p>
      <p>Decisions: {fieldText(node.decisions)}</p>
      <p>Open questions: {fieldText(node.openQuestions)}</p>
      <p>Worktree: {publicText(node.worktree)}</p>
      <p>Branch: {publicText(node.branch)}</p>
      {node.unmerged && <p>unmerged</p>}
      {onClose && (
        <button type="button" onClick={onClose}>
          Close
        </button>
      )}
    </aside>
  )
}
