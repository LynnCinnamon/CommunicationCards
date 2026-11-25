import { describe, expect, it } from 'vitest'
import {
  addCard,
  addSet,
  checkCard,
  checkCardSet,
  isProblemFree,
  removeCard,
  removeSet,
  replaceCard,
  replaceSet,
} from './editorHelper.ts'
import { exampleDoc } from './fixtures.ts'
import type { Card, CardSet, Doc } from './schema.ts'

const treffen: CardSet = {
  id: 'treffen',
  name: 'Verabredungen',
  cardIds: ['treffen-date', 'vorstellung'],
}

describe('replaceSet', () => {
  it('replaces the set with the same ID', () => {
    const doc = replaceSet(exampleDoc, treffen)
    expect(doc.sets.find((set) => set.id === 'treffen')).toEqual(treffen)
  })

  it('keeps the set at its position', () => {
    const doc = replaceSet(exampleDoc, treffen)
    expect(doc.sets.map((set) => set.id)).toEqual(['oepnv', 'smalltalk', 'treffen'])
  })

  it('leaves the other sets, cards and lists as they are', () => {
    const doc = replaceSet(exampleDoc, treffen)
    expect(doc.sets.filter((set) => set.id !== 'treffen')).toEqual(
      exampleDoc.sets.filter((set) => set.id !== 'treffen'),
    )
    expect(doc.cards).toEqual(exampleDoc.cards)
    expect(doc.lists).toEqual(exampleDoc.lists)
  })

  it('does not change the doc or the set it was given', () => {
    const docBefore = structuredClone(exampleDoc)
    const setBefore = structuredClone(treffen)
    replaceSet(exampleDoc, treffen)
    expect(exampleDoc).toEqual(docBefore)
    expect(treffen).toEqual(setBefore)
  })

  it('trims spaces around the name', () => {
    const doc = replaceSet(exampleDoc, { ...treffen, name: '  Verabredungen ' })
    expect(doc.sets.find((set) => set.id === 'treffen')?.name).toBe('Verabredungen')
  })

  // E.g. deleted in another tab while the editor was open; saving must not look successful
  it('throws for a set ID that is not in the doc', () => {
    expect(() => replaceSet(exampleDoc, { ...treffen, id: 'gibt-es-nicht' })).toThrow()
  })
})

describe('addSet', () => {
  const ausflug: CardSet = {
    id: 'ausflug',
    name: 'Ausflug',
    cardIds: ['aussteigen'],
  }

  it('appends the set after the existing ones', () => {
    const doc = addSet(exampleDoc, ausflug)
    expect(doc.sets.map((set) => set.id)).toEqual(['oepnv', 'smalltalk', 'treffen', 'ausflug'])
    expect(doc.sets.at(-1)).toEqual(ausflug)
  })

  it('leaves the existing sets, cards and lists as they are', () => {
    const doc = addSet(exampleDoc, ausflug)
    expect(doc.sets.slice(0, -1)).toEqual(exampleDoc.sets)
    expect(doc.cards).toEqual(exampleDoc.cards)
    expect(doc.lists).toEqual(exampleDoc.lists)
  })

  it('does not change the doc or the set it was given', () => {
    const docBefore = structuredClone(exampleDoc)
    const setBefore = structuredClone(ausflug)
    addSet(exampleDoc, ausflug)
    expect(exampleDoc).toEqual(docBefore)
    expect(ausflug).toEqual(setBefore)
  })

  it('trims spaces around the name', () => {
    const doc = addSet(exampleDoc, { ...ausflug, name: ' Ausflug  ' })
    expect(doc.sets.at(-1)?.name).toBe('Ausflug')
  })

  it('allows a set without cards', () => {
    const doc = addSet(exampleDoc, { ...ausflug, cardIds: [] })
    expect(doc.sets.at(-1)?.cardIds).toEqual([])
  })

  // Adding must never overwrite a set that is already there
  it('throws for a set ID that is already in the doc', () => {
    expect(() => addSet(exampleDoc, { ...ausflug, id: 'treffen' })).toThrow()
  })
})

