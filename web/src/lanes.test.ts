import { describe, expect, it } from 'vitest'
import { lanesOf } from './lanes'
import { scenarios } from './mocks/scenarios'

const { nodes, edges } = scenarios.agents

describe('lanes', () => {
  it('makes one lane per agent session, in first-seen order, and puts nodes with no agent last', () => {
    const lanes = lanesOf(nodes, edges)
    expect(lanes.map((lane) => lane.label)).toEqual([
      'Agent a1b2c3d4',
      'Agent e5f6a7b8',
      'Agent 9c8d7e6f',
      'Not tied to an agent',
    ])
    expect(lanes.map((lane) => lane.nodes.map((node) => node.key))).toEqual([
      ['1.9.1', '1.9.2'],
      ['1.3.1', '1.3.3'],
      ['1.4.2'],
      ['1.10.2'],
    ])
  })

  it('keeps the full session id and the worktree and branch for the lane header', () => {
    const [web, , hooks] = lanesOf(nodes, edges)
    expect(web.title).toBe('a1b2c3d4-0000-4000-8000-000000000001')
    expect(web.detail).toBe('web · web/1.9-page')
    expect(hooks.detail).toBe('')
  })

  it('keeps only the edges inside a lane', () => {
    const lanes = lanesOf(nodes, edges)
    expect(lanes[0].edges.map((edge) => `${edge.from}-${edge.to}`)).toEqual(['1.9.1-1.9.2'])
    expect(lanes.flatMap((lane) => lane.edges).some((edge) => edge.to === '1.10.2')).toBe(false)
  })

  it('makes no lanes when there are no nodes', () => {
    expect(lanesOf([], [])).toEqual([])
  })
})
