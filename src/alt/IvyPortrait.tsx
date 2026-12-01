import { useEffect, useRef, useState } from 'react'
import { useMicLevel, useNod, useVoiceLevel, type OrbTurn } from './IvyOrb'
import { Aura } from './IvyVideo'

// Ivy as a living portrait (v263, Aswin's own character sheet: "try option 1"), in place of the anime 3D model. Five
// frames made from the sheet's front close-up, all the same framing (`public/ivy-portrait/`, built in the page's
// canvas: the mouth or eyes of the Happy and Surprised panels scaled and feathered onto the close-up):
// neutral, open (her open smile, talking), o (a small "o", talking), blink (eyes closed), smile (eyes and mouth of
// Happy, for the end). She shows in the orb's box at its sizes, with the aura behind her.
// What moves: while she speaks the mouth frames change with the syllables (open on the louder ones, "o" on the
// softer ones, closed between); she blinks every three to five seconds; she breathes and sways a little, leans in
// while she listens and dips with each word she takes in, and smiles at the end. Frames cross over in 60 ms. Still
// with reduced motion asked for (neutral, or smile at the end).
type Props = { turn: OrbTurn; speaking: boolean; size: number; level?: number; nod?: number; pulse?: boolean }
const FRAMES = ['neutral', 'open', 'o', 'blink', 'smile'] as const
type Frame = (typeof FRAMES)[number]
const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function IvyPortrait(p: Props) {
  const small = p.pulse ?? p.size <= 40
  const box = p.size * (small ? 1.35 : 1.1)
  const face = Math.round(p.size * (small ? 0.78 : 0.82))
  const voice = useVoiceLevel(p.turn === 'ivy' && p.speaking)
  const mic = useMicLevel(p.turn === 'you' && p.level === undefined)
  const nodding = useNod(p.nod)
  const level = p.turn === 'ivy' && p.speaking ? voice : p.turn === 'you' ? (p.level ?? mic) : 0
  const [t, setT] = useState(0)
  const blinkAt = useRef(2)
  const eased = useRef(0)
  eased.current += (level - eased.current) * (level > eased.current ? 0.35 : 0.08)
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
  const talking = p.turn === 'ivy' && p.speaking
  if (t > blinkAt.current + 0.13) blinkAt.current = t + 3 + Math.random() * 2
  const blinking = t >= blinkAt.current && t < blinkAt.current + 0.13
  // The mouth with the syllables: open on a louder one, "o" on a softer one, closed between.
  const syll = Math.floor(t * 6.5) % 4
  const frame: Frame =
    p.turn === 'done' ? 'smile' : still ? 'neutral' : talking && level > 0.18 && syll !== 3 ? (level > 0.5 && syll !== 1 ? 'open' : 'o') : blinking ? 'blink' : 'neutral'
  // A little life: breathing, a slow sway, leaning in while she listens, a dip with each word she takes in.
  const lv = still ? 0 : eased.current
  const sway = still ? 0 : Math.sin(t * 0.45) * 1.2 + (p.turn === 'you' ? 2.5 : 0)
  const bob = still ? 0 : Math.sin(t * 1.1) * 0.6 + (nodding + (p.turn === 'you' ? lv * 0.5 : 0)) * 2.5 + (talking ? -lv * 0.8 : 0)
  const breathe = still ? 1 : 1.06 + Math.sin(t * 1.6) * 0.006
  return (
    <span data-ivy-portrait={p.turn} data-frame={frame} className="relative flex shrink-0 items-center justify-center" style={{ width: box, height: box }}>
      <Aura turn={p.turn} level={lv} face={face} small={small} spin={(t * (18 + lv * 50)) % 360} />
      <span role="img" aria-label={p.turn === 'ivy' ? 'Ivy is speaking' : p.turn === 'you' ? 'Ivy is listening' : 'Done'} className="relative overflow-hidden rounded-full bg-[#ece9ef]" style={{ width: face, height: face }}>
        <span className="absolute inset-0" style={{ transform: `translateY(${(bob / 100) * face}px) rotate(${sway}deg) scale(${breathe})` }}>
          {FRAMES.map((f) => (
            <img key={f} src={`/ivy-portrait/${f}.webp`} alt="" draggable={false} className="absolute inset-0 h-full w-full select-none object-cover" style={{ opacity: f === frame ? 1 : 0, transition: 'opacity 60ms linear' }} />
          ))}
        </span>
      </span>
    </span>
  )
}
