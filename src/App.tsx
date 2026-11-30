import { useContext, useEffect, useState } from 'react'
import { Session } from './Session'
import { Phone } from './Phone'
import { Setup } from './Setup'
import { Landing } from './Landing'
import { Entrance, LeaveEarly } from './Entrance'
import { LeaveButton, SessionBar } from './RealTime'
import { Preview } from './Preview'
import { STARTER, type File } from './task'
import { LIVE } from './mode'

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
  const leaveEarly = useContext(LeaveEarly)
  return checked ? (
    <Phone checked />
  ) : (
    <div className="relative h-full">
      <Setup onDone={() => setChecked(true)} leave={leaveEarly && <LeaveButton onClick={leaveEarly} />} />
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
  return (
    <Entrance skip={demo || (!LIVE && params.has('at'))}>
      {/* On a phone Ivy's set-up runs as it does anywhere; the coding part that follows needs a laptop, and says so. */}
      {narrow ? <PhoneFlow /> : <Session key={go.n} demo={demo} from={go.from} t0={go.clock} onBack={(from, clock) => setGo((g) => ({ n: g.n + 1, from, clock }))} />}
    </Entrance>
  )
}
