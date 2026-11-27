import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'
import { pollEvery } from './poll'
import { scenarios } from './mocks/scenarios'

const project = {
  id: 'async-pdf-processing',
  name: 'Async PDF',
  root: '/tmp/pdf',
  mode: 'sdlc' as const,
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('reload', () => {
  it('runs again after 5 seconds', () => {
    vi.useFakeTimers()
    const run = vi.fn()
    const stop = pollEvery(run, 5000)
    vi.advanceTimersByTime(4999)
    expect(run).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(run).toHaveBeenCalledTimes(1)
    stop()
  })

  it('requests GET /graph again 5 seconds later and starts the pulse', async () => {
    vi.useFakeTimers()
    let graphCalls = 0
    const urls: string[] = []
    vi.stubGlobal(
      'fetch',
      (url: string, init?: RequestInit) => {
        expect(init?.method ?? 'GET').toBe('GET')
        urls.push(String(url))
        if (String(url).includes('/projects')) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ projects: [project], current: project.id }),
          })
        }
        if (String(url).includes('/health')) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ ok: true, hooks: true }),
          })
        }
        graphCalls += 1
        const graph = graphCalls === 1 ? scenarios.pending : scenarios.working
        return Promise.resolve({ ok: true, json: async () => graph })
      },
    )
    render(<App reader="http://127.0.0.1:8787" />)
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(graphCalls).toBe(1)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000)
    })
    expect(graphCalls).toBe(2)
    expect(urls.some((url) => url.includes('/graph?project=async-pdf-processing'))).toBe(true)
    expect(screen.getByRole('button', { name: '1.9.1' })).toHaveAttribute('data-pulse', 'true')
    expect(screen.queryByRole('button', { name: /pause|retry|edit/i })).toBeNull()
  })
})