describe('removeSet', () => {
  // The only place that says how removeSet is called, so a signature change touches one line
  const remove = (doc: Doc, setId: string) => removeSet(doc, setId)

  it('removes the set with that ID and keeps the order of the others', () => {
    const doc = remove(exampleDoc, 'smalltalk')
    expect(doc.sets.map((set) => set.id)).toEqual(['oepnv', 'treffen'])
  })

  it('keeps the cards of the removed set and the lists', () => {
    const doc = remove(exampleDoc, 'treffen')
    expect(doc.cards).toEqual(exampleDoc.cards)
    expect(doc.lists).toEqual(exampleDoc.lists)
  })

  it('does not change the doc it was given', () => {
    const docBefore = structuredClone(exampleDoc)
    remove(exampleDoc, 'treffen')
    expect(exampleDoc).toEqual(docBefore)
  })

  it('can remove the last remaining set', () => {
    let doc = exampleDoc
    for (const set of exampleDoc.sets) doc = remove(doc, set.id)
    expect(doc.sets).toEqual([])
  })

  it('throws for a set ID that is not in the doc', () => {
    expect(() => remove(exampleDoc, 'gibt-es-nicht')).toThrow()
  })
})

describe('checkCardSet', () => {
  // The messages are for people, so only their number is tested, not the wording
  const nameProblems = (name: string, cardIds = treffen.cardIds) =>
    checkCardSet(exampleDoc.sets, { ...treffen, name, cardIds }).name

  it('accepts a new, unique name', () => {
    expect(nameProblems('Verabredungen')).toEqual([])
  })

  it('accepts the set keeping its own name', () => {
    expect(nameProblems('Treffen')).toEqual([])
  })

  it('accepts the set changing only the case of its own name', () => {
    expect(nameProblems('TREFFEN')).toEqual([])
  })

  it('rejects an empty name', () => {
    expect(nameProblems('')).toHaveLength(1)
  })

  it('rejects a name of only spaces', () => {
    expect(nameProblems('   ')).toHaveLength(1)
  })

  it('rejects the name of another set', () => {
    expect(nameProblems('Smalltalk')).toHaveLength(1)
  })

  it('rejects the name of another set in different case or with spaces around it', () => {
    expect(nameProblems('smalltalk')).toHaveLength(1)
    expect(nameProblems('  ÖPNV ')).toHaveLength(1)
    expect(nameProblems('öpnv')).toHaveLength(1)
  })

  it('allows a set without cards', () => {
    expect(nameProblems('Verabredungen', [])).toEqual([])
  })
})

/** A plain-text card, the kind the card editor creates so far. */
const plainCard = (id: string, text: string): Card => ({
  id,
  template: { text, fields: [] },
  replies: [],
})

/** The IDs of each set's cards, by set ID, to see where a card ended up. */
const cardIdsBySet = (doc: Doc) => Object.fromEntries(doc.sets.map((set) => [set.id, set.cardIds]))

describe('replaceCard', () => {
  const edited = plainCard('vorstellung', 'Hallo, ich heiße Lynn.')

  it('replaces the card with the same ID and keeps it at its position', () => {
    const doc = replaceCard(exampleDoc, edited)
    expect(doc.cards.map((card) => card.id)).toEqual(exampleDoc.cards.map((card) => card.id))
    expect(doc.cards.find((card) => card.id === 'vorstellung')).toEqual(edited)
  })

  it('leaves the other cards, the sets and the lists as they are', () => {
    const doc = replaceCard(exampleDoc, edited)
    expect(doc.cards.filter((card) => card.id !== 'vorstellung')).toEqual(
      exampleDoc.cards.filter((card) => card.id !== 'vorstellung'),
    )
    expect(doc.sets).toEqual(exampleDoc.sets)
    expect(doc.lists).toEqual(exampleDoc.lists)
  })

  it('does not change the doc or the card it was given', () => {
    const docBefore = structuredClone(exampleDoc)
    const cardBefore = structuredClone(edited)
    replaceCard(exampleDoc, edited)
    expect(exampleDoc).toEqual(docBefore)
    expect(edited).toEqual(cardBefore)
  })

  // E.g. deleted in another tab while the editor was open; saving must not look successful
  it('throws for a card ID that is not in the doc', () => {
    expect(() => replaceCard(exampleDoc, { ...edited, id: 'gibt-es-nicht' })).toThrow()
  })
})

