import { useRef, useState } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'

/**
 * Behavior for an oil name input with library suggestions.
 *
 * Typed text is kept as a draft and committed as soon as the field loses focus,
 * before the click that moved focus is handled.
 */
export function useOilNameField<T extends { name: string }>(
  name: string,
  library: T[],
  onCommit: (name: string) => void,
) {
  const [draft, setDraftState] = useState<string | null>(null)
  // The latest draft for handlers that run before React re-renders
  const draftRef = useRef<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(-1)

  const value = draft ?? name
  const query = value.toLowerCase()
  const suggestions =
    open && query.length > 0
      ? library.filter((oil) => {
          const candidate = oil.name.toLowerCase()
          return candidate.includes(query) && candidate !== query
        })
      : []

  const setDraft = (next: string | null) => {
    draftRef.current = next
    setDraftState(next)
  }

  const close = () => {
    setOpen(false)
    setSelectedIndex(-1)
  }

  const select = (selectedName: string) => {
    setDraft(null)
    onCommit(selectedName)
    close()
    inputRef.current?.blur()
  }

  const inputProps = {
    value,
    autoComplete: 'off',
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      setDraft(e.target.value)
      setOpen(true)
      setSelectedIndex(-1)
    },
    onFocus: () => setOpen(true),
    onBlur: () => {
      if (draftRef.current !== null) onCommit(draftRef.current)
      setDraft(null)
      close()
    },
    onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
      if (suggestions.length === 0) return
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((i) => Math.min(i + 1, suggestions.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((i) => Math.max(i - 1, 0))
      } else if (e.key === 'Enter' && suggestions[selectedIndex]) {
        e.preventDefault()
        select(suggestions[selectedIndex].name)
      } else if (e.key === 'Escape') {
        close()
      }
    },
  }

  return { inputRef, inputProps, suggestions, selectedIndex, select }
}
