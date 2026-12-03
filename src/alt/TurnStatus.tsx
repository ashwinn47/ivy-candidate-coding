import { useMicLevel, useVoiceLevel } from './IvyOrb'

// Whose turn it is, in words (v248, Mani on 1 Dec: "you have to show some statuses ... waiting on your input"; the
// orb's colour alone is not enough), with an audio signal beside the words (v273, Mani on 3 Dec: "you can show some
// audio signal": the candidate's words are no longer on screen, so this is how they see Ivy hears them).
// 'ivy': she is speaking; 'you': she is waiting for the candidate; 'hearing': the candidate is talking and she hears
// it; null: nothing to say (between lines).
export type Turn = 'ivy' | 'you' | 'hearing' | null
const LABEL: Record<Exclude<Turn, null>, string> = { ivy: 'Ivy is speaking', you: 'Waiting for your answer', hearing: 'Listening to you' }

export function TurnStatus({ turn, className = '' }: { turn: Turn; className?: string }) {
  return (
    <span data-turn-status={turn ?? 'none'} role="status" aria-live="polite" className={`t-p3 flex h-5 items-center gap-2 text-[var(--tsr-text-tertiary)] ${className}`}>
      {turn && (
        <>
          <VoiceBars turn={turn} />
          {LABEL[turn]}
        </>
      )}
    </span>
  )
}

// The audio signal: four bars in the turn's colour. While Ivy speaks they follow the rhythm of her voice; while it
// is the candidate's turn they follow their microphone, still when they are quiet and rising as they talk.
const SHAPE = [0.55, 1, 0.75, 0.45]
export function VoiceBars({ turn }: { turn: Exclude<Turn, null> }) {
  const mic = useMicLevel(turn !== 'ivy')
  const voice = useVoiceLevel(turn === 'ivy')
  const level = turn === 'ivy' ? voice : mic
  return (
    <span data-voice-bars={turn} aria-hidden className="flex h-4 shrink-0 items-center gap-[2px]">
      {SHAPE.map((k, i) => (
        <span
          key={i}
          className={`w-[3px] rounded-full transition-[height] duration-150 ease-out ${turn === 'ivy' ? 'bg-[#fb923c]' : 'bg-[#818cf8]'}`}
          style={{ height: Math.round(4 + 12 * Math.min(1, level * (0.6 + k * 0.7))) }}
        />
      ))}
    </span>
  )
}

// The turn for the versions beside coding (useIvy): speaking, hearing the candidate, or waiting on an answer.
export const turnOf = (ivy: { saying: string; replying: boolean; voice: string; waitingFor: boolean; held?: boolean }, paused = false): Turn =>
  ivy.saying && !paused ? 'ivy' : ivy.replying ? null : ivy.voice ? 'hearing' : ivy.waitingFor || ivy.held ? 'you' : null
