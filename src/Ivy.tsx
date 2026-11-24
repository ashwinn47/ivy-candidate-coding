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

// Ivy beside the workspace. She is not in a tile: a box with a round sign in the middle and a name on it reads as
// a person whose camera is off, which she is not. She is the same thing she is on the call and in the set-up: her
// mark, her name, and the bars of her voice, standing free beside the candidate's own picture.
export function IvyPresence({ state, mark = 36, className = '', ...rest }: { state: IvyState; mark?: number; className?: string } & Record<`data-${string}`, string | undefined>) {
  return (
    <div data-ivy-presence={state} className={`flex min-w-0 items-center gap-3 ${className}`} {...rest}>
      <IvyMark size={mark} state={state} />
      <span className="flex min-w-0 flex-col gap-1">
        <span className="t-l1 text-[var(--tsr-text-primary)]">Ivy</span>
        <VoiceBars on={state === 'speaking'} />
      </span>
    </div>
  )
}
