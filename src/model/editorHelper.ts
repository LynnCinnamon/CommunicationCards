import type { Card, CardSet, Doc } from './schema.ts'

/**
 * A new doc with the set of the same ID replaced by this one, its name trimmed.
 * Throws if the doc has no set with that ID, so a save can't silently change nothing.
 * Never changes its inputs; the untouched sets are shared with the old doc.
 */
export function replaceSet(doc: Doc, cardSet: CardSet): Doc {
  if (!doc.sets.some((set) => set.id === cardSet.id)) {
    throw new Error(`Trying to update an unknown set ${cardSet.id}.`)
  }
  const newSets = doc.sets.map((set) =>
    set.id === cardSet.id ? { ...cardSet, name: cardSet.name.trim() } : set,
  )
  return { ...doc, sets: newSets }
}

/**
 * A new doc with the card of the same ID replaced by this one, at the same position.
 * Throws if no card has that ID, so saving a card deleted in the meantime can't look successful.
 */
export function replaceCard(doc: Doc, card: Card): Doc {
  if (!doc.cards.some((oldCard) => oldCard.id === card.id)) {
    throw new Error(`Trying to update an unknown card ${card.id}.`)
  }
  const newCards = doc.cards.map((oldCard) => {
    return oldCard.id === card.id ? { ...card } : oldCard
  })
  return { ...doc, cards: newCards }
}

/**
 * A new doc with this set appended after the existing ones, its name trimmed.
 * Throws if a set with that ID already exists, so adding can never overwrite one.
 * Never changes its inputs; the existing sets are shared with the old doc.
 */
export function addSet(doc: Doc, cardSet: CardSet): Doc {
  if (doc.sets.some((set) => set.id === cardSet.id)) {
    throw new Error(`Trying to add an already known set ${cardSet.id}.`)
  }
  return { ...doc, sets: [...doc.sets, { ...cardSet, name: cardSet.name.trim() }] }
}

/**
 * A new doc with this card appended after the existing ones and to the end of that set.
 * Throws if a card with that ID already exists, so adding can never overwrite one,
 * or if the set doesn't exist, so the new card can't end up invisible in no set.
 */
export function addCard(doc: Doc, card: Card, setId: string): Doc {
  if (doc.cards.some((docCard) => docCard.id === card.id)) {
    throw new Error(`Trying to add an already known card ${card.id}.`)
  }
  if (!doc.sets.some((cardSet) => cardSet.id === setId)) {
    throw new Error(`Trying to add a card to an unknown set ${setId}.`)
  }

  return {
    ...doc,
    cards: [...doc.cards, { ...card }],
    sets: doc.sets.map((docSet) => {
      return docSet.id === setId ? { ...docSet, cardIds: [...docSet.cardIds, card.id] } : docSet
    }),
  }
}

/**
 * A new doc without the set of that ID. Only the set goes: its cards stay in the doc,
 * other sets may still use them. Throws if the doc has no set with that ID.
 * Never changes its inputs; the remaining sets are shared with the old doc.
 */
export function removeSet(doc: Doc, id: string): Doc {
  if (!doc.sets.some((set) => set.id === id)) {
    throw new Error(`Trying to remove an unknown set ${id}.`)
  }
  const newSets = doc.sets.filter((set) => set.id !== id)
  return { ...doc, sets: newSets }
}

/**
 * A new doc without the card of that ID, also taken out of every set that lists it,
 * so no set points to a missing card. Sets that become empty stay. Throws if no card has that ID.
 */
export function removeCard(doc: Doc, id: string): Doc {
  if (!doc.cards.some((card) => card.id === id)) {
    throw new Error(`Trying to remove an unknown card ${id}.`)
  }
  const newCards = doc.cards.filter((card) => card.id !== id)
  const newSets = doc.sets.map((cardSet) => {
    return { ...cardSet, cardIds: cardSet.cardIds.filter((cardId) => cardId !== id) }
  })
  return { ...doc, cards: newCards, sets: newSets }
}

/** German messages per field of the set editor, shown next to that field. Empty means the field is fine. */
export type SetProblems = Record<'name', string[]>

/**
 * Checks what a user can get wrong when editing a set: the name must not be empty
 * and must differ from every other set's name, ignoring case and surrounding spaces.
 * A set without cards is fine. IDs aren't checked here: users never see them, saveDoc does.
 */
export function checkCardSet(cardSets: CardSet[], draft: CardSet): SetProblems {
  if (draft.name === '') {
    return { name: ['Der Name darf nicht leer sein.'] }
  }
  const trimmed = draft.name.trim()
  if (trimmed === '') {
    return { name: ['Der Name darf nicht nur aus Leerzeichen bestehen.'] }
  }
  const lowered = trimmed.toLowerCase()
  if (
    cardSets.some((set) => {
      return set.name.trim().toLowerCase() === lowered && set.id !== draft.id
    })
  ) {
    return { name: [`Der Name "${trimmed}" ist schon in Verwendung.`] }
  }
  return { name: [] }
}

/** German messages per field of the card editor, shown next to that field. Empty means the field is fine. */
export type CardProblems = Record<'templateText', string[]>

/**
 * Checks a draft before saving, on its serialized template text: it must contain something
 * other than spaces. Fields and literal braces count as content.
 */
export function checkCard(card: Card): CardProblems {
  if (card.template.text === '') {
    return { templateText: ['Der Text darf nicht leer sein.'] }
  }
  if (card.template.text.trim() === '') {
    return { templateText: ['Der Text darf nicht nur aus Leerzeichen bestehen.'] }
  }
  return { templateText: [] }
}

/** True when no field has a message. Walks all fields, so new ones in SetProblems or CardProblems are covered without changes here. */
export function isProblemFree(problems: SetProblems | CardProblems): boolean {
  return !Object.values(problems).some((problemList) => problemList.length > 0)
}
