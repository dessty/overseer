export const READER = 'http://127.0.0.1:8787'

export function pollEvery(run: () => void, ms = 5000) {
  const id = setInterval(run, ms)
  return () => clearInterval(id)
}
