// Whose turn it is, in words (v248, Mani on 1 Dec: "you have to show some statuses ... waiting on your input"; the
// orb's colour alone is not enough). Words only: the bars of v273 are gone (v275, Aswin: "no need for this for
// ivy"); the orb beside, moving with the voice, is the audio signal.
// 'ivy': she is speaking; 'you': she is waiting for the candidate; 'hearing': the candidate is talking and she hears
// it; null: nothing to say (between lines).
export type Turn = 'ivy' | 'you' | 'hearing' | null
const LABEL: Record<Exclude<Turn, null>, string> = { ivy: 'Ivy is speaking', you: 'Waiting for your answer', hearing: 'Listening to you' }

export function TurnStatus({ turn, className = '' }: { turn: Turn; className?: string }) {
  return (
    <span data-turn-status={turn ?? 'none'} role="status" aria-live="polite" className={`t-p3 flex h-5 items-center gap-1.5 text-[var(--tsr-text-tertiary)] ${className}`}>
      {turn && LABEL[turn]}
    </span>
  )
}

// The turn for the versions beside coding (useIvy): speaking, hearing the candidate, or waiting on an answer.
export const turnOf = (ivy: { saying: string; replying: boolean; voice: string; waitingFor: boolean; held?: boolean }, paused = false): Turn =>
  ivy.saying && !paused ? 'ivy' : ivy.replying ? null : ivy.voice ? 'hearing' : ivy.waitingFor || ivy.held ? 'you' : null
