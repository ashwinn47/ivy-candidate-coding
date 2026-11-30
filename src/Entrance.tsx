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

// The way in: the landing page first, then whatever comes after it (Ivy's screen). On Start the landing page
// fades away slowly, drifting a little to the left with its picture ahead of it, and what comes next fades in
// behind it. Both are on screen for that moment; then the landing page is taken away.
// `skip` goes straight past the landing page. What comes next is not mounted until Start is pressed.
// `slow` stretches the move that many times, to look at it (Storybook); 1 is the real pace.
export const ENTRANCE_MS = 940
export function Entrance({ skip = false, slow = 1, children }: { skip?: boolean; slow?: number; children: ReactNode }) {
  const [entered, setEntered] = useState(skip)
  const [sliding, setSliding] = useState(false)
  const [left, setLeft] = useState(false)
  const leave = () => (track('Left Before Start', { from: entered ? 'set-up' : 'landing' }), setLeft(true))
  const start = () => {
    setEntered(true)
    setSliding(true)
    window.setTimeout(() => setSliding(false), ENTRANCE_MS * slow)
  }
  if (left) return <Left onBack={() => (setLeft(false), setEntered(skip), setSliding(false))} />
  return (
    // Clipped, not hidden: a hidden box can still be scrolled by a script, and Ivy's screen scrolls its thread
    // into view as it mounts, which would jump the whole move to its end.
    <div data-entrance={!entered ? 'landing' : sliding ? 'moving' : 'in'} className="relative h-full overflow-clip" style={{ ['--entrance-x' as string]: slow }}>
      {(!entered || sliding) && (
        <div data-landing-slide={sliding ? 'out' : 'in'} className={`absolute inset-0 z-50 ${sliding ? 'page-out' : ''}`}>
          <Landing onStart={start} onLeave={leave} />
        </div>
      )}
      {entered && (
        <div data-session-slide={sliding ? 'in' : 'done'} className={`h-full ${sliding ? 'page-in' : ''}`}>
          <LeaveEarly.Provider value={leave}>{children}</LeaveEarly.Provider>
        </div>
      )}
    </div>
  )
}
