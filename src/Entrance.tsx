import { useState, type ReactNode } from 'react'
import { startTavus } from './tavus'
import { Landing } from './Landing'
import { SessionBar } from './RealTime'
import { KIND, LOOK } from './kind'
import { IvyOrb, ORB_SMALL } from './alt/IvyOrb'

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
// Each version draws its own (v241: "changing the loading UI for respective versions"): the code window for
// Coding and Coding 2; Ivy's orb for the conversation (its room is the orb); boxes and arrows drawing in for the
// whiteboard; a grid whose cells fill in for the spreadsheet. The same window and the same pace for the three
// that have one.
const at = (i: number) => ({ ['--at' as string]: `${120 + i * 230}ms` })
function Loader() {
  if (KIND === 'conversation')
    return (
      <span data-entering-loader="orb" className="flex h-[128px] items-center justify-center">
        <IvyOrb turn="ivy" speaking size={ORB_SMALL} />
      </span>
    )
  const top = (
    <span className="entering-top">
      <i />
      <i />
      <i />
    </span>
  )
  if (KIND === 'whiteboard')
    return (
      <div aria-hidden data-entering-loader="board" className="entering-win">
        {top}
        <span className="entering-board">
          <b style={at(0)} />
          <s style={at(1)} />
          <b style={at(2)} className="is-key" />
          <s style={at(3)} />
          <b style={at(4)} />
        </span>
      </div>
    )
  if (KIND === 'spreadsheet')
    return (
      <div aria-hidden data-entering-loader="sheet" className="entering-win">
        {top}
        <span className="entering-sheet">
          {Array.from({ length: 16 }, (_, i) => (
            <i key={i} className={i < 4 ? 'is-head' : ''}>
              {i >= 4 && <b style={at(Math.floor((i - 4) / 4) + (i % 4) * 0.5)} className={i % 4 === 3 ? 'is-key' : ''} />}
            </i>
          ))}
        </span>
      </div>
    )
  return (
    <div aria-hidden data-entering-loader="code" className="entering-win">
      {top}
      <span className="entering-code">
        {CODE.map((l, i) => (
          <b key={i} className={l.key ? 'is-key' : ''} style={{ marginLeft: l.indent, ['--w' as string]: `${l.width}%`, ...at(i) }} />
        ))}
        <em style={at(CODE.length)} />
      </span>
    </div>
  )
}
const SAYS: Record<string, string> = { coding: 'Setting up your workspace', coding2: 'Setting up your workspace', conversation: 'Getting your interview ready', whiteboard: 'Opening your whiteboard', spreadsheet: 'Opening your spreadsheet' }
function Entering() {
  return (
    <div data-entering={KIND} role="status" className="fade-in absolute inset-0 flex flex-col items-center justify-center gap-6 bg-[var(--tsr-bg-surface)]">
      <Loader />
      <p className="t-p1 text-[var(--tsr-text-primary)]">{SAYS[KIND] ?? 'Entering your assessment'}</p>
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
    // Ivy on video (v255): her call starts connecting now, so she is there sooner when the set-up begins.
    if (LOOK === 'video') void startTavus()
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
