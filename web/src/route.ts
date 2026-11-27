import { useEffect, useState } from 'react'

export type Route = 'graph' | 'components'

export function routeOf(hash: string): Route {
  return hash === '#/components' ? 'components' : 'graph'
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
