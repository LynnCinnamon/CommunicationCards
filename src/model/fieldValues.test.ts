import { describe, expect, it } from 'vitest'
import { fillDisplayValues, initialValues, selectedChoice } from './fieldValues.ts'
import { exampleDoc } from './fixtures.ts'
import type { Card, Field } from './schema.ts'

const { lists } = exampleDoc

const cardWith = (fields: Field[]): Card => ({
  id: 'c',
  template: { text: fields.map((f) => `{${f.id}}`).join(' '), fields },
  replies: [],
})

describe('initialValues', () => {
  it('starts number fields at their initial number and leaves the others out', () => {
    const card = cardWith([
      { id: 'n', type: 'number', min: 1, default: 3 },
      { id: 'm', type: 'number', min: 2 },
      { id: 'stop', type: 'choice', listId: 'haltestellen' },
      { id: 'name', type: 'text' },
      { id: 'when', type: 'datetime', mode: 'both' },
    ])
    expect(initialValues(card)).toEqual({ n: 3, m: 2 })
  })

  it('gives no values for a card without fields', () => {
    expect(initialValues(cardWith([]))).toEqual({})
  })
})

describe('selectedChoice', () => {
  it('passes list value IDs through and drops numbers', () => {
    expect(selectedChoice('rathaus')).toBe('rathaus')
    expect(selectedChoice(3)).toBeUndefined()
    expect(selectedChoice(undefined)).toBeUndefined()
  })
})

describe('fillDisplayValues', () => {
  const fields: Field[] = [
    { id: 'n', type: 'number' },
    { id: 'stop', type: 'choice', listId: 'haltestellen' },
    { id: 'name', type: 'text' },
    { id: 'at', type: 'datetime', mode: 'time' },
  ]

  it('shows each filled field as its text', () => {
    expect(
      fillDisplayValues(fields, { n: 0, stop: 'rathaus', name: '  Lynn ', at: '09:30' }, lists),
    ).toEqual({ n: '0', stop: 'Rathaus', name: 'Lynn', at: '9:30' })
  })

  it('leaves out unfilled fields, so they stay chips', () => {
    expect(fillDisplayValues(fields, {}, lists)).toEqual({})
  })

  it('leaves out values that show nothing', () => {
    expect(
      fillDisplayValues(fields, { stop: 'gibt-es-nicht', name: '   ', at: 'kaputt' }, lists),
    ).toEqual({})
  })

  it('ignores values of fields that are not in the list', () => {
    expect(fillDisplayValues([], { n: 3 }, lists)).toEqual({})
  })
})
