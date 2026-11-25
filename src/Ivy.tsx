import { useId } from 'react'
import { SPARK } from './tessera'

// Ivy as the candidate sees her: an agent, not a person. There is no face, no video and nothing to lip sync.
// Her mark is Tessera's AI spark drawn in the AI gradient (blue to purple), the way the Livy pane marks Livy:
// the glyph by itself, with no disc behind it, no glow and no rings. It does not move.
// That she is speaking shows in her line (the word she is on is marked); that she is listening is said in words.
// So the mark carries no state of its own to look at; `state` stays on it as data, for checks.
export type IvyState = 'speaking' | 'listening' | 'quiet'

export function IvyMark({ size = 24, state = 'quiet', className = '' }: { size?: number; state?: IvyState; className?: string }) {
  const id = useId()
  return (
    <svg aria-hidden data-ivy-mark={state} viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={`url(#${id})`} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id} x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--tsr-ai-blue)" />
          <stop offset="1" stopColor="var(--tsr-ai-purple)" />
        </linearGradient>
      </defs>
      <path d={SPARK} />
    </svg>
  )
}

// A line of Ivy's while she is saying it: the whole line is there from her first word, so nothing grows or
// jumps. What she has said is at full strength, the word she is on is marked (as a selection would be), and
// what is still to come is quiet, there to be read ahead. `upto` is how far into the line she has got.
export function Spoken({ text, upto }: { text: string; upto: number }) {
  const said = text.slice(0, upto)
  const cut = said.trimEnd().lastIndexOf(' ') + 1
  return (
    <>
      <span data-spoken>{said.slice(0, cut)}</span>
      {said.length > 0 && (
        <span data-speaking-word className="spoken-now">
          {said.slice(cut)}
        </span>
      )}
      <span data-unspoken className="text-[var(--tsr-text-subtle)]">
        {text.slice(upto)}
      </span>
    </>
  )
}

