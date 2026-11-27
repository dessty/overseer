import type { Graph } from '@reader/types'

export function Overview({ graph }: { graph: Graph }) {
  const model = graph.models.length > 0 ? graph.models.join(', ') : 'not recorded'
  return (
    <header aria-label="Project status">
      <p>{graph.projectName}</p>
      <p>{graph.status}</p>
      <p>
        {graph.completionCount} of {graph.completionTotal}
      </p>
      <p>pending {graph.counts.pending}</p>
      <p>recoverable {graph.counts.recoverable}</p>
      <p>failed {graph.counts.failed}</p>
      <p>model {model}</p>
      <p>tokens {graph.tokens}</p>
      {graph.hooks === 'off' && <p>hooks off</p>}
    </header>
  )
}
