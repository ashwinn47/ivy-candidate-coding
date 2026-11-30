import { createContext, useState, type ReactNode } from 'react'
import { Landing } from './Landing'
import { SessionBar } from './RealTime'
import { TsrButton } from './tessera'
import { INVITE } from './task'
import { track } from './analytics'

// Leave, pressed before the assessment has started (on the landing page, or during Ivy's set-up): there is
// nothing to lose and nothing to confirm, so it goes straight to a page that says so, with the way back.
export const LeaveEarly = createContext<(() => void) | null>(null)

function Left({ onBack }: { onBack: () => void }) {
  return (
    <main data-left className="flex h-full flex-col bg-[var(--tsr-bg-surface)] text-[var(--tsr-text-primary)]">
      <SessionBar />
      <div className="flex min-h-0 flex-1 items-center justify-center p-8">
        <div className="flex w-full max-w-[480px] flex-col items-start">
          <h1 className="setup-line">You have left.</h1>
          <p className="t-p1 mt-3 text-[var(--tsr-text-body)]">The assessment was not started. Your invitation is open for {INVITE.days} more days.</p>
          <span className="mt-8 flex">
            <TsrButton data-act="left-back" onClick={onBack}>
              Back to the invitation
            </TsrButton>
          </span>
        </div>
      </div>
    </main>
  )
}

// A moment between the landing page and Ivy's screen: the candidate is told they are entering the assessment.
// The loader is a small editor window that writes itself: its lines of code come in one after another, and a
// caret blinks at the end of the last. It says what is being got ready without a word, where a spinner says
// only "wait" (Aswin: "add a creative loader"). The lines are bars, in the subtle colour and the primary one,
// indented as code is. With reduced motion they are all there at once.
const CODE: { indent: number; width: number; key?: boolean }[] = [
  { indent: 0, width: 38, key: true },
  { indent: 12, width: 54 },
  { indent: 12, width: 40 },
  { indent: 24, width: 28, key: true },
  { indent: 0, width: 16 },
]
function Entering() {
  return (
    <div data-entering role="status" className="fade-in absolute inset-0 flex flex-col items-center justify-center gap-6 bg-[var(--tsr-bg-surface)]">
      <div aria-hidden data-entering-loader className="entering-win">
        <span className="entering-top">
          <i />
          <i />
          <i />
        </span>
        <span className="entering-code">
          {CODE.map((l, i) => (
            <b key={i} className={l.key ? 'is-key' : ''} style={{ marginLeft: l.indent, ['--w' as string]: `${l.width}%`, ['--at' as string]: `${120 + i * 230}ms` }} />
          ))}
          <em style={{ ['--at' as string]: `${120 + CODE.length * 230}ms` }} />
        </span>
      </div>
      <p className="t-p1 text-[var(--tsr-text-primary)]">Entering your assessment</p>
    </div>
  )
}

// The way in. The assessment's top bar is over everything from the first page on; under it comes the landing
// page, then, on Start, a loading page that says the candidate is entering the assessment, then whatever comes
// after (Ivy's screen, which has the same bar in the same place, so the bar does not move). On the landing page
// and the loading page the bar has the logo alone: Leave comes with Ivy's screen.
// `skip` goes straight past both. What comes next is not mounted until the loading page is over, so Ivy does not
// begin behind it. `slow` stretches the wait that many times, to look at it (Storybook); 1 is the real pace.
export const ENTRANCE_MS = 1800
export function Entrance({ skip = false, slow = 1, children }: { skip?: boolean; slow?: number; children: ReactNode }) {
  const [stage, setStage] = useState<'landing' | 'entering' | 'in'>(skip ? 'in' : 'landing')
  const [left, setLeft] = useState(false)
  const leave = () => (track('Left Before Start', { from: 'set-up' }), setLeft(true))
  const start = () => {
    setStage('entering')
    window.setTimeout(() => setStage('in'), ENTRANCE_MS * slow)
  }
  if (left) return <Left onBack={() => (setLeft(false), setStage(skip ? 'in' : 'landing'))} />
  return (
    <div data-entrance={stage} className="relative h-full overflow-clip">
      {stage !== 'in' ? (
        <div className="flex h-full flex-col bg-[var(--tsr-bg-surface)]">
          <SessionBar />
          <div className="relative min-h-0 flex-1">{stage === 'landing' ? <Landing onStart={start} /> : <Entering />}</div>
        </div>
      ) : (
        // No move and no fade here: the bar of Ivy's screen takes the place of this one's, and must not stir.
        <div data-session-slide="done" className="h-full">
          <LeaveEarly.Provider value={leave}>{children}</LeaveEarly.Provider>
        </div>
      )}
    </div>
  )
}
