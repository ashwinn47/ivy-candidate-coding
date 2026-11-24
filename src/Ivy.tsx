import { Fa } from './tessera'

// Ivy as the candidate sees her: an agent, not a person. There is no face, no video and nothing to lip sync.
// She is a mark (a round sign in the AI colours with the spark on it) and a signal of her voice.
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

// What goes in Ivy's box beside the workspace: a soft field in her colours with the mark in the middle. The box
// is hers and is never an empty tile with a small picture in it, which would read as a camera turned off.
export function IvyPresence({ state, mark = 36, className = '' }: { state: IvyState; mark?: number; className?: string }) {
  return (
    <div data-ivy-presence={state} className={`ivy-field absolute inset-0 flex items-center justify-center overflow-hidden ${state === 'speaking' ? 'is-speaking' : ''} ${className}`}>
      <IvyMark size={mark} state={state} />
    </div>
  )
}
