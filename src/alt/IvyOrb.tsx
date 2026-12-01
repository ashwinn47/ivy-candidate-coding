import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Orb, type OrbSignal } from 'orb-ui'
import { LOOK } from '../kind'
import { IvyAvatar } from './IvyAvatar'
import { IvyVideo } from './IvyVideo'
import { IvyVrm } from './IvyVrm'
import { IvyPortrait } from './IvyPortrait'

// The orb of the conversation room (v217), drawn by orb-ui (github.com/exprmntl/orb-ui, MIT) in its "cloud" theme
// and fed by Ivy, not by a voice provider (orb-ui's controlled mode). Its colours are the Figma two-colour orb's
// (V8 Interview Rooms, Audio Bi-directional): orange while Ivy speaks, blue while she listens, green at the end.
// While she speaks it moves with her voice; while she listens, with the candidate's microphone. `size` is the
// sphere's width at rest (ORB_LARGE or ORB_SMALL).
export type OrbTurn = 'ivy' | 'you' | 'done'
// The two sizes of the orb, its sphere's width at rest (v227: "i want only 2 size of orbs used 380px and 100px").
// Its place is a tenth larger, for the swell while Ivy speaks (calm preset: up to 1.1).
export const ORB_LARGE = 380
export const ORB_SMALL = 100
// Beside Ivy's line in coding's walkthrough band, in place of her old mark (v235).
export const ORB_MARK = 32
// Beside Ivy's line in coding's walkthrough band since v261 ("increase the height to 2 lines"): as tall as two lines
// of that line (2.375rem each, 76 px); the orb's box is 1.1 times its size at this size, so 69.
export const ORB_TWO_LINES = 69
const ROOM = 1.1
// While the candidate talks the sphere pulses with their voice (down to 0.8 across at the loudest) and its
// surface flows faster, quick to rise and fall, so it is plain that they are heard (v228: "show some movement in
// blue orb to show user audio is being detected"). The calm preset's own is too slight to see. No grow-in
// entrance: a new orb is simply there (v227).
// v248 (Mani on 1 Dec: "the ball could be bouncing a little different, more interactive"): it answers a voice
// sooner (exponent 0.65, was 0.8) and its surface flows faster with it (1.8, was 1.4); the size it may reach is
// the same, so nothing round it moves.
const LISTEN_MOTION = { entranceHoldMs: 0, entranceGrowMs: 0, entranceSettleMs: 0, responseExponent: 0.65, activityRiseMs: 50, activityFallMs: 200, listeningSpeedRange: 1.8 }
// The large orb where its screen is tall enough for it with nothing scrolling and 24 clear over the set-up's
// row of checks, and wide enough (600 and up: a phone has the small one); the small one otherwise. Measured on
// the screen itself, not the window (v231): the presenter's strip, when it is open, takes 44 of the window.
// `minHeight`: the set-up's page 800, the room under its bar 736, so the two agree and one runs into the other.
export function useOrbSize(ref: RefObject<HTMLElement | null>, minHeight: number) {
  const [size, setSize] = useState(() => (window.innerHeight >= minHeight && window.innerWidth >= 600 ? ORB_LARGE : ORB_SMALL))
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => setSize(el.clientHeight >= minHeight && el.clientWidth >= 600 ? ORB_LARGE : ORB_SMALL)
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, minHeight])
  return size
}

// The Figma gradients, as orb-ui's cloud colours (deep, the two halves, the light on top).
const PALETTE: Record<OrbTurn, { deepColor: string; upperColor: string; lowerColor: string; highlightColor: string; launchColor: string; spinnerColor: string }> = {
  ivy: { deepColor: '#f87171', upperColor: '#fca5a5', lowerColor: '#fef08a', highlightColor: '#fefce8', launchColor: '#f87171', spinnerColor: '#fb923c' },
  you: { deepColor: '#818cf8', upperColor: '#93c5fd', lowerColor: '#d8b4fe', highlightColor: '#eff6ff', launchColor: '#818cf8', spinnerColor: '#93c5fd' },
  done: { deepColor: '#86efac', upperColor: '#bbf7d0', lowerColor: '#fef08a', highlightColor: '#f0fdf4', launchColor: '#86efac', spinnerColor: '#bbf7d0' },
}

