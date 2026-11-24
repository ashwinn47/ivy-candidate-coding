import { useState, type ReactNode } from 'react'
import { Landing } from './Landing'

// The way in: the landing page first, then whatever comes after it (Ivy's screen). On Start the landing page
// fades away slowly, drifting a little to the left with its picture ahead of it, and what comes next fades in
// behind it. Both are on screen for that moment; then the landing page is taken away.
// `skip` goes straight past the landing page. What comes next is not mounted until Start is pressed.
// `slow` stretches the move that many times, to look at it (Storybook); 1 is the real pace.
export const ENTRANCE_MS = 940
export function Entrance({ skip = false, slow = 1, children }: { skip?: boolean; slow?: number; children: ReactNode }) {
  const [entered, setEntered] = useState(skip)
  const [sliding, setSliding] = useState(false)
  const start = () => {
    setEntered(true)
    setSliding(true)
    window.setTimeout(() => setSliding(false), ENTRANCE_MS * slow)
  }
  return (
    // Clipped, not hidden: a hidden box can still be scrolled by a script, and Ivy's screen scrolls its thread
    // into view as it mounts, which would jump the whole move to its end.
    <div data-entrance={!entered ? 'landing' : sliding ? 'moving' : 'in'} className="relative h-full min-h-screen overflow-clip" style={{ ['--entrance-x' as string]: slow }}>
      {(!entered || sliding) && (
        <div data-landing-slide={sliding ? 'out' : 'in'} className={`absolute inset-0 z-50 ${sliding ? 'page-out' : ''}`}>
          <Landing onStart={start} />
        </div>
      )}
      {entered && (
        <div data-session-slide={sliding ? 'in' : 'done'} className={`h-full ${sliding ? 'page-in' : ''}`}>
          {children}
        </div>
      )}
    </div>
  )
}
