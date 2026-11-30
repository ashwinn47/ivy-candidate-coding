import icOrb from './assets/ivy-orb.svg'
import icSpark from './assets/chat/sparkle.svg'

// Ivy as the candidate sees her: an agent, not a person. There is no face, no video and nothing to lip sync.
// Her mark is the Sparkle of the Tessera Chat header (the glyph the chat panel puts before "Alvy"), as drawn
// there, by itself: no disc behind it, no glow and no rings, and it does not move. The one mark is used
// wherever she is named: the chat header, her own screen, beside her subtitle, the landing page.
// That she is speaking shows in her line (the word she is on is marked); that she is listening is said in words.
// So the mark carries no state of its own to look at; `state` stays on it as data, for checks.
export type IvyState = 'speaking' | 'listening' | 'quiet'

export function IvyMark({ size = 18, state = 'quiet', className = '' }: { size?: number; state?: IvyState; className?: string }) {
  return <img aria-hidden alt="" data-ivy-mark={state} src={icSpark} width={size} height={size} className={`shrink-0 ${className}`} />
}

// Ivy as an orb: on her own screen, where she takes the candidate through the sound, the microphone and the
// camera (and holds the opening call), she is shown as the orb of the Interview Rooms file (Figma
// `lQ1tIyNmElefY5jsAK3sNt`, page "Voice Biometrics", the User-Orb of the section "Orb", 1181:318). Only the orb
// is taken from that page. The picture is a 600 box with the orb 350 across in its middle; it is drawn so that
// the orb itself is `size` across. It does not move.
export function IvyOrb({ size = 96, className = '' }: { size?: number; className?: string }) {
  const box = (size * 600) / 350
  return (
    <span data-ivy-orb aria-hidden className={`relative block shrink-0 ${className}`} style={{ width: size, height: size }}>
      <img alt="" src={icOrb} className="absolute max-w-none" style={{ width: box, height: box, left: (size - box) / 2, top: (size - box) / 2 }} />
    </span>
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

