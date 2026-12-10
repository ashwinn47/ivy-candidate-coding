import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useMicLevel } from './IvyOrb'
import { Aura } from './IvyVideo'

// The candidate on the call, beside Ivy (v333, Mani on 8 Dec: "there can't be two Ivys, only one Ivy"; "that blinking
// part should have been in the one which is talking to you"; "Ivy is talking, that's just two-way connect only, no
// extra box"). Their chosen avatar at Ivy's size, in the same kind of disc. The aura is on whoever talks: here, blue
// and moving with their microphone while Ivy listens; nothing round it while she speaks.
const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function YouDisc({ size, live, children }: { size: number; live: boolean; children: ReactNode }) {
  const mic = useMicLevel(live)
  const [t, setT] = useState(0)
  const eased = useRef(0)
  useEffect(() => {
    if (still || !live) return
    let raf = 0
    let last = 0
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (now - last < 33) return
      last = now
      setT(now / 1000)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [live])
  const raw = live ? mic : 0
  eased.current += (raw - eased.current) * (raw > eased.current ? 0.35 : 0.08)
  const level = still ? 0 : eased.current
  const box = size * 1.1
  const face = Math.round(size * 0.82)
  return (
    <span data-you-disc={live ? 'listening' : 'quiet'} className="relative flex shrink-0 items-center justify-center" style={{ width: box, height: box }}>
      {live && <Aura turn="you" level={level} face={face} small={false} spin={(t * (18 + level * 50)) % 360} />}
      <span className="intro-in relative overflow-hidden rounded-full bg-[var(--tsr-bg-muted)]" style={{ width: face, height: face }}>
        {children}
      </span>
    </span>
  )
}
