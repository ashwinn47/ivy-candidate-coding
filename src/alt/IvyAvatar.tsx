import { useEffect, useRef, useState } from 'react'
import { useMicLevel, useNod, useVoiceLevel, type OrbTurn } from './IvyOrb'

// Ivy as an avatar, the variant tested against the orb (v254, Mani on 1 Dec: "the pulsating ball, an avatar with
// some animations ... a realistic video, what is it people are liking"; Meta's Muse: "some little movement, not too
// much"). A drawn, friendly face in a disc, in the orb's box and at its sizes, so either can stand in anywhere Ivy
// shows. It moves little: a blink every few seconds, a slow sway, the mouth with her voice while she speaks, a lean
// and a nod while she listens (with each word she takes in), and a small lift with the candidate's voice. The disc
// carries whose turn it is, as the orb's colour does: warm while she speaks, blue while she listens, green at the end.
// With reduced motion asked for, it holds still.
const TINT: Record<OrbTurn, { disc: string; ring: string }> = {
  ivy: { disc: '#fdeadb', ring: '#fdba8c' },
  you: { disc: '#e5e9ff', ring: '#a5b4fc' },
  done: { disc: '#dcfce7', ring: '#86efac' },
}
const SKIN = '#f3c9a8'
const SKIN_DARK = '#e2ae8c'
const HAIR = '#2f2420'
const TOP = '#3f4a6b'

const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function IvyAvatar({ turn, speaking, size, level, nod, pulse }: { turn: OrbTurn; speaking: boolean; size: number; level?: number; nod?: number; pulse?: boolean }) {
  const own = useMicLevel(turn === 'you' && level === undefined)
  const nodding = useNod(nod)
  const mic = Math.max(level ?? own, nodding)
  const voice = useVoiceLevel(turn === 'ivy' && speaking)
  // The box is the orb's (its sphere plus room for its swell), so swapping one for the other moves nothing.
  const small = pulse ?? size <= 40
  const box = size * (small ? 1.35 : 1.1)
  const [t, setT] = useState(0)
  const blinkAt = useRef(2.5)
  useEffect(() => {
    if (still) return
    let raf = 0
    let last = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (now - last < 33) return
      last = now
      setT((now - t0) / 1000)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  // A blink of 140 ms, every three to five seconds.
  if (t > blinkAt.current + 0.14) blinkAt.current = t + 3 + Math.random() * 2
  const blink = t >= blinkAt.current && t < blinkAt.current + 0.14
  const talking = turn === 'ivy' && speaking
  const open = talking ? voice : 0
  const listening = turn === 'you'
  // The head: a slow sway, leaning in while she listens, a dip with each word she takes in, a lift as she speaks.
  const sway = Math.sin(t * 0.5) * 1.2 + (listening ? 3 : 0)
  const dip = (nodding + (listening ? mic * 0.6 : 0)) * 3
  const lift = talking ? -open * 1.5 : 0
  const brow = talking && open > 0.8 ? -2 : listening ? -1 : 0
  const tint = TINT[turn]
  return (
    <span data-ivy-avatar={turn} className="relative flex shrink-0 items-center justify-center" style={{ width: box, height: box }}>
      <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={turn === 'ivy' ? 'Ivy is speaking' : turn === 'you' ? 'Ivy is listening' : 'Done'}>
        <defs>
          <clipPath id="ivy-disc">
            <circle cx="100" cy="100" r="96" />
          </clipPath>
        </defs>
        <circle cx="100" cy="100" r="96" fill={tint.disc} style={{ transition: 'fill 300ms' }} />
        <g clipPath="url(#ivy-disc)">
          <g transform={`translate(0 ${dip + lift}) rotate(${sway} 100 150)`}>
            {/* Hair at the back, shoulders, neck. */}
            <path d="M48 92 C 46 46, 154 46, 152 92 L 150 138 C 140 146, 60 146, 50 138 Z" fill={HAIR} />
            <path d="M26 214 C 30 166, 66 150, 100 150 C 134 150, 170 166, 174 214 Z" fill={TOP} />
            <rect x="88" y="118" width="24" height="36" rx="11" fill={SKIN_DARK} />
            {/* Ears and earrings, head. */}
            <ellipse cx="62" cy="96" rx="6" ry="8" fill={SKIN_DARK} />
            <ellipse cx="138" cy="96" rx="6" ry="8" fill={SKIN_DARK} />
            <circle cx="62" cy="106" r="2.6" fill="#f2c14e" />
            <circle cx="138" cy="106" r="2.6" fill="#f2c14e" />
            <ellipse cx="100" cy="92" rx="38" ry="43" fill={SKIN} />
            {/* The fringe. */}
            <path d="M61 86 C 60 56, 88 42, 110 46 C 130 50, 142 64, 140 88 C 130 72, 112 62, 92 66 C 78 69, 68 76, 61 86 Z" fill={HAIR} />
            {/* Brows, eyes, nose, cheeks. */}
            <g transform={`translate(0 ${brow})`} stroke={HAIR} strokeWidth="3" strokeLinecap="round" fill="none">
              <path d="M78 77 Q86 72 94 76" />
              <path d="M106 76 Q114 72 122 77" />
            </g>
            {[86, 114].map((x) => (
              <g key={x} transform={`translate(${x} 89) scale(1 ${blink ? 0.12 : 1})`}>
                <ellipse rx="4.4" ry="5.2" fill="#2a1d18" />
                <circle cx="1.4" cy="-1.8" r="1.3" fill="#ffffff" />
              </g>
            ))}
            <path d="M100 94 Q97.5 102 101 104" stroke="#d29676" strokeWidth="2" strokeLinecap="round" fill="none" />
            <circle cx="78" cy="103" r="6" fill="#f19c9c" opacity="0.35" />
            <circle cx="122" cy="103" r="6" fill="#f19c9c" opacity="0.35" />
            {/* The mouth: open with her voice while she speaks, a smile otherwise. */}
            {talking && open > 0.05 ? (
              // An open smile: a flat top lip, the bottom one dropping with her voice.
              <path d={`M ${91 - open * 2} 111 Q 100 ${113 - open} ${109 + open * 2} 111 Q 100 ${113 + 3 + open * 8} ${91 - open * 2} 111 Z`} fill="#7a2e2e" />
            ) : (
              <path d={turn === 'done' ? 'M88 110 Q100 122 112 110' : 'M90 111 Q100 118 110 111'} stroke="#8a3b3b" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            )}
          </g>
        </g>
        <circle cx="100" cy="100" r="96" fill="none" stroke={tint.ring} strokeWidth={small ? 6 : 3} style={{ transition: 'stroke 300ms' }} />
      </svg>
    </span>
  )
}
