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
      <div className="panel-bar">
        <h2>{node.key}</h2>
        {onClose && (
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        )}
      </div>
      <div className="panel-body">
        <p className="panel-title">{node.title}</p>
        <p className="panel-description">
          Description: {publicText(node.description || null)}
        </p>
        {node.quiet && <p className="tag">quiet</p>}
        <p>Files: {fieldText(node.files)}</p>
        <p>Decisions: {fieldText(node.decisions)}</p>
        <p>Open questions: {fieldText(node.openQuestions)}</p>
        <p>Worktree: {publicText(node.worktree)}</p>
        <p>Branch: {publicText(node.branch)}</p>
        {node.unmerged && <p className="tag">unmerged</p>}
      </div>
    </aside>
  )
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}