describe('addCard', () => {
  const newCard = plainCard('danke', 'Danke!')

  it('appends the card after the existing ones', () => {
    const doc = addCard(exampleDoc, newCard, 'smalltalk')
    expect(doc.cards.slice(0, -1)).toEqual(exampleDoc.cards)
    expect(doc.cards.at(-1)).toEqual(newCard)
  })

  it('appends the card to the end of that set only', () => {
    const doc = addCard(exampleDoc, newCard, 'smalltalk')
    expect(cardIdsBySet(doc)).toEqual({
      ...cardIdsBySet(exampleDoc),
      smalltalk: ['vorstellung', 'danke'],
    })
  })

  it('leaves the lists and the other sets as they are', () => {
    const doc = addCard(exampleDoc, newCard, 'smalltalk')
    expect(doc.lists).toEqual(exampleDoc.lists)
    expect(doc.sets.filter((set) => set.id !== 'smalltalk')).toEqual(
      exampleDoc.sets.filter((set) => set.id !== 'smalltalk'),
    )
  })

  it('does not change the doc or the card it was given', () => {
    const docBefore = structuredClone(exampleDoc)
    const cardBefore = structuredClone(newCard)
    addCard(exampleDoc, newCard, 'smalltalk')
    expect(exampleDoc).toEqual(docBefore)
    expect(newCard).toEqual(cardBefore)
  })

  // Adding must never overwrite a card that is already there
  it('throws for a card ID that is already in the doc', () => {
    expect(() => addCard(exampleDoc, { ...newCard, id: 'vorstellung' }, 'smalltalk')).toThrow()
  })

  // E.g. the set was deleted in another tab while the new card was being written
  it('throws for a set ID that is not in the doc', () => {
    expect(() => addCard(exampleDoc, newCard, 'gibt-es-nicht')).toThrow()
  })
})

describe('removeCard', () => {
  // The fixtures have each card in one set only; removing must clean up every set
  const docWithSharedCard: Doc = {
    ...exampleDoc,
    sets: exampleDoc.sets.map((set) =>
      set.id === 'treffen' ? { ...set, cardIds: [...set.cardIds, 'vorstellung'] } : set,
    ),
  }

  it('removes the card with that ID and keeps the order of the others', () => {
    const doc = removeCard(exampleDoc, 'aussteigen')
    expect(doc.cards.map((card) => card.id)).toEqual(
      exampleDoc.cards.map((card) => card.id).filter((id) => id !== 'aussteigen'),
    )
  })

  it('removes the card from its set and keeps the order there', () => {
    const doc = removeCard(exampleDoc, 'treffen-date')
    expect(cardIdsBySet(doc)).toEqual({
      ...cardIdsBySet(exampleDoc),
      treffen: ['treffen-datetime', 'treffen-time'],
    })
  })

  it('removes the card from every set it is in', () => {
    const doc = removeCard(docWithSharedCard, 'vorstellung')
    expect(doc.sets.some((set) => set.cardIds.includes('vorstellung'))).toBe(false)
  })

  it('keeps a set that becomes empty, and the lists', () => {
    const doc = removeCard(exampleDoc, 'vorstellung')
    expect(doc.sets.find((set) => set.id === 'smalltalk')?.cardIds).toEqual([])
    expect(doc.lists).toEqual(exampleDoc.lists)
  })

  it('does not change the doc it was given', () => {
    const docBefore = structuredClone(docWithSharedCard)
    removeCard(docWithSharedCard, 'vorstellung')
    expect(docWithSharedCard).toEqual(docBefore)
  })

  it('throws for a card ID that is not in the doc', () => {
    expect(() => removeCard(exampleDoc, 'gibt-es-nicht')).toThrow()
  })
})

describe('checkCard', () => {
  // The messages are for people, so only their number is tested, not the wording
  const textProblems = (text: string) => checkCard(plainCard('c', text)).templateText

  it('accepts text', () => {
    expect(textProblems('Danke!')).toEqual([])
  })

  it('accepts text with fields and literal braces', () => {
    expect(textProblems('Noch {n} Haltestellen?')).toEqual([])
    expect(textProblems('{{5€}}')).toEqual([])
  })

  it('rejects empty text', () => {
    expect(textProblems('')).toHaveLength(1)
  })

  it('rejects text of only spaces', () => {
    expect(textProblems('   ')).toHaveLength(1)
  })
})

describe('isProblemFree', () => {
  it('is true when no field has a message', () => {
    expect(isProblemFree({ name: [] })).toBe(true)
  })

  it('is false when a field has a message', () => {
    expect(isProblemFree({ name: ['Der Name darf nicht leer sein.'] })).toBe(false)
  })

  it('agrees with checkCardSet', () => {
    expect(isProblemFree(checkCardSet(exampleDoc.sets, treffen))).toBe(true)
    expect(isProblemFree(checkCardSet(exampleDoc.sets, { ...treffen, name: '' }))).toBe(false)
  })

  it('agrees with checkCard', () => {
    expect(isProblemFree(checkCard(plainCard('c', 'Danke!')))).toBe(true)
    expect(isProblemFree(checkCard(plainCard('c', '')))).toBe(false)
  })
})
