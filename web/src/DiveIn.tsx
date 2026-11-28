import type { GraphNode } from '@reader/types'
import { rowKey } from './agents'
import { elapsedLabel } from './elapsed'
import { useNow } from './useNow'
import { fieldText, publicText } from './view'

export function DiveIn({
  node,
  onClose,
  now: fixedNow,
}: {
  node: GraphNode | null
  onClose?: () => void
  now?: number
}) {
  const running = Boolean(node?.startedAt && !node.endedAt)
  const now = useNow(running, 1000, fixedNow)
  if (!node) return null
  return (
    <aside className="panel" aria-label="Node summary">
      <div className="panel-bar">
        <h2>{rowKey(node)}</h2>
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
        <p>Time: {elapsedLabel(node.startedAt, node.endedAt, now)}</p>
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
