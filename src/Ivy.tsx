import { Fa } from './tessera'

// Ivy as the candidate sees her: an agent, not a person. There is no face, no video and nothing to lip sync.
// She is a mark (a round sign in the AI colours with the spark on it) and a signal of her voice. Beside the
// workspace she has no place of her own at all: she is in the thread, on the line she is saying.
// The states are hers: speaking (the rings go out from the mark, the bars move), listening (one steady ring,
// she is waiting for the candidate), quiet (still).
export type IvyState = 'speaking' | 'listening' | 'quiet'

// The mark. In the thread it stands where a person's picture would; on the call and on her tile it is her.
export function IvyMark({ size = 32, state = 'quiet', className = '' }: { size?: number; state?: IvyState; className?: string }) {
  return (
    <span aria-hidden data-ivy-mark={state} className={`ivy-mark relative flex shrink-0 items-center justify-center rounded-full text-[var(--tsr-text-on-primary)] ${state === 'speaking' ? 'is-speaking' : state === 'listening' ? 'is-listening' : ''} ${className}`} style={{ width: size, height: size }}>
      <Fa name="o-sparkles" size={Math.round(size * 0.5)} />
    </span>
  )
}

// Her voice as sound: five bars that move while she speaks and lie flat when she does not.
export function VoiceBars({ on, className = '' }: { on: boolean; className?: string }) {
  return (
    <span aria-hidden data-voice={on ? 'on' : 'off'} className={`voice flex h-4 items-end gap-[3px] ${on ? 'is-on' : ''} ${className}`}>
      <span />
      <span />
      <span />
      <span />
      <span />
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

