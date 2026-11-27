import { useSyncExternalStore } from 'react'
import { track } from './analytics'

// The timer of the existing candidate experience, as it is there (Figma: V8 | Test Taker Experience, Top Nav,
// Timer, Device Web, Time Left; frame 125:17449): the switch that hides it with its label "Hide Timer", then a
// block 105 wide with a 4 bar over the time left in N2, hours, minutes and seconds. A candidate who comes to the
// coding task from the questions of the same assessment finds the time where it was and looking as it did.
// The bar is the share of the time that is left, so it runs down with the number under it. Hidden, the block
// keeps its room and the switch stays where it is.
// One thing is not as there: the time's line is 32 high, not 36, so that the timer fits the 36 the session's
// bar has for it (the bar there is 64 high, this one 45).

// Whether the candidate has hidden the time: one choice for the session.
let timerHidden = false
const subs = new Set<() => void>()
const hideTimer = (v: boolean) => ((timerHidden = v), subs.forEach((f) => f()))
const useTimerHidden = () => useSyncExternalStore((f) => (subs.add(f), () => void subs.delete(f)), () => timerHidden)
// For a story or a check that needs it shown again.
export const showTimer = () => hideTimer(false)

export const hhmmss = (s: number) => [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => n.toString().padStart(2, '0')).join(':')

export function TimeLeft({ left, total }: { left: number; total: number }) {
  const hidden = useTimerHidden()
  const share = total > 0 ? Math.max(0, Math.min(1, left / total)) : 0
  return (
    <div data-timer={hidden ? 'hidden' : 'shown'} className="flex h-9 items-end gap-2">
      <label className="flex h-8 cursor-pointer items-center gap-2">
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
      <div role="timer" aria-label="Time left" aria-hidden={hidden} className={`flex w-[105px] flex-col ${hidden ? 'invisible' : ''}`}>
        <span className="flex h-1 w-full rounded bg-[var(--tsr-border-subtle)]">
          <span data-timer-bar className="h-1 rounded bg-[var(--tsr-interactive-link)] transition-[width] duration-1000 ease-linear" style={{ width: `${share * 100}%` }} />
        </span>
        <span data-timer-time className="t-n2 text-center leading-8! text-[var(--tsr-text-primary)]">
          {hhmmss(Math.max(0, left))}
        </span>
      </div>
    </div>
  )
}
