import { describe, expect, it } from 'vitest'
import { exampleDoc } from './fixtures.ts'
import { fillTemplate, parseTemplate, serializeTemplate, TemplateSyntaxError } from './template.ts'

describe('parseTemplate', () => {
  it('splits text and placeholders', () => {
    expect(parseTemplate('Noch {n} Haltestellen?')).toEqual([
      { kind: 'text', value: 'Noch ' },
      { kind: 'field', fieldId: 'n' },
      { kind: 'text', value: ' Haltestellen?' },
    ])
  })

  it('handles adjacent placeholders and text-only templates', () => {
    expect(parseTemplate('{a}{b}')).toEqual([
      { kind: 'field', fieldId: 'a' },
      { kind: 'field', fieldId: 'b' },
    ])
    expect(parseTemplate('Ja')).toEqual([{ kind: 'text', value: 'Ja' }])
  })

  it('treats doubled braces as literals', () => {
    expect(parseTemplate('{{x}} = {x}')).toEqual([
      { kind: 'text', value: '{x} = ' },
      { kind: 'field', fieldId: 'x' },
    ])
  })

  it.each(['Noch {n Haltestellen', 'a } b', '{}', '{a b}'])('rejects %j', (text) => {
    expect(() => parseTemplate(text)).toThrow(TemplateSyntaxError)
  })
})

describe('serializeTemplate', () => {
  it('writes text and placeholders', () => {
    expect(
      serializeTemplate([
        { kind: 'text', value: 'Noch ' },
        { kind: 'field', fieldId: 'n' },
        { kind: 'text', value: ' Haltestellen?' },
      ]),
    ).toBe('Noch {n} Haltestellen?')
  })

  it('doubles braces in literal text', () => {
    expect(serializeTemplate([{ kind: 'text', value: 'Preis {5€}' }])).toBe('Preis {{5€}}')
  })

  it('handles fields at the edges and side by side', () => {
    expect(
      serializeTemplate([
        { kind: 'field', fieldId: 'a' },
        { kind: 'field', fieldId: 'b' },
        { kind: 'text', value: ' und ' },
        { kind: 'field', fieldId: 'c' },
      ]),
    ).toBe('{a}{b} und {c}')
  })

  it('gives empty text for no segments or only empty text', () => {
    expect(serializeTemplate([])).toBe('')
    expect(serializeTemplate([{ kind: 'text', value: '' }])).toBe('')
  })

  // Saving an unchanged card must not alter its text, however often it happens
  const fixtureTexts = exampleDoc.cards.flatMap((card) => [
    card.template.text,
    ...card.replies.map((reply) => reply.template.text),
  ])
  it.each([...fixtureTexts, '{{x}} = {x}', '}}{{', 'a {{{n}}} b'])(
    'round-trips %j through parseTemplate',
    (text) => {
      expect(serializeTemplate(parseTemplate(text))).toBe(text)
    },
  )
})

describe('fillTemplate', () => {
  it('fills in values', () => {
    expect(fillTemplate('Noch {n} Haltestellen?', { n: '3' })).toBe('Noch 3 Haltestellen?')
  })

  it('leaves unfilled placeholders visible', () => {
    expect(fillTemplate('Steigen wir am {stop} aus?', {})).toBe('Steigen wir am {stop} aus?')
  })
})
