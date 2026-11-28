import { describe, expect, it } from 'vitest'
import { queryOf, routeOf, searchFrom } from './route'

describe('route', () => {
  it('reads the components hash', () => {
    expect(routeOf('#/components')).toBe('components')
    expect(routeOf('')).toBe('graph')
  })

  it('reads project and view from the query string', () => {
    expect(queryOf('?project=firedrill&view=list')).toEqual({
      project: 'firedrill',
      view: 'list',
    })
    expect(queryOf('?preview=mixed')).toEqual({
      project: null,
      view: 'graph',
    })
  })

  it('builds a search string that keeps other params', () => {
    expect(
      searchFrom('?preview=mixed&project=stub', {
        project: 'firedrill',
        view: 'list',
      }),
    ).toBe('?preview=mixed&project=firedrill&view=list')
  })
})
