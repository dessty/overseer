import { act, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TitleBar } from './Chrome'
import { App } from './App'
import { pollEvery } from './poll'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('reader health', () => {
  it('shows Reader up in the header when /health returns ok', async () => {
    vi.stubGlobal(
      'fetch',
      (url: string) => {
        if (String(url).endsWith('/health')) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ ok: true, hooks: 'on' }),
          })
        }
        if (String(url).includes('/projects')) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ projects: [], current: null }),
          })
        }
        return Promise.resolve({ ok: true, json: async () => ({}) })
      },
    )
    render(<App reader="http://127.0.0.1:8787" />)
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })
    const header = screen.getByRole('banner', { name: 'Title bar' })
    const status = within(header).getByRole('status', { name: 'Reader' })
    expect(status).toHaveAttribute('data-state', 'up')
    expect(status).toHaveTextContent('Reader up')
  })

  it('shows Reader down in the header when /health fails, and recovers on the next poll', async () => {
    vi.useFakeTimers()
    let healthOk = false
    vi.stubGlobal(
      'fetch',
      (url: string) => {
        if (String(url).endsWith('/health')) {
          if (!healthOk) return Promise.reject(new Error('offline'))
          return Promise.resolve({
            ok: true,
            json: async () => ({ ok: true, hooks: 'off' }),
          })
        }
        if (String(url).includes('/projects')) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ projects: [], current: null }),
          })
        }
        return Promise.resolve({ ok: true, json: async () => ({}) })
      },
    )
    render(<App reader="http://127.0.0.1:8787" />)
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })
    const header = () => screen.getByRole('banner', { name: 'Title bar' })
    expect(within(header()).getByRole('status', { name: 'Reader' })).toHaveAttribute(
      'data-state',
      'down',
    )
    expect(within(header()).getByRole('status', { name: 'Reader' })).toHaveTextContent(
      'Reader down',
    )
    healthOk = true
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500)
      await Promise.resolve()
    })
    expect(within(header()).getByRole('status', { name: 'Reader' })).toHaveAttribute(
      'data-state',
      'up',
    )
  })

  it('renders the header mark for up, down, and checking', () => {
    const { rerender } = render(
      <TitleBar title="Async PDF" route="graph" reader="up" />,
    )
    expect(screen.getByRole('status', { name: 'Reader' })).toHaveAttribute('data-state', 'up')
    rerender(<TitleBar title="Async PDF" route="graph" reader="down" />)
    expect(screen.getByRole('status', { name: 'Reader' })).toHaveAttribute('data-state', 'down')
    rerender(<TitleBar title="Async PDF" route="graph" reader="checking" />)
    expect(screen.getByRole('status', { name: 'Reader' })).toHaveAttribute(
      'data-state',
      'checking',
    )
  })
})

describe('health poll interval', () => {
  it('rechecks on the health interval', () => {
    vi.useFakeTimers()
    const run = vi.fn()
    const stop = pollEvery(run, 2500)
    vi.advanceTimersByTime(2499)
    expect(run).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(run).toHaveBeenCalledTimes(1)
    stop()
  })
})
