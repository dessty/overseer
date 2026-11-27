import { describe, expect, it } from 'vitest'
import { seedTicketFiles, seedTickets } from '../src/seed.js'

const NAMED = `
### One
- WBS: 1.9.1
- After: none
- Files: web/src/App.tsx
### Two
- WBS: 1.10.2
- After: 1.9.1
- Files: README.md
`

describe('seed tickets', () => {
  it('yields two pending nodes and an edge from After', () => {
    const seed = seedTickets(NAMED)
    expect(seed.nodes.map((node) => node.key)).toEqual(['1.9.1', '1.10.2'])
    expect(seed.nodes.every((node) => node.state === 'pending')).toBe(true)
    expect(seed.edges).toEqual([{ from: '1.9.1', to: '1.10.2' }])
  })

  it('uses batch order when After is empty', () => {
    const seed = seedTickets(`
### One
- WBS: 1.9.1
- After:
### Two
- WBS: 1.10.2
- After:
`)
    expect(seed.edges).toEqual([{ from: '1.9.1', to: '1.10.2' }])
  })

  it('ignores a heading with no WBS line', () => {
    const seed = seedTickets(`
### Plan: Overseer
- Goals: see agents
### One
- WBS: 1.9.1
- After: none
`)
    expect(seed.nodes).toHaveLength(1)
    expect(seed.nodes[0].key).toBe('1.9.1')
  })

  it('reads both ticket files and marks a checked box completed', () => {
    const seed = seedTicketFiles([
      '- [x] 1.9.1 Add the page\n### One\n- WBS: 1.9.1\n- After: none\n- Files: a.ts, b.ts',
      '### Two\n- WBS: 1.10.2\n- After: 1.9.1\n',
    ])
    expect(seed.nodes.map((node) => [node.key, node.state])).toEqual([
      ['1.9.1', 'completed'],
      ['1.10.2', 'pending'],
    ])
    expect(seed.nodes[0].files).toEqual(['a.ts', 'b.ts'])
  })
})
