import { useEffect, useState } from 'react'

export type Route = 'graph' | 'components'
export type QueryView = 'graph' | 'list'

export type AppQuery = {
  project: string | null
  view: QueryView
}

export function routeOf(hash: string): Route {
  return hash === '#/components' ? 'components' : 'graph'
}

export function queryOf(search: string): AppQuery {
  const params = new URLSearchParams(
    search.startsWith('?') ? search.slice(1) : search,
  )
  const view = params.get('view')
  return {
    project: params.get('project'),
    view: view === 'list' ? 'list' : 'graph',
  }
}

/** Merge project/view into an existing search string. Drops empty values. */
export function searchFrom(
  currentSearch: string,
  patch: Partial<AppQuery>,
): string {
  const params = new URLSearchParams(
    currentSearch.startsWith('?') ? currentSearch.slice(1) : currentSearch,
  )
  if (patch.project !== undefined) {
    if (patch.project) params.set('project', patch.project)
    else params.delete('project')
  }
  if (patch.view !== undefined) {
    if (patch.view === 'list') params.set('view', 'list')
    else params.delete('view')
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}

export function replaceSearch(patch: Partial<AppQuery>) {
  const next = searchFrom(window.location.search, patch)
  const url = `${window.location.pathname}${next}${window.location.hash}`
  window.history.replaceState(null, '', url)
}

export function useRoute() {
  const [route, setRoute] = useState(() => routeOf(window.location.hash))
  useEffect(() => {
    const onHash = () => setRoute(routeOf(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return route
}

export function useAppQuery() {
  const [query, setQuery] = useState(() => queryOf(window.location.search))
  useEffect(() => {
    const onPop = () => setQuery(queryOf(window.location.search))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  const update = (patch: Partial<AppQuery>) => {
    replaceSearch(patch)
    setQuery(queryOf(window.location.search))
  }
  return [query, update] as const
}
