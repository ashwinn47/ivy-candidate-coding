import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

// A caption that shows two lines at a time (v224: "captions show only 2 lines at a time"), like subtitles. While
// Ivy speaks, the line with the word she is on stays in view (it is the second line once the first has been
// read); otherwise the end of the text is in view (the candidate's newest words, the end of what she said). The
// lines slide up as they change (200 ms). The whole text stays in the page for screen readers.
// `lh`: the type's line height in pixels (N1 45, N2 36); the box is two of them high.
export function TwoLines({ children, lh, className = '', ...rest }: { children: ReactNode; lh: number; className?: string } & Record<`data-${string}`, string | boolean | undefined>) {
  const inner = useRef<HTMLDivElement>(null)
  const [shift, setShift] = useState(0)
  useLayoutEffect(() => {
    const el = inner.current
    if (!el) return
    const word = el.querySelector<HTMLElement>('[data-speaking-word]')
    const lines = Math.round(el.scrollHeight / lh)
    const at = word ? Math.floor(word.offsetTop / lh) : lines - 1
    const next = Math.max(0, Math.min(at - 1, lines - 2)) * lh
    if (next !== shift) setShift(next)
  })
  return (
    <div {...rest} aria-live="polite" className={`overflow-hidden ${className}`} style={{ height: lh * 2 }}>
      <div ref={inner} className="relative transition-transform duration-200 ease-out" style={{ transform: `translateY(-${shift}px)` }}>
        {children}
      </div>
    </div>
  )
}
