import { useEffect, useRef, useState } from 'react'
import { Orb, type OrbSignal } from 'orb-ui'

// The orb of the conversation room (v217), drawn by orb-ui (github.com/exprmntl/orb-ui, MIT) in its "cloud" theme
// and fed by Ivy, not by a voice provider (orb-ui's controlled mode). Its colours are the Figma two-colour orb's
// (V8 Interview Rooms, Audio Bi-directional): orange while Ivy speaks, blue while she listens, green at the end.
// While she speaks it moves with her voice; while she listens, with the candidate's microphone. `size` is the
// Figma orb's box (500); the sphere is about three quarters of it, as there (cloud's own default is half).
export type OrbTurn = 'ivy' | 'you' | 'done'
const BASE = 500

// The Figma gradients, as orb-ui's cloud colours (deep, the two halves, the light on top).
const PALETTE: Record<OrbTurn, { deepColor: string; upperColor: string; lowerColor: string; highlightColor: string; launchColor: string; spinnerColor: string }> = {
  ivy: { deepColor: '#f87171', upperColor: '#fca5a5', lowerColor: '#fef08a', highlightColor: '#fefce8', launchColor: '#f87171', spinnerColor: '#fb923c' },
  you: { deepColor: '#818cf8', upperColor: '#93c5fd', lowerColor: '#d8b4fe', highlightColor: '#eff6ff', launchColor: '#818cf8', spinnerColor: '#93c5fd' },
  done: { deepColor: '#86efac', upperColor: '#bbf7d0', lowerColor: '#fef08a', highlightColor: '#f0fdf4', launchColor: '#86efac', spinnerColor: '#bbf7d0' },
}

// `level`: the candidate's level from elsewhere (the set-up has its own microphone check, v221), instead of opening
// the microphone here. `nod`: a number that changes each time Ivy takes in more of what the candidate says; each
// change swells the orb for a moment, a nod that she is following (v225).
export function IvyOrb({ turn, speaking, size, level, nod }: { turn: OrbTurn; speaking: boolean; size: number; level?: number; nod?: number }) {
  const own = useMicLevel(turn === 'you' && level === undefined)
  const nodding = useNod(nod)
  const mic = Math.max(level ?? own, nodding)
  const voice = useVoiceLevel(turn === 'ivy' && speaking)
  const signal: OrbSignal = turn === 'ivy' ? { state: speaking ? 'speaking' : 'thinking', outputVolume: voice } : { state: 'listening', inputVolume: turn === 'you' ? mic : 0 }
  // Drawn once at 500 and scaled to `size`: orb-ui's cloud draws its sphere at the size it starts with and does
  // not redraw when the size changes (v226: the set-up's orb stayed large in its small place beside the line).
  // Scaled, a new size is only a transform (the set-up plays the move itself).
  return (
    <span className="relative block shrink-0" style={{ width: size, height: size }}>
      <span className="absolute left-0 top-0 origin-top-left" style={{ width: BASE, height: BASE, transform: `scale(${size / BASE})` }}>
        <Orb
          signal={signal}
          size={BASE}
          interactive={false}
          aria-label={turn === 'ivy' ? 'Ivy is speaking' : turn === 'you' ? 'Ivy is listening' : 'Done'}
          theme={{ name: 'cloud', preset: 'calm', appearance: PALETTE[turn], geometry: { diameterRatio: 0.66 } }}
        />
      </span>
    </span>
  )
}

// A short swell (0.7, falling back over 250 ms) each time `nod` changes.
function useNod(nod: number | undefined) {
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
function useMicLevel(on: boolean) {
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
          setLevel(Math.min(1, Math.sqrt(sum / buf.length) * 4))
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
function useVoiceLevel(on: boolean) {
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
      const syllable = Math.abs(Math.sin(s * 7.3)) * 0.6 + Math.abs(Math.sin(s * 11.1)) * 0.4
      const phrase = 0.55 + 0.45 * Math.sin(s * 1.7)
      setLevel(Math.min(1, 0.15 + syllable * phrase * 0.75))
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [on])
  return level
}
