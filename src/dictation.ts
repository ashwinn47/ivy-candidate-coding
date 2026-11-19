import { useEffect, useRef, useState } from 'react'

// Browser speech to text for the candidate's answers: while Ivy listens, the mic runs through the Web Speech API
// and the words show in the thread as they come. Chrome and Edge only; elsewhere `supported` is false and
// `useVoiceEnd` tells when the candidate has spoken and stopped.
type Rec = {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
  onstart: (() => void) | null
  onend: (() => void) | null
  onerror: ((e: { error: string }) => void) | null
}
type RecCtor = new () => Rec
const Ctor = (): RecCtor | undefined => (window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: RecCtor }).webkitSpeechRecognition

export const dictationSupported = () => !!Ctor()

// `on` starts and stops the mic. `onText(final, interim)` fires as words arrive: `final` is everything settled so
// far in this session, `interim` the words still being recognised.
export function useDictation(on: boolean, onText: (final: string, interim: string) => void) {
  const cb = useRef(onText)
  cb.current = onText
  useEffect(() => {
    const C = Ctor()
    if (!on || !C) return
    let alive = true
    let final = ''
    const r = new C()
    r.lang = 'en-US'
    r.continuous = true
    r.interimResults = true
    r.onresult = (e) => {
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript
        if (e.results[i].isFinal) final += (final && !final.endsWith(' ') ? ' ' : '') + t.trim()
        else interim += t
      }
      cb.current(final, interim.trim())
    }
    // Chrome stops after a pause; start again until told to stop.
    r.onend = () => {
      if (alive) {
        try {
          r.start()
        } catch {
          /* already starting */
        }
      }
    }
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') alive = false
    }
    try {
      r.start()
    } catch {
      /* no mic */
    }
    return () => {
      alive = false
      r.onend = null
      try {
        r.stop()
      } catch {
        /* already stopped */
      }
    }
  }, [on])
}

// "Ivy" as a way of getting her attention, in place of a raised hand. While `on`, the mic runs through the Web Speech API
// and a settled phrase that starts with her name ("Ivy", "Hey Ivy, how do I run the tests?") calls `onWake` with what
// came after the name (empty when it was only her name). Anything else said is dropped, never kept. The caller turns it
// off while Ivy speaks, so she cannot wake herself; it starts a moment after being turned on for the same reason.
const WAKE = /^(?:(?:hey|hi|hello|okay|ok)[\s,]+)?(?:ivy|ivey|ivie|ivi|evie|eevee|i\.?v\.?)(?![a-z])[\s,.:;!?-]*/i
export type WakeState = 'off' | 'listening' | 'blocked' | 'offline'
export function useWakeWord(on: boolean, onWake: (rest: string) => void): WakeState {
  const cb = useRef(onWake)
  cb.current = onWake
  const [state, setState] = useState<WakeState>('off')
  useEffect(() => {
    const C = Ctor()
    if (!on || !C) return setState('off')
    let alive = true
    let firedAt = 0
    let timer = 0
    const fire = (rest: string) => {
      firedAt = Date.now()
      console.debug('[ivy wake] heard her name', JSON.stringify(rest))
      cb.current(rest)
    }
    const r = new C()
    r.lang = 'en-US'
    r.continuous = true
    // Interim results too, so her name alone is noticed as soon as it is said, not only once the browser decides the
    // sentence is over. A question after her name waits for the settled phrase.
    r.interimResults = true
    r.onstart = () => setState('listening')
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]
        const t = res[0].transcript.trim()
        const m = t.match(WAKE)
        console.debug('[ivy wake]', res.isFinal ? 'final' : 'interim', JSON.stringify(t), m ? '(match)' : '')
        if (!m) continue
        const rest = t.slice(m[0].length).trim()
        window.clearTimeout(timer)
        if (res.isFinal) {
          // The name alone may already have been acted on from the interim result a moment ago.
          if (!(rest === '' && Date.now() - firedAt < 3000)) fire(rest)
        } else if (rest === '') {
          timer = window.setTimeout(() => fire(''), 700)
        }
      }
    }
    r.onend = () => {
      if (!alive) return
      try {
        r.start()
      } catch {
        /* already starting */
      }
    }
    r.onerror = (e) => {
      console.debug('[ivy wake] error', e.error)
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        alive = false
        setState('blocked')
      } else if (e.error === 'network') setState('offline')
    }
    const t = window.setTimeout(() => {
      try {
        r.start()
      } catch {
        /* no mic */
      }
    }, 700)
    return () => {
      alive = false
      window.clearTimeout(t)
      window.clearTimeout(timer)
      r.onend = null
      try {
        r.abort()
      } catch {
        /* already stopped */
      }
      setState('off')
    }
  }, [on])
  return state
}

// Where the browser has no speech to text: listen to the microphone's level instead. Once the candidate has
// spoken for a moment and then been quiet for two seconds, `onEnd` fires once.
export function useVoiceEnd(on: boolean, onEnd: () => void) {
  const cb = useRef(onEnd)
  cb.current = onEnd
  useEffect(() => {
    if (!on || !navigator.mediaDevices?.getUserMedia) return
    let stream: MediaStream | undefined
    let ctx: AudioContext | undefined
    let raf = 0
    let dead = false
    navigator.mediaDevices
      .getUserMedia({ audio: true, video: false })
      .then((m) => {
        if (dead) return m.getTracks().forEach((t) => t.stop())
        stream = m
        ctx = new AudioContext()
        const an = ctx.createAnalyser()
        an.fftSize = 512
        ctx.createMediaStreamSource(m).connect(an)
        const buf = new Float32Array(an.fftSize)
        let voiced = 0
        let quietSince = 0
        let last = performance.now()
        const loop = (t: number) => {
          raf = requestAnimationFrame(loop)
          const dt = t - last
          last = t
          an.getFloatTimeDomainData(buf)
          let sum = 0
          for (const v of buf) sum += v * v
          const loud = Math.sqrt(sum / buf.length) > 0.03
          if (loud) ((voiced += dt), (quietSince = 0))
          else if (voiced > 400) {
            quietSince = quietSince || t
            if (t - quietSince > 2000) (cancelAnimationFrame(raf), cb.current())
          }
        }
        raf = requestAnimationFrame(loop)
      })
      .catch(() => {})
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach((t) => t.stop())
      ctx?.close().catch(() => {})
    }
  }, [on])
}
