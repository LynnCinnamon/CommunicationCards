import { describe, expect, it } from 'vitest'
import { parseHash, routeHref, type Route } from './router.ts'

describe('routeHref', () => {
  it('builds the list URL', () => {
    expect(routeHref({ name: 'list' })).toBe('#/')
  })

  it('appends /show only for the display overlay', () => {
    expect(routeHref({ name: 'card', cardId: 'abc', show: false })).toBe('#/card/abc')
    expect(routeHref({ name: 'card', cardId: 'abc', show: true })).toBe('#/card/abc/show')
  })

  it('leaves out the set ID for a new set', () => {
    expect(routeHref({ name: 'set-editor', setId: 'abc' })).toBe('#/editor/set/abc')
    expect(routeHref({ name: 'set-editor', setId: null })).toBe('#/editor/set')
  })

  it('puts the set into the URL of a new card', () => {
    expect(routeHref({ name: 'card-editor', cardId: 'abc' })).toBe('#/editor/card/abc')
    expect(routeHref({ name: 'new-card', setId: 'oepnv' })).toBe('#/editor/card/new/oepnv')
  })
})

describe('parseHash', () => {
  it('reads card routes with and without /show', () => {
    expect(parseHash('#/card/abc')).toEqual({ name: 'card', cardId: 'abc', show: false })
    expect(parseHash('#/card/abc/show')).toEqual({ name: 'card', cardId: 'abc', show: true })
  })

  it('accepts every character allowed in IDs', () => {
    expect(parseHash('#/card/Ab_9-z')).toEqual({ name: 'card', cardId: 'Ab_9-z', show: false })
  })

  it('falls back to the list for empty and unknown hashes', () => {
    expect(parseHash('')).toEqual({ name: 'list' })
    expect(parseHash('#/')).toEqual({ name: 'list' })
    expect(parseHash('#/unknown')).toEqual({ name: 'list' })
  })

  it('falls back to the list for malformed card hashes', () => {
    expect(parseHash('#/card/')).toEqual({ name: 'list' })
    expect(parseHash('#/card/a b')).toEqual({ name: 'list' })
    expect(parseHash('#/card/abc/shows')).toEqual({ name: 'list' })
    expect(parseHash('#/card/abc/show/extra')).toEqual({ name: 'list' })
  })

  it('reads set editor routes with and without a set ID', () => {
    expect(parseHash('#/editor/set/abc')).toEqual({ name: 'set-editor', setId: 'abc' })
    expect(parseHash('#/editor/set')).toEqual({ name: 'set-editor', setId: null })
  })

  it('treats "new" as an ordinary set ID', () => {
    expect(parseHash('#/editor/set/new')).toEqual({ name: 'set-editor', setId: 'new' })
  })

  it('falls back to the list for malformed and unknown editor hashes', () => {
    expect(parseHash('#/editor')).toEqual({ name: 'list' })
    expect(parseHash('#/editor/')).toEqual({ name: 'list' })
    expect(parseHash('#/editor/set/')).toEqual({ name: 'list' })
    expect(parseHash('#/editor/set/a b')).toEqual({ name: 'list' })
    expect(parseHash('#/editor/set/abc/extra')).toEqual({ name: 'list' })
    expect(parseHash('#/editor/unknown')).toEqual({ name: 'list' })
    expect(parseHash('#/editor/unknown/abc')).toEqual({ name: 'list' })
  })
})

describe('parseHash for the card editor', () => {
  it('reads the routes for editing and for a new card', () => {
    expect(parseHash('#/editor/card/abc')).toEqual({ name: 'card-editor', cardId: 'abc' })
    expect(parseHash('#/editor/card/new/oepnv')).toEqual({ name: 'new-card', setId: 'oepnv' })
  })

  // "new" only means a new card when a set ID follows; on its own it is a card ID
  it('treats "new" without a set as an ordinary card ID', () => {
    expect(parseHash('#/editor/card/new')).toEqual({ name: 'card-editor', cardId: 'new' })
  })

  it('falls back to the list for malformed card editor hashes', () => {
    expect(parseHash('#/editor/card')).toEqual({ name: 'list' })
    expect(parseHash('#/editor/card/')).toEqual({ name: 'list' })
    expect(parseHash('#/editor/card/new/')).toEqual({ name: 'list' })
    expect(parseHash('#/editor/card/a b')).toEqual({ name: 'list' })
    expect(parseHash('#/editor/card/abc/extra')).toEqual({ name: 'list' })
    expect(parseHash('#/editor/card/new/oepnv/extra')).toEqual({ name: 'list' })
  })
})

describe('routeHref and parseHash', () => {
  it('turn every route into a URL and back without changes', () => {
    const routes: Route[] = [
      { name: 'list' },
      { name: 'card', cardId: 'abc', show: false },
      { name: 'card', cardId: 'abc', show: true },
      { name: 'settings' },
      { name: 'set-editor', setId: 'abc' },
      { name: 'set-editor', setId: null },
      { name: 'card-editor', cardId: 'abc' },
      { name: 'card-editor', cardId: 'new' },
      { name: 'new-card', setId: 'oepnv' },
    ]
    for (const route of routes) {
      expect(parseHash(routeHref(route))).toEqual(route)
    }
  })
})
