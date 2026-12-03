import { useSyncExternalStore } from 'react'
import { track } from './analytics'
import { Fa } from './tessera'

// The timer of the existing candidate experience (Figma: V8 | Test Taker Experience, Top Nav, Timer, Device
// Web; frame 125:17449): the switch that hides it with its label "Hide Timer", then the time in N2, hours,
// minutes and seconds, in a block 105 wide. A candidate who comes to the coding task from the questions of the
// same assessment finds the timer where it was. Hidden, the block keeps its room and the switch stays where it is.
// Two things are not as there, both asked for by Aswin: the time counts up from zero, and there is no bar over it.

// Whether the candidate has hidden the time: one choice for the session.
let timerHidden = false
const subs = new Set<() => void>()
const hideTimer = (v: boolean) => ((timerHidden = v), subs.forEach((f) => f()))
const useTimerHidden = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => timerHidden)
// For a story or a check that needs it shown again.
export const showTimer = () => hideTimer(false)

export const hhmmss = (s: number) => [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => n.toString().padStart(2, '0')).join(':')

// The bar the Test Taker has over the time is left out (Aswin: "remove the blue bar above the timer"): the
// time is on one line with the switch and its label.
// `used`: the seconds gone since the assessment started. The time starts from zero and counts up (Aswin: "timer should
// start from zero"), where the Test Taker's counts the time left down. It stops at `total`.
// `compact` (Coding 3's column, v277): a clock, the time, and an eye that hides it, on one short line beside Submit.
export function TimeLeft({ used, total, compact = false }: { used: number; total: number; compact?: boolean }) {
  const hidden = useTimerHidden()
  const shown = Math.max(0, Math.min(total, used))
  if (compact)
    return (
      <div data-timer={hidden ? 'hidden' : 'shown'} className="flex min-w-0 items-center gap-1.5 text-[var(--tsr-text-body)]">
        <Fa name="o-clock" size={15} className="shrink-0" />
        <span role="timer" aria-label="Time used" aria-hidden={hidden} data-timer-time className={`t-n4 tabular text-[var(--tsr-text-primary)] ${hidden ? 'invisible' : ''}`}>
          {hhmmss(shown)}
        </span>
        <button type="button" data-act="hide-timer" aria-pressed={hidden} title={hidden ? 'Show the time' : 'Hide the time'} onClick={() => (track(hidden ? 'Timer Shown' : 'Timer Hidden'), hideTimer(!hidden))} className="t-focus-gray flex h-7 w-7 shrink-0 items-center justify-center rounded-md hover:bg-[var(--tsr-bg-muted)]">
          <Fa name={hidden ? 'o-eye' : 'o-eye-slash'} size={14} />
        </button>
      </div>
    )
  return (
    <div data-timer={hidden ? 'hidden' : 'shown'} className="flex items-center gap-2">
      <label className="flex h-9 cursor-pointer items-center gap-2">
        <button
          type="button"
          role="switch"
          aria-checked={hidden}
          data-act="hide-timer"
          onClick={() => (track(hidden ? 'Timer Shown' : 'Timer Hidden'), hideTimer(!hidden))}
          className={`t-focus relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150 ${hidden ? 'bg-[var(--tsr-interactive-primary)]' : 'bg-[var(--tsr-border-primary)]'}`}
        >
          <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-[var(--tsr-bg-surface)] shadow-sm transition-transform duration-150 ${hidden ? 'translate-x-5' : ''}`} />
        </button>
        <span className="t-p1 whitespace-nowrap text-[var(--tsr-text-primary)]">Hide Timer</span>
      </label>
      <div role="timer" aria-label="Time used" aria-hidden={hidden} className={`flex w-[105px] flex-col ${hidden ? 'invisible' : ''}`}>
        <span data-timer-time className="t-n2 flex h-9 items-center justify-center px-1 text-[var(--tsr-text-primary)]">
          {hhmmss(shown)}
        </span>
      </div>
    </div>
  )
}
