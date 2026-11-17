import { useEffect, useRef } from 'react'

// Browser speech to text for the candidate's answers: while Ivy listens, the mic runs through the Web Speech API
// and the words land in the message box, so the candidate can read, fix and send them. Chrome and Edge only;
// elsewhere `supported` is false and the candidate types.
type Rec = {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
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
