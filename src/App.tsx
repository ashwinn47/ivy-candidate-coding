import { useEffect, useState } from 'react'
import { Session } from './Session'
import { Phone } from './Phone'
import { Setup } from './Setup'
import { Landing } from './Landing'
import { Preview } from './Preview'
import { STARTER, type File } from './task'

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

function PhoneFlow() {
  const [checked, setChecked] = useState(false)
  return checked ? (
    <Phone checked />
  ) : (
    <div className="relative h-full min-h-screen">
      <Setup onDone={() => setChecked(true)} />
    </div>
  )
}

export default function App() {
  const params = new URLSearchParams(window.location.search)
  if (params.has('preview')) return <PreviewWindow />
  const demo = params.has('demo')
  const [narrow, setNarrow] = useState(window.innerWidth < 820)
  // The flow control's Previous opens the session again at an earlier step; the clock carries over.
  const [go, setGo] = useState<{ n: number; from?: number; clock?: number }>({ n: 0 })
  useEffect(() => {
    const on = () => setNarrow(window.innerWidth < 820)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  // The landing page comes first, once: Previous in the flow control opens the session again, not this page.
  const [entered, setEntered] = useState(demo || params.has('at'))
  // Start: the landing page fades away slowly, drifting a little to the left with its picture ahead of it, and
  // Ivy's screen fades in behind it. Both are on screen for that moment; then the landing page is taken away.
  const [sliding, setSliding] = useState(false)
  const start = () => {
    setEntered(true)
    setSliding(true)
    window.setTimeout(() => setSliding(false), 940)
  }
  if (params.get('invite') === 'closed') return <div className="relative h-full min-h-screen"><Landing onStart={() => {}} closedDays={2} /></div>
  return (
    // Clipped, not hidden: a hidden box can still be scrolled by a script, and Ivy's screen scrolls its thread
    // into view as it mounts, which would jump the whole slide to its end.
    <div className="relative h-full min-h-screen overflow-clip">
      {(!entered || sliding) && (
        <div data-landing-slide={sliding ? 'out' : 'in'} className={`absolute inset-0 z-50 ${sliding ? 'page-out' : ''}`}>
          <Landing onStart={start} />
        </div>
      )}
      {entered && (
        <div data-session-slide={sliding ? 'in' : 'done'} className={`h-full ${sliding ? 'page-in' : ''}`}>
          {/* On a phone Ivy's set-up runs as it does anywhere; the coding part that follows needs a laptop, and says so. */}
          {narrow ? <PhoneFlow /> : <Session key={go.n} demo={demo} from={go.from} t0={go.clock} onBack={(from, clock) => setGo((g) => ({ n: g.n + 1, from, clock }))} />}
        </div>
      )}
    </div>
  )
}
