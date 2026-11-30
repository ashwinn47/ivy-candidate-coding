import icOrb1 from './assets/ivy-orb/ai-1.svg'
import icOrb2 from './assets/ivy-orb/ai-2.svg'
import icOrb3 from './assets/ivy-orb/ai-3.svg'
import icOrb4 from './assets/ivy-orb/ai-4.svg'
import icSpark from './assets/chat/sparkle.svg'

// Ivy as the candidate sees her: an agent, not a person. There is no face, no video and nothing to lip sync.
// Her mark is the Sparkle of the Tessera Chat header (the glyph the chat panel puts before "Alvy"), as drawn
// there, by itself: no disc behind it, no glow and no rings, and it does not move. The one mark is used
// wherever she is named: the chat header, her own screen, beside her subtitle, the landing page.
// That she is speaking shows in her line (the word she is on is marked); that she is listening is said in words.
// So the mark carries no state of its own to look at; `state` stays on it as data, for checks.
export type IvyState = 'speaking' | 'listening' | 'quiet'

// Ivy's mark. While she is speaking it is the AI-Orb of the Interview Rooms file (Figma `lQ1tIyNmElefY5jsAK3sNt`,
// node 1724:5133): a small sphere whose pink and blue light moves round it. The component has four variants,
// AI=1 to 4; here they follow each other in a slow loop, each fading into the next, for as long as she speaks.
// Any other time (listening, quiet, or where no state is given) it is her spark. Both are drawn in the same
// box of `size`, so nothing beside the mark moves when she starts and stops. With reduced motion the orb is still.
const ORBS = [icOrb1, icOrb2, icOrb3, icOrb4]
export function IvyMark({ size = 18, state = 'quiet', className = '' }: { size?: number; state?: IvyState; className?: string }) {
  if (state === 'speaking')
    return (
      <span aria-hidden data-ivy-mark={state} data-ivy-orb className={`ivy-orb ${className}`} style={{ width: size, height: size }}>
        {ORBS.map((src) => (
          <img key={src} alt="" src={src} />
        ))}
      </span>
    )
  return <img aria-hidden alt="" data-ivy-mark={state} src={icSpark} width={size} height={size} className={`shrink-0 ${className}`} />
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

