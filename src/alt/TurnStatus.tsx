import { Fa } from '../tessera'
import { useAgentName } from '../ivys'
// Whose turn it is, in words (v248, Mani on 1 Dec: "you have to show some statuses ... waiting on your input"; the
// orb's colour alone is not enough). Words only: the bars of v273 are gone (v275, Aswin: "no need for this for
// ivy"); the orb beside, moving with the voice, is the audio signal.
// 'ivy': she is speaking; 'you': she is waiting for the candidate; 'hearing': the candidate is talking and she hears
// it; null: nothing to say (between lines).
export type Turn = 'ivy' | 'you' | 'hearing' | null
const LABEL: Record<Exclude<Turn, null>, string> = { ivy: 'is speaking', you: 'Waiting for your answer', hearing: 'Listening to you' }

// v335 (Aswin: "make this more visual"): `pill`, for the call's bottom left. An icon and the words in a tinted pill:
// orange with a speaker while Ivy speaks (her aura's colour), blue with a microphone on the candidate's turn, the
// microphone filled once they are heard.
const PILL: Record<Exclude<Turn, null>, { icon: 'o-speaker-wave' | 'o-microphone'; tone: string; solid?: boolean }> = {
  ivy: { icon: 'o-speaker-wave', tone: 'bg-[var(--tsr-orange-fill)] text-[var(--tsr-orange-text)] ring-[var(--tsr-orange-hover)]' },
  you: { icon: 'o-microphone', tone: 'bg-[var(--tsr-blue-fill)] text-[var(--tsr-blue-text)] ring-[var(--tsr-blue-hover)]' },
  hearing: { icon: 'o-microphone', tone: 'bg-[var(--tsr-blue-fill)] text-[var(--tsr-blue-text)] ring-[var(--tsr-blue-hover)]', solid: true },
}

export function TurnStatus({ turn, className = '', pill }: { turn: Turn; className?: string; pill?: boolean }) {
  const name = useAgentName()
  const words = turn && (turn === 'ivy' ? `${name} ${LABEL.ivy}` : LABEL[turn])
  if (pill) {
    const p = turn && PILL[turn]
    return (
      <span data-turn-status={turn ?? 'none'} role="status" aria-live="polite" className={className}>
        {p && (
          <span key={turn} className={`intro-in t-l2 inline-flex h-9 items-center gap-2 rounded-full pl-1.5 pr-4 ring-1 ${p.tone}`}>
            <span className={`flex h-6 w-6 items-center justify-center rounded-full ${p.solid ? 'bg-[var(--tsr-blue-text)] text-[var(--tsr-bg-surface)]' : 'bg-[var(--tsr-bg-surface)]'}`}>
              <Fa name={p.icon} size={12} />
            </span>
            {words}
          </span>
        )}
      </span>
    )
  }
  return (
    <span data-turn-status={turn ?? 'none'} role="status" aria-live="polite" className={`t-p3 flex h-5 items-center gap-1.5 text-[var(--tsr-text-tertiary)] ${className}`}>
      {words}
    </span>
  )
}

// The turn for the versions beside coding (useIvy): speaking, hearing the candidate, or waiting on an answer.
export const turnOf = (ivy: { saying: string; replying: boolean; voice: string; waitingFor: boolean; held?: boolean }, paused = false): Turn =>
  ivy.saying && !paused ? 'ivy' : ivy.replying ? null : ivy.voice ? 'hearing' : ivy.waitingFor || ivy.held ? 'you' : null
