import { useEffect, useRef, useState } from 'react'
import { Aura } from './IvyVideo'
import { useMicLevel, useVoiceLevel, type OrbTurn } from './IvyOrb'

// Ivy in anime style (v296, Aswin: "build anime version"): a drawn face in the same disc and aura as her video, at
// the orb's sizes, so she shows wherever the orb did. The face is Keiko by Potat0Master (a free sprite with a
// royalty-free licence: use and edit in commercial work, no resale or redistribution of the files), cropped to her
// head: her normal face while she listens or waits, her happy face while she speaks. The aura carries the turn's
// colours and moves with the voice, as it does round her video.
const FACE = { listen: '/anime/ivy-normal.png', speak: '/anime/ivy-happy.png' }
const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
type Props = { turn: OrbTurn; speaking: boolean; size: number; level?: number; nod?: number; pulse?: boolean }

export function IvyAnime(p: Props) {
  const small = p.pulse ?? p.size <= 40
  const box = p.size * (small ? 1.35 : 1.1)
  const face = Math.round(p.size * (small ? 0.78 : 0.82))
  const voice = useVoiceLevel(p.turn === 'ivy' && p.speaking)
  const mic = useMicLevel(p.turn === 'you' && p.level === undefined)
  const [t, setT] = useState(0)
  const eased = useRef(0)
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
  const raw = p.turn === 'ivy' && p.speaking ? voice : p.turn === 'you' ? (p.level ?? mic) : 0.15 + 0.1 * Math.sin(t * 1.6)
  eased.current += (raw - eased.current) * (raw > eased.current ? 0.35 : 0.08)
  const level = still ? 0 : eased.current
  const spin = (t * (18 + level * 50)) % 360
  // While she speaks her mouth opens and closes with her voice: the happy face when the level is up.
  const open = p.turn === 'ivy' && p.speaking && level > 0.28
  return (
    <span data-ivy-anime={p.turn} className="relative flex shrink-0 items-center justify-center" style={{ width: box, height: box }}>
      <Aura turn={p.turn} level={level} face={face} small={small} spin={spin} />
      <span className="relative overflow-hidden rounded-full bg-[#f6f3f4]" style={{ width: face, height: face }}>
        {/* Both faces are kept in the page, one over the other, so a change is a swap and never a reload. */}
        <img src={FACE.listen} alt={p.turn === 'ivy' ? 'Ivy is speaking' : 'Ivy is listening'} draggable={false} className="absolute inset-0 h-full w-full object-cover" />
        <img src={FACE.speak} alt="" aria-hidden draggable={false} className={`absolute inset-0 h-full w-full object-cover ${open ? 'opacity-100' : 'opacity-0'}`} />
      </span>
    </span>
  )
}
