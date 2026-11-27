import type { Mode } from '@reader/types'
import type { ReaderHealth } from './health'
import type { Route } from './route'

export function TitleBar({
  title,
  route,
  reader,
}: {
  title: string
  route: Route
  reader?: ReaderHealth
}) {
  return (
    <header className="titlebar" aria-label="Title bar">
      <span className="wordmark">Overseer</span>
      <span className="titlebar-center">{title}</span>
      <div className="titlebar-end">
        {reader && (
          <span
            className="reader-health"
            role="status"
            aria-label="Reader"
            data-state={reader}
          >
            <span className="reader-dot" aria-hidden="true" />
            Reader {reader === 'checking' ? '…' : reader}
          </span>
        )}
        <nav className="titlebar-nav" aria-label="Pages">
          <a href="#/" aria-current={route === 'graph' ? 'page' : undefined}>
            Graph
          </a>
          <a href="#/components" aria-current={route === 'components' ? 'page' : undefined}>
            Components
          </a>
        </nav>
      </div>
    </header>
  )
}

export type ActivityView = 'graph' | 'list'

export function ActivityBar({
  view = 'graph',
  onView,
  active = true,
}: {
  view?: ActivityView
  onView?: (view: ActivityView) => void
  /** @deprecated Prefer `view`. Kept for Catalog specimens. */
  active?: boolean
}) {
  const graphActive = active && view === 'graph'
  const listActive = active && view === 'list'
  return (
    <nav className="activity" aria-label="Activity bar">
      <button
        type="button"
        className={graphActive ? 'activity-button is-active' : 'activity-button'}
        aria-label="Graph view"
        aria-pressed={graphActive}
        onClick={() => onView?.('graph')}
      >
        <GraphIcon />
      </button>
      <button
        type="button"
        className={listActive ? 'activity-button is-active' : 'activity-button'}
        aria-label="List view"
        aria-pressed={listActive}
        onClick={() => onView?.('list')}
      >
        <ListIcon />
      </button>
    </nav>
  )
}

export function TabBar({ label }: { label: string }) {
  return (
    <div className="tabbar">
      <div className="tab is-active">{label}</div>
    </div>
  )
}

export function StatusBar({ mode, done, total }: { mode: Mode; done: number; total: number }) {
  return (
    <footer className="statusbar">
      <span>{mode}</span>
      <span className="statusbar-fill" />
      <span>
        {done} of {total}
      </span>
    </footer>
  )
}

function GraphIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <circle cx="5" cy="11" r="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="16" cy="6" r="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7 10.2 14 7.2M7 11.8 14 14.8" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

function ListIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <path d="M7 6h11M7 11h11M7 16h11" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="4" cy="6" r="1.2" fill="currentColor" />
      <circle cx="4" cy="11" r="1.2" fill="currentColor" />
      <circle cx="4" cy="16" r="1.2" fill="currentColor" />
    </svg>
  )
}
