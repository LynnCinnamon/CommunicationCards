import { formatDateTime } from './dateTimeField.ts'
import { initialNumber } from './numberField.ts'
import type { Card, Field, List } from './schema.ts'

/** Number fields hold their number, choice fields the ID of the selected list value.
 * Text and datetime fields hold their string, which may be empty.
 */
export type FieldValue = number | string

/**
 * Number fields start at their initial number. Choice fields start empty, so the user can't
 * show a value they never chose.
 * Text and datetime fields start empty.
 */
export function initialValues(card: Card): Record<string, FieldValue> {
  const values: Record<string, FieldValue> = {}
  for (const field of card.template.fields) {
    if (field.type === 'number') values[field.id] = initialNumber(field)
  }
  return values
}

/** The selected list value's ID; number values can't belong to a choice field. */
export function selectedChoice(value: FieldValue | undefined): string | undefined {
  return typeof value === 'string' ? value : undefined
}

/**
 * The text each filled field shows in the sentence, by field ID.
 * Unfilled fields are left out, so TemplateText shows them as chips.
 */
export function fillDisplayValues(
  fields: Field[],
  values: Record<string, FieldValue>,
  lists: List[],
): Record<string, string> {
  const displayValues: Record<string, string> = {}
  for (const field of fields) {
    const text = displayValue(field, values[field.id], lists)
    if (text !== undefined) displayValues[field.id] = text
  }
  return displayValues
}

/** How a field's value appears in the sentence, or undefined while the field is unfilled. */
function displayValue(
  field: Field,
  value: FieldValue | undefined,
  lists: List[],
): string | undefined {
  if (value === undefined) return undefined
  switch (field.type) {
    case 'choice':
      return lists.find((l) => l.id === field.listId)?.values.find((v) => v.id === value)?.label
    case 'text': {
      const text = typeof value === 'string' ? value.trim() : ''
      return text === '' ? undefined : text
    }
    case 'datetime':
      return typeof value === 'string' ? formatDateTime(value, field.mode) : undefined
    default:
      return String(value)
  }
}
