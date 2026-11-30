import { useState, type ReactNode } from 'react'
import { Landing } from './Landing'
import { SessionBar } from './RealTime'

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
// and the loading page the bar has the logo alone.
// `skip` goes straight past both. What comes next is not mounted until the loading page is over, so Ivy does not
// begin behind it. `slow` stretches the wait that many times, to look at it (Storybook); 1 is the real pace.
export const ENTRANCE_MS = 1800
export function Entrance({ skip = false, slow = 1, children }: { skip?: boolean; slow?: number; children: ReactNode }) {
  const [stage, setStage] = useState<'landing' | 'entering' | 'in'>(skip ? 'in' : 'landing')
  const start = () => {
    setStage('entering')
    window.setTimeout(() => setStage('in'), ENTRANCE_MS * slow)
  }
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
          {children}
        </div>
      )}
    </div>
  )
}
