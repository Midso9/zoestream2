'use client'

import { useMemo, useRef, useState } from 'react'
import { AtSign, Hash, Send } from 'lucide-react'

type StaffSuggestion = { id: string; display_name: string; handle: string; role: string }
type ReferenceSuggestion = { kind: 'ticket' | 'order'; number: string; title: string }
type ComposerAction = (formData: FormData) => void | Promise<void>
type Props = {
  action: ComposerAction
  staff: StaffSuggestion[]
  references: ReferenceSuggestion[]
  discussionId?: string
  showTitle?: boolean
}

type ActiveToken = { prefix: '@' | '#'; start: number; end: number; query: string }

export function DiscussionComposer({ action, staff, references, discussionId, showTitle = false }: Props) {
  const [body, setBody] = useState('')
  const [token, setToken] = useState<ActiveToken | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const suggestions = useMemo(() => {
    if (!token) return []
    const query = token.query.toLocaleLowerCase('fr')
    if (token.prefix === '@') {
      return staff
        .filter((person) => person.handle.toLocaleLowerCase('fr').includes(query) || person.display_name.toLocaleLowerCase('fr').includes(query))
        .slice(0, 6)
        .map((person) => ({ key: person.id, label: person.display_name, value: `@${person.handle}`, detail: `@${person.handle}`, icon: 'mention' as const }))
    }
    return references
      .filter((reference) => reference.number.toLocaleLowerCase('fr').includes(query) || reference.title.toLocaleLowerCase('fr').includes(query))
      .slice(0, 6)
      .map((reference) => ({ key: `${reference.kind}-${reference.number}`, label: reference.title, value: `#${reference.number}`, detail: reference.number, icon: 'reference' as const }))
  }, [references, staff, token])

  function updateBody(value: string, caret: number) {
    setBody(value)
    const beforeCaret = value.slice(0, caret)
    const match = beforeCaret.match(/(^|\s)([@#])([A-Za-z0-9_-]*)$/)
    if (!match) {
      setToken(null)
      return
    }
    const prefixOffset = match[1].length
    const start = beforeCaret.length - match[0].length + prefixOffset
    setToken({ prefix: match[2] as '@' | '#', start, end: caret, query: match[3] })
  }

  function insertSuggestion(value: string) {
    if (!token) return
    const next = `${body.slice(0, token.start)}${value} ${body.slice(token.end)}`
    const caret = token.start + value.length + 1
    setBody(next)
    setToken(null)
    requestAnimationFrame(() => {
      textareaRef.current?.focus()
      textareaRef.current?.setSelectionRange(caret, caret)
    })
  }

  return (
    <form className="discussion-composer" action={action}>
      {discussionId && <input type="hidden" name="discussionId" value={discussionId} />}
      {showTitle && (
        <label className="form-field">
          <span>Titre du sujet</span>
          <input name="title" type="text" minLength={3} maxLength={160} placeholder="Ex. Suivi de la commande ZS-…" required />
        </label>
      )}
      <div className="discussion-composer-field">
        <label className="form-field">
          <span>{showTitle ? 'Premier message' : 'Votre réponse'}</span>
          <textarea
            ref={textareaRef}
            name="body"
            rows={showTitle ? 4 : 3}
            maxLength={5000}
            placeholder="Écrivez votre message… Utilisez @ pour mentionner un collègue, # pour lier un ticket ou une commande."
            value={body}
            onChange={(event) => updateBody(event.currentTarget.value, event.currentTarget.selectionStart)}
            onKeyUp={(event) => updateBody(event.currentTarget.value, event.currentTarget.selectionStart)}
            onClick={(event) => updateBody(event.currentTarget.value, event.currentTarget.selectionStart)}
            aria-autocomplete="list"
            aria-expanded={Boolean(token && suggestions.length)}
            aria-controls="discussion-suggestions"
            required
          />
        </label>
        {token && suggestions.length > 0 && (
          <div id="discussion-suggestions" className="discussion-suggestions" role="listbox" aria-label={token.prefix === '@' ? 'Collègues' : 'Tickets et commandes'}>
            {suggestions.map((suggestion) => (
              <button className="discussion-suggestion" type="button" role="option" aria-selected="false" key={suggestion.key} onMouseDown={(event) => event.preventDefault()} onClick={() => insertSuggestion(suggestion.value)}>
                <span className="discussion-suggestion-icon">{suggestion.icon === 'mention' ? <AtSign size={14} /> : <Hash size={14} />}</span>
                <span><b>{suggestion.label}</b><small>{suggestion.detail}</small></span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="discussion-composer-footer">
        <span><AtSign size={13} /> Mentionner <span className="discussion-shortcut-separator">·</span> <Hash size={13} /> Lier un dossier</span>
        <button className="button button-cyan button-small" type="submit"><Send size={13} /> {showTitle ? 'Créer la discussion' : 'Envoyer'}</button>
      </div>
    </form>
  )
}
