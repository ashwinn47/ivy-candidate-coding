import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { onTavus, tavusFace, tavusStream } from '../tavus'
import { PICK_IVY, askChange, ivyNow, onIvyLook } from '../ivys'
import { OrbBall, useMicLevel, useVoiceLevel, type OrbTurn } from './IvyOrb'

// Ivy as a live Tavus video (v255), in the orb's box at the orb's sizes, so she shows wherever the orb did. Her voice
// plays elsewhere (one audio element for the call), so the picture here is silent. Her head is centred in the disc
// (v257): the picture zoomed 1.3 times and moved down 11%, as in Tavus's frame her head sits about 39% from the top.
// v259 ("try a more modern pulsating effect"; v258's rings rippling out read as a radar): an aura. Behind her face a
// soft, blurred glow of the turn's colours (warm orange, pink and amber while she speaks; blue, indigo and violet
// while she listens; greens at the end) turns slowly round her, and swells and brightens with the voice, eased so it
// breathes rather than jumps; at her face's edge a thin crisp rim of the same colours. Quiet, it settles to a faint
// glow. Still with reduced motion asked for. Before her picture arrives the empty disc breathes slowly.
const AURA: Record<OrbTurn, string[]> = {
  ivy: ['#fb923c', '#f472b6', '#fbbf24', '#f87171'],
  you: ['#60a5fa', '#818cf8', '#a78bfa', '#38bdf8'],
  done: ['#4ade80', '#2dd4bf', '#a3e635', '#34d399'],
}
const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
// `quiet` (v333): no aura, as the candidate beside her is the one talking (YouDisc).
type Props = { turn: OrbTurn; speaking: boolean; size: number; level?: number; nod?: number; pulse?: boolean; quiet?: boolean }

export function IvyVideo(p: Props) {
  const stream = useSyncExternalStore(onTavus, tavusStream)
  // v330: her look. A person (or her own face) is the Tavus video; a character is its picture, moving with her voice;
  // voice only is the aura alone. The Tavus call runs in every look, for her voice.
  const look = useSyncExternalStore(onIvyLook, ivyNow)
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current
    if (v && stream && v.srcObject !== stream) v.srcObject = stream
  })
  const live = look.kind === 'video' ? !!stream?.getVideoTracks().length : !!stream
  // v336: a look tried in the pane, not yet confirmed, or one whose call is still joining: the person's still picture,
  // so her face changes the moment it is picked while the call (and what she is saying) goes on as it was.
  const stillPic = look.kind === 'video' && (!live || look.face !== tavusFace()) ? look.round : undefined
  const small = p.pulse ?? p.size <= 40
  const box = p.size * (small ? 1.35 : 1.1)
  const face = Math.round(p.size * (small ? 0.78 : 0.82))
  // How loud the turn is: her voice's rhythm while she speaks, the candidate's microphone while she listens; while
  // her picture is on its way, a slow beat.
  const voice = useVoiceLevel(p.turn === 'ivy' && p.speaking)
  const mic = useMicLevel(p.turn === 'you' && p.level === undefined)
  const [t, setT] = useState(0)
  // The voice eased: up quickly, down slowly, so the aura breathes with it.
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
  const raw = !live ? 0.25 + 0.25 * Math.sin(t * 1.6) : p.turn === 'ivy' && p.speaking ? voice : p.turn === 'you' ? (p.level ?? mic) : 0
  eased.current += (raw - eased.current) * (raw > eased.current ? 0.35 : 0.08)
  const level = still ? 0 : eased.current
  const spin = (t * (18 + level * 50)) % 360
  // v335 (Aswin: "in voice add the orb"): voice only is the orb, as in the orb versions, moving with her voice.
  if (look.kind === 'voice')
    return (
      <span data-ivy-video={p.turn} data-ivy-look="voice" {...(PICK_IVY ? { 'data-change': 'ivy', title: 'Double-click to change Ivy', onDoubleClick: () => askChange('ivy') } : {})} className={`relative flex shrink-0 items-center justify-center ${PICK_IVY ? 'cursor-pointer' : ''}`} style={{ width: box, height: box }}>
        <OrbBall turn={p.turn} speaking={p.speaking} size={p.size} level={p.level} nod={p.nod} pulse={p.pulse} />
      </span>
    )
  return (
    <span
      data-ivy-video={live ? p.turn : 'waiting'}
      data-ivy-look={look.id}
      // v322 (UX-1356 item 4): in Coding 4 a double click on her opens the faces to change to.
      {...(PICK_IVY ? { 'data-change': 'ivy', title: 'Double-click to change Ivy', onDoubleClick: () => askChange('ivy') } : {})}
      className={`relative flex shrink-0 items-center justify-center ${PICK_IVY ? 'cursor-pointer' : ''}`}
      style={{ width: box, height: box }}
    >
      {!p.quiet && <Aura turn={p.turn} level={level} face={face} small={small} spin={spin} />}
      <span className="relative overflow-hidden rounded-full bg-[var(--tsr-bg-muted)]" style={{ width: face, height: face }}>
        {/* The fade-in is on a wrapper: on the video itself its animation took the place of the zoom (v258). No
            picture-in-picture or cast button over her face (v261: "remove the picture in picture button"). */}
        {stillPic && <img key={look.id} src={stillPic} alt="" draggable={false} className="intro-in absolute inset-0 h-full w-full object-cover" />}
        {live && look.kind === 'video' && !stillPic && (
          <span className="intro-in block h-full w-full">
            <video ref={ref} autoPlay muted playsInline disablePictureInPicture disableRemotePlayback aria-label={p.turn === 'ivy' ? 'Ivy is speaking' : p.turn === 'you' ? 'Ivy is listening' : 'Done'} className="h-full w-full object-cover" style={{ transform: 'scale(1.3) translateY(11%)' }} />
          </span>
        )}
      </span>
    </span>
  )
}

// The aura and its rim (v259), shared by the video and the 3D Ivy (v262): a blurred glow of the turn's colours
// turning round her face, larger and brighter with `level`, and a crisp rim of the same colours at her face's edge.
export function Aura({ turn, level, face, small, spin }: { turn: OrbTurn; level: number; face: number; small: boolean; spin: number }) {
  const colours = AURA[turn]
  const conic = `conic-gradient(from ${spin}deg, ${colours[0]}, ${colours[1]}, ${colours[2]}, ${colours[3]}, ${colours[0]})`
  const glow = face * (1.02 + level * 0.16)
  return (
    <>
        {/* The aura: a blurred glow of the turn's colours turning round her, larger and brighter with the voice. */}
        <span aria-hidden className="absolute left-1/2 top-1/2 rounded-full" style={{ width: glow, height: glow, transform: 'translate(-50%, -50%)', background: conic, filter: `blur(${Math.max(4, face * 0.09)}px)`, opacity: 0.35 + level * 0.6 }} />
        {/* The rim: the same colours, crisp, a hair outside her face. */}
        <span aria-hidden className="absolute left-1/2 top-1/2 rounded-full" style={{ width: face + (small ? 4 : 8), height: face + (small ? 4 : 8), transform: 'translate(-50%, -50%)', background: conic, opacity: 0.55 + level * 0.45 }} />
    </>
  )
}
