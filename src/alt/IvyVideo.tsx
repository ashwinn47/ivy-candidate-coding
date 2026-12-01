import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { onTavus, tavusStream } from '../tavus'
import { useMicLevel, useVoiceLevel, type OrbTurn } from './IvyOrb'

// Ivy as a live Tavus video (v255), in the orb's box at the orb's sizes, so she shows wherever the orb did. Her voice
// plays elsewhere (one audio element for the call), so the picture here is silent. Her head is centred in the disc
// (v257): the picture zoomed 1.3 times and moved down 11%, as in Tavus's frame her head sits about 39% from the top.
// v258 ("remove the orb from bg and add a cool pulsating effect in the background"): no orb. Behind her face, rings
// ripple out from its edge and fade, like sound leaving her: with her voice while she speaks (warm), with the
// candidate's voice while she listens (blue). A louder moment sends a stronger ring, and nothing moves while nobody
// talks. Under it a soft glow in the same colour swells a little with the voice. Still with reduced motion asked for.
// Before her picture arrives the disc is empty and the rings show she is coming.
const TINT: Record<OrbTurn, string> = { ivy: '#fb923c', you: '#818cf8', done: '#4ade80' }
const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
type Ring = { born: number; strength: number }
type Props = { turn: OrbTurn; speaking: boolean; size: number; level?: number; nod?: number; pulse?: boolean }

export function IvyVideo(p: Props) {
  const stream = useSyncExternalStore(onTavus, tavusStream)
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current
    if (v && stream && v.srcObject !== stream) v.srcObject = stream
  })
  const live = !!stream?.getVideoTracks().length
  const small = p.pulse ?? p.size <= 40
  const box = p.size * (small ? 1.35 : 1.1)
  const face = Math.round(p.size * (small ? 0.78 : 0.82))
  // How loud the turn is: her voice's rhythm while she speaks, the candidate's microphone while she listens; while
  // her picture is on its way, a slow beat.
  const voice = useVoiceLevel(p.turn === 'ivy' && p.speaking)
  const mic = useMicLevel(p.turn === 'you' && p.level === undefined)
  const [t, setT] = useState(0)
  const rings = useRef<Ring[]>([])
  const lastRing = useRef(0)
  useEffect(() => {
    if (still) return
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
  }, [])
  const level = !live ? 0.35 + 0.35 * Math.sin(t * 2.2) : p.turn === 'ivy' && p.speaking ? voice : p.turn === 'you' ? (p.level ?? mic) : 0
  // A ring every 0.35 s while there is a voice; stronger with a louder moment. Each grows from her face's edge to the
  // edge of the box in 1.6 s and fades as it goes.
  const LIFE = 1.6
  if (!still && level > 0.12 && t - lastRing.current > 0.35) {
    lastRing.current = t
    rings.current.push({ born: t, strength: Math.min(1, 0.35 + level) })
  }
  rings.current = rings.current.filter((r) => t - r.born < LIFE)
  const tint = TINT[p.turn]
  const r0 = face / 2
  const r1 = box / 2
  return (
    <span data-ivy-video={live ? p.turn : 'waiting'} className="relative flex shrink-0 items-center justify-center" style={{ width: box, height: box }}>
      <svg aria-hidden width={box} height={box} viewBox={`0 0 ${box} ${box}`} className="absolute inset-0 overflow-visible">
        <defs>
          <radialGradient id={`ivy-glow-${p.turn}`}>
            <stop offset="55%" stopColor={tint} stopOpacity="0.28" />
            <stop offset="100%" stopColor={tint} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={box / 2} cy={box / 2} r={r0 + (r1 - r0) * (0.55 + level * 0.35)} fill={`url(#ivy-glow-${p.turn})`} style={{ transition: 'r 120ms linear' }} />
        {rings.current.map((r) => {
          const k = (t - r.born) / LIFE
          const ease = 1 - (1 - k) ** 2
          return <circle key={r.born} cx={box / 2} cy={box / 2} r={r0 + (r1 - r0) * ease} fill="none" stroke={tint} strokeWidth={small ? 1.5 : 2.5} opacity={(1 - k) * 0.7 * r.strength} />
        })}
      </svg>
      <span className="relative overflow-hidden rounded-full bg-[var(--tsr-bg-muted)]" style={{ width: face, height: face, boxShadow: `0 0 0 ${small ? 1.5 : 2}px ${tint}`, transition: 'box-shadow 300ms' }}>
        {/* The fade-in is on a wrapper: on the video itself its animation took the place of the zoom (v258). */}
        {live && (
          <span className="intro-in block h-full w-full">
            <video ref={ref} autoPlay muted playsInline aria-label={p.turn === 'ivy' ? 'Ivy is speaking' : p.turn === 'you' ? 'Ivy is listening' : 'Done'} className="h-full w-full object-cover" style={{ transform: 'scale(1.3) translateY(11%)' }} />
          </span>
        )}
      </span>
    </span>
  )
}
