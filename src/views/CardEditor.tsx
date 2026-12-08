import { useState } from 'preact/hooks'
import {
  addCard,
  checkCard,
  isProblemFree,
  removeCard,
  replaceCard,
  type CardProblems,
} from '../model/editorHelper.ts'
import { generateUniqueId } from '../model/idHelper.ts'
import { type Card, type Doc, type List } from '../model/schema.ts'
import { parseTemplate, serializeTemplate, type Segment } from '../model/template.ts'
import { safeBack, type Route } from '../router.ts'
import { ConfirmationButton } from './ConfirmationButton.tsx'
import { MarkedLink } from './MarkedLink.tsx'
import { fieldName, TemplateText } from './TemplateText.tsx'

type EditorRoute = Extract<Route, { name: 'card-editor' | 'new-card' }>

type Props = { doc: Doc; route: EditorRoute; onSave: (doc: Doc) => Promise<void> }

export function CardEditor({ doc, route, onSave }: Props) {
  const foundCard =
    route.name === 'card-editor' ? doc.cards.find((c) => c.id === route.cardId) : undefined
  const saveDraft = async (draft: Card): Promise<void> => {
    const newDoc = replaceCard(doc, draft)
    return onSave(newDoc)
  }

  const saveNewDraft = async (draft: Card): Promise<void> => {
    if (route.name !== 'new-card') throw new Error('Calling mismatched card saving function.')
    const id = generateUniqueId(new Set(doc.cards.map((card) => card.id)))
    const newCard = { ...draft, id }
    const newDoc = addCard(doc, newCard, route.setId)
    return onSave(newDoc)
  }

  const deleteCard = async (): Promise<void> => {
    if (route.name === 'new-card') throw new Error('Trying to delete a new card.')
    const newDoc = removeCard(doc, route.cardId)
    return onSave(newDoc)
  }
  return (
    <main>
      {/* Back to the list/card we came from; after a direct link, to the list without leaving the app */}
      <button
        type="button"
        class="back-button"
        onClick={() =>
          safeBack(
            route.name === 'new-card'
              ? { name: 'list' }
              : { name: 'card', cardId: route.cardId, show: false },
          )
        }
      >
        ← Zurück
      </button>
      {route.name === 'new-card' ? (
        doc.sets.some((set) => set.id === route.setId) ? (
          <CardDraft
            key={''}
            lists={doc.lists}
            card={{
              id: '',
              replies: [],
              template: {
                text: '',
                fields: [],
              },
            }}
            saveDraft={saveNewDraft}
          ></CardDraft>
        ) : (
          <>
            <p>Dieses Set gibt es nicht (mehr).</p>
            <MarkedLink route={{ name: 'list' }}>Zur Kartenliste</MarkedLink>
          </>
        )
      ) : foundCard ? (
        <CardDraft
          key={foundCard.id}
          lists={doc.lists}
          card={foundCard}
          saveDraft={saveDraft}
          deleteCard={deleteCard}
        ></CardDraft>
      ) : (
        // An old link or a deleted card: offer a way out instead of an empty screen
        <>
          <p>Diese Karte gibt es nicht (mehr).</p>
          <MarkedLink route={{ name: 'list' }}>Zur Kartenliste</MarkedLink>
        </>
      )}
    </main>
  )
}

type DraftProps = {
  card: Card
  lists: List[]
  saveDraft: (card: Card) => Promise<void>
  deleteCard?: () => Promise<void>
}
function CardDraft({ card, lists, saveDraft, deleteCard }: DraftProps) {
  const [segments, setSegments] = useState<Segment[]>(() => {
    const template = parseTemplate(card.template.text)
    //Prefill new empty drafts with an empty text box
    if (template.length === 0) return [{ kind: 'text', value: '' }]
    return template
  })

  const [problems, setProblems] = useState<CardProblems>({ templateText: [] })

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const templateTextChange = (index: number, value: string) => {
    setSegments((prev) =>
      prev.map((seg, idx) => {
        if (idx !== index) {
          return seg
        }
        return { ...seg, value: value }
      }),
    )
    // Clear the templateText field in our problems because we changed the checked value
    setProblems({ ...problems, templateText: [] })
    setError('')
  }

  const updateWithSegments = (draft: Card, segments: Segment[]) => {
    //set draft text based on segments
    const newDraft = {
      ...draft,
      template: {
        ...draft.template,
        text: serializeTemplate(segments),
      },
    }

    //TODO: set draft fields based on non-text segments when we actually edit them
    return newDraft
  }
  const draft = updateWithSegments(card, segments)

  const save = () => {
    const newProblems = checkCard(draft)
    setProblems(newProblems)
    if (!isProblemFree(newProblems)) {
      return // Early return to block saving. We already have extracted the problems.
    }
    setSaving(true)
    saveDraft(draft)
      .then(
        () => {
          safeBack({ name: 'list' })
        },
        (err) => {
          setError(`Fehler beim Speichern: ${String(err)}`)
        },
      )
      .finally(() => {
        setSaving(false)
      })
  }
  const onDelete = () => {
    if (deleteCard === undefined)
      throw new Error('Cannot delete card, no deleteCard function defined.')
    setSaving(true)
    setError('')
    deleteCard()
      .then(
        () => {
          safeBack({ name: 'list' }, 2)
        },
        (err) => {
          setError(`Fehler beim Löschen: ${String(err)}`)
        },
      )
      .finally(() => {
        setSaving(false)
      })
  }

  const getSafeSegmentName = (id: string) => {
    const field = card.template.fields.find((f) => f.id === id)
    return field ? fieldName(field, lists) : id
  }

  return (
    <>
      <p class="card-text">
        <TemplateText template={draft.template} lists={lists} />
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        {segments.map((segment, idx) => {
          if (segment.kind === 'text') {
            return (
              <div key={idx} class="editor-field">
                <input
                  type="text"
                  aria-label={'Text'}
                  aria-describedby="template-text-problems"
                  aria-invalid={problems.templateText.length > 0}
                  class="field-input"
                  onInput={(e) => templateTextChange(idx, e.currentTarget.value)}
                  value={segment.value}
                ></input>
              </div>
            )
          }
          return (
            <div key={idx} class="editor-field">
              <span class="placeholder editor-chip">{getSafeSegmentName(segment.fieldId)}</span>
            </div>
          )
        })}
        <div id="template-text-problems" role="status" class="error-message">
          {problems.templateText.map((problem) => {
            return <span key={problem}>{problem}</span>
          })}
        </div>
        <div role="status" class="error-message">
          {error}
        </div>
        <button class="save-button" type="submit" disabled={saving}>
          Speichern
        </button>
        {deleteCard !== undefined && (
          <ConfirmationButton
            actionLabel="Löschen"
            confirmationLabel="Ja, löschen"
            explanation="Diese Karte wird unwiderruflich gelöscht."
            buttonClass="delete-button"
            onConfirm={onDelete}
          ></ConfirmationButton>
        )}
      </form>
    </>
  )
}
