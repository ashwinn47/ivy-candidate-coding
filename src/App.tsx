import { Suspense, lazy, useEffect, useState } from 'react'
import { Session } from './Session'
import { Phone } from './Phone'
import { Setup } from './Setup'
import { Landing } from './Landing'
import { Entrance } from './Entrance'
import { SessionBar } from './RealTime'
import { Preview } from './Preview'
import { STARTER, type File } from './task'
import { LIVE } from './mode'
import { KIND } from './kind'
import { ConversationSession } from './alt/Conversation'
import { TsrSpinner } from './tessera'

// The versions beside coding (picked in the presenter's strip, see kind.ts). The whiteboard and the spreadsheet
// load their own code only when they are picked (Excalidraw is large).
const WhiteboardSession = lazy(() => import('./alt/Whiteboard').then((m) => ({ default: m.WhiteboardSession })))
const SpreadsheetSession = lazy(() => import('./alt/Spreadsheet').then((m) => ({ default: m.SpreadsheetSession })))
function Other() {
  const room = KIND === 'conversation' ? <ConversationSession /> : KIND === 'whiteboard' ? <WhiteboardSession /> : <SpreadsheetSession />
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center">
          <TsrSpinner size={24} />
        </div>
      }
    >
      {room}
    </Suspense>
  )
}

// The email link opens on the landing page; Start goes on to Ivy's set-up and the session. `?demo` plays the whole
// session on its own and `?at=` opens it at a step, so both go past the landing page. `?invite=closed` shows the
// link after it has closed.
// The preview in a window of its own: the files come from the workspace through localStorage, live.
function PreviewWindow() {
  const read = (): File[] => {
    try {
      return JSON.parse(localStorage.getItem('ivy-files') ?? '') as File[]
    } catch {
      return STARTER
    }
  }
  const [files, setFiles] = useState<File[]>(read)
  useEffect(() => {
    const on = () => setFiles(read())
    window.addEventListener('storage', on)
    return () => window.removeEventListener('storage', on)
  }, [])
  return <Preview files={files} />
}

// On a phone: Ivy's set-up, then the page that says the coding part needs a laptop. It fills whatever holds it.
export function PhoneFlow() {
  const [checked, setChecked] = useState(false)
  return checked ? (
    <Phone checked />
  ) : (
    <div className="relative h-full">
      {/* The orb look, as in every version (v233). */}
      <Setup orb onDone={() => setChecked(true)} />
    </div>
  )
}

export default function App() {
  const params = new URLSearchParams(window.location.search)
  if (params.has('preview')) return <PreviewWindow />
  // The application has no played session and no way in but the landing page.
  const demo = !LIVE && params.has('demo')
  const [narrow, setNarrow] = useState(window.innerWidth < 820)
  // The flow control's Previous opens the session again at an earlier step; the clock carries over.
  const [go, setGo] = useState<{ n: number; from?: number; clock?: number }>({ n: 0 })
  useEffect(() => {
    const on = () => setNarrow(window.innerWidth < 820)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  if (!LIVE && params.get('invite') === 'closed') return <div className="flex h-full min-h-screen flex-col"><SessionBar /><div className="relative min-h-0 flex-1"><Landing onStart={() => {}} closedDays={2} /></div></div>
  // The landing page comes first, once: Previous in the flow control opens the session again, not this page.
  // `?demo` and `?at=` go past it.
  if (KIND !== 'coding' && KIND !== 'coding2' && KIND !== 'coding3')
    return (
      <Entrance>
        <Other />
      </Entrance>
    )
  return (
    <Entrance skip={demo || (!LIVE && params.has('at'))}>
      {/* On a phone Ivy's set-up runs as it does anywhere; the coding part that follows needs a laptop, and says so. */}
      {narrow ? <PhoneFlow /> : <Session key={go.n} demo={demo} from={go.from} t0={go.clock} onBack={(from, clock) => setGo((g) => ({ n: g.n + 1, from, clock }))} />}
    </Entrance>
  )
}