// `level`: the candidate's level from elsewhere (the set-up has its own microphone check, v221), instead of opening
// the microphone here. `nod`: a number that changes each time Ivy takes in more of what the candidate says; each
// change swells the orb for a moment, a nod that she is following (v225).
type IvyProps = { turn: OrbTurn; speaking: boolean; size: number; level?: number; nod?: number; pulse?: boolean }
// Ivy wherever she shows: the orb, or her avatar in the avatar versions (v254), in the same box at the same sizes.
export function IvyOrb(p: IvyProps) {
  return LOOK === 'portrait' ? <IvyPortrait {...p} /> : LOOK === 'vrm' ? <IvyVrm {...p} /> : LOOK === 'video' ? <IvyVideo {...p} /> : LOOK === 'avatar' ? <IvyAvatar {...p} /> : <OrbBall {...p} />
}
export function OrbBall({ turn, speaking, size, level, nod, pulse }: IvyProps) {
  const own = useMicLevel(turn === 'you' && level === undefined)
  const nodding = useNod(nod)
  const mic = Math.max(level ?? own, nodding)
  const voice = useVoiceLevel(turn === 'ivy' && speaking)
  // A small orb (the 32 beside her line and in the chat) pulses further, or its swell would be too slight to see
  // (v236: "the orb here needs to pulse when ivy is speaking or candidate is speaking"): up to 1.35 while she
  // speaks, down to 0.7 with the candidate's voice. Its place is as large as the swell, so nothing is cut off.
  // `pulse`: the stronger swell for a larger orb too (Coding 2's panel, v243).
  const small = pulse ?? size <= 40
  const room = small ? 1.35 : ROOM
  // While Ivy is quiet it rests (listening, with no level): orb-ui's "thinking" shrinks and fades the sphere.
  const signal: OrbSignal = turn === 'ivy' && speaking ? { state: 'speaking', outputVolume: voice } : { state: 'listening', inputVolume: turn === 'you' ? mic : 0 }
  // orb-ui's cloud sizes its sphere from its own box as drawn on screen when it starts, and does not redraw on a
  // new size (v226: the set-up's orb stayed large in its small place); scaling it with a transform counts twice
  // (v227). So it is drawn at its real size, and made afresh when the size changes (`key`), with its grow-in
  // entrance off so the new one is simply there. There are only two sizes.
  return (
    <span className="relative block shrink-0" style={{ width: size * room, height: size * room }}>
      <span key={size} className="absolute inset-0">
        <Orb
          signal={signal}
          size={Math.round(size * room)}
          interactive={false}
          aria-label={turn === 'ivy' ? 'Ivy is speaking' : turn === 'you' ? 'Ivy is listening' : 'Done'}
          theme={{ name: 'cloud', preset: 'calm', appearance: PALETTE[turn], geometry: { diameterRatio: 1 / room, listeningMinScale: small ? 0.7 : 0.8, speakingMaxScale: small ? 1.35 : 1.1 }, motion: LISTEN_MOTION }}
        />
      </span>
    </span>
  )
}

// A short swell (0.7, falling back over 250 ms) each time `nod` changes.
export function useNod(nod: number | undefined) {
  const [v, setV] = useState(0)
  const first = useRef(true)
  useEffect(() => {
    if (first.current || nod === undefined) return void (first.current = false)
    setV(0.7)
    const a = window.setTimeout(() => setV(0.35), 120)
    const b = window.setTimeout(() => setV(0), 250)
    return () => (window.clearTimeout(a), window.clearTimeout(b))
  }, [nod])
  return v
}

// How loud the candidate is, 0 to 1, from the microphone (a level only; nothing is recorded here).
export function useMicLevel(on: boolean) {
  const [level, setLevel] = useState(0)
  useEffect(() => {
    if (!on || !navigator.mediaDevices?.getUserMedia) return
    let stream: MediaStream | null = null
    let ctx: AudioContext | null = null
    let raf = 0
    let live = true
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((s) => {
        if (!live) return s.getTracks().forEach((t) => t.stop())
        stream = s
        ctx = new AudioContext()
        const an = ctx.createAnalyser()
        an.fftSize = 512
        ctx.createMediaStreamSource(s).connect(an)
        const buf = new Uint8Array(an.fftSize)
        let last = 0
        const tick = (t: number) => {
          raf = requestAnimationFrame(tick)
          if (t - last < 33) return
          last = t
          an.getByteTimeDomainData(buf)
          let sum = 0
          for (const v of buf) sum += ((v - 128) / 128) ** 2
          // Speech is quiet in RMS terms (about 0.02 to 0.15): below a small gate it is silence, above it the
          // level rises fast, so the orb clearly answers the voice (v228).
          const rms = Math.sqrt(sum / buf.length)
          setLevel(rms < 0.012 ? 0 : Math.min(1, (rms - 0.012) * 12))
        }
        raf = requestAnimationFrame(tick)
      })
      .catch(() => setLevel(0))
    return () => {
      live = false
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach((t) => t.stop())
      void ctx?.close()
      setLevel(0)
    }
  }, [on])
  return level
}

// Ivy's voice has no level the page can read (the browser voice gives none), so the orb follows the rhythm of
// speech instead: syllable-fast rises and falls under a slower phrase swell.
export function useVoiceLevel(on: boolean) {
  const [level, setLevel] = useState(0)
  const seed = useRef(Math.random() * 10)
  useEffect(() => {
    if (!on) return setLevel(0)
    let raf = 0
    let last = 0
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick)
      if (t - last < 33) return
      last = t
      const s = t / 1000 + seed.current
      // v248: a wider swing, from near rest between syllables to full on a stressed one, so it bounces with her.
      const syllable = Math.abs(Math.sin(s * 7.3)) * 0.6 + Math.abs(Math.sin(s * 11.1)) * 0.4
      const phrase = 0.55 + 0.45 * Math.sin(s * 1.7)
      setLevel(Math.min(1, 0.08 + syllable ** 1.4 * phrase * 1.05))
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [on])
  return level
}
