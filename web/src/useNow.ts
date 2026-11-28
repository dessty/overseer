import { useEffect, useState } from 'react'

/** Wall clock that ticks every `ms` while `active` is true. */
export function useNow(active: boolean, ms = 1000, fixed?: number) {
  const [now, setNow] = useState(() => fixed ?? Date.now())
  useEffect(() => {
    if (fixed !== undefined) {
      setNow(fixed)
      return
    }
    if (!active) return
    setNow(Date.now())
    const id = window.setInterval(() => setNow(Date.now()), ms)
    return () => window.clearInterval(id)
  }, [active, ms, fixed])
  return fixed ?? now
}
