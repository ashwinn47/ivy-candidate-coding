import { useEffect, useRef } from 'react'

// Copy and paste work inside the workspace: from the code to the code, a command from the README to the terminal,
// a line from the test output to the editor. What was copied somewhere else (another tab, another program) cannot
// be pasted into the code or into the terminal. The chat and the feedback box are not guarded.
//
// How: the page remembers what was copied or cut on it. A paste into the code or the terminal goes through only if
// what is on the clipboard is one of those texts; otherwise it is stopped before the editor sees it. The same for
// text dragged in from outside, and for the editor's own Paste command, which reads the clipboard directly.
// It is a guard on the page, not on the computer: it says what happened, it does not prove anything.

const norm = (t: string) => t.replace(/\r\n?/g, '\n').replace(/\n+$/, '')
// What was copied or cut on this page, newest last. A few are kept, so a clipboard history still pastes.
const own: string[] = []
const keep = (t: string) => {
  const n = norm(t)
  if (!n.trim()) return
  const i = own.indexOf(n)
  if (i >= 0) own.splice(i, 1)
  own.push(n)
  if (own.length > 30) own.shift()
}
const isOwn = (t: string) => !norm(t).trim() || own.includes(norm(t))

export type PasteWhere = 'editor' | 'terminal'
// The guarded places: the code editors and the terminal's prompt.
const guarded = (el: EventTarget | null): PasteWhere | null => {
  const e = el instanceof Element ? el : null
  if (!e) return null
  if (e.closest('[id^="term-"]')) return 'terminal'
  if (e.closest('.monaco-editor')) return 'editor'
  return null
}

export function usePasteGuard(active: boolean, onBlocked: (where: PasteWhere, chars: number) => void) {
  const blocked = useRef(onBlocked)
  blocked.current = onBlocked
  useEffect(() => {
    if (!active) return
    // What leaves the page for the clipboard: the editor puts its own text on the event; anything else is the
    // selection. Heard after the editor has handled it.
    const copied = (e: ClipboardEvent) => keep(e.clipboardData?.getData('text/plain') || window.getSelection()?.toString() || '')
    const pasted = (e: ClipboardEvent) => {
      const where = guarded(e.target)
      if (!where) return
      const text = e.clipboardData?.getData('text/plain') ?? ''
      if (isOwn(text)) return
      e.preventDefault()
      e.stopImmediatePropagation()
      blocked.current(where, text.length)
    }
    // Text dragged in from another window. A drag that started on this page is the page's own.
    let dragging = false
    const dragStart = () => (dragging = true)
    const dragEnd = () => window.setTimeout(() => (dragging = false), 0)
    const dropped = (e: DragEvent) => {
      const where = guarded(e.target)
      if (!where || dragging) return
      const text = e.dataTransfer?.getData('text/plain') ?? ''
      if (isOwn(text)) return
      e.preventDefault()
      e.stopImmediatePropagation()
      blocked.current(where, text.length)
    }
    document.addEventListener('copy', copied)
    document.addEventListener('cut', copied)
    document.addEventListener('paste', pasted, true)
    document.addEventListener('dragstart', dragStart, true)
    document.addEventListener('dragend', dragEnd, true)
    document.addEventListener('drop', dropped, true)
    // The editor's Paste command (its menu) reads the clipboard directly, and its Copy may write it directly.
    const clip = navigator.clipboard as (Clipboard & { __guard?: boolean }) | undefined
    const real = clip && { readText: clip.readText?.bind(clip), read: clip.read?.bind(clip), writeText: clip.writeText?.bind(clip) }
    if (clip && real) {
      if (real.writeText) clip.writeText = (t: string) => (keep(t), real.writeText!(t))
      if (real.readText)
        clip.readText = async () => {
          const t = await real.readText!()
          if (isOwn(t)) return t
          blocked.current(guarded(document.activeElement) ?? 'editor', t.length)
          return ''
        }
      if (real.read)
        clip.read = async () => {
          const items = await real.read!()
          for (const it of items) {
            if (!it.types.includes('text/plain')) continue
            const t = await (await it.getType('text/plain')).text()
            if (!isOwn(t)) return (blocked.current(guarded(document.activeElement) ?? 'editor', t.length), [])
          }
          return items
        }
    }
    return () => {
      document.removeEventListener('copy', copied)
      document.removeEventListener('cut', copied)
      document.removeEventListener('paste', pasted, true)
      document.removeEventListener('dragstart', dragStart, true)
      document.removeEventListener('dragend', dragEnd, true)
      document.removeEventListener('drop', dropped, true)
      if (clip && real) {
        if (real.writeText) clip.writeText = real.writeText
        if (real.readText) clip.readText = real.readText
        if (real.read) clip.read = real.read
      }
    }
  }, [active])
}
