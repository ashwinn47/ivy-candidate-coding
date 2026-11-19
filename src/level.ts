import { useEffect, useRef, useState } from 'react'

// Whether the candidate is speaking, from the level of their own microphone, so their tile and the chat can show it the way a
// real call does. Nothing is recorded or sent anywhere: the level is read and dropped.
//
// It opens its own stream on the microphone (the permission is already granted by the lobby; the call and the speech engine
// read the mic separately). `gate` is how loud counts as speech; raise it while Ivy is speaking so the sound of her coming
// out of the speakers, which the browser mostly cancels, does not light the candidate up.
export function useMicSpeaking(on: boolean, gate = 0.03): boolean {
  const [speaking, setSpeaking] = useState(false)
  const gateRef = useRef(gate)
  gateRef.current = gate
  useEffect(() => {
    if (!on || !navigator.mediaDevices?.getUserMedia) return
    let stream: MediaStream | undefined
    let ctx: AudioContext | undefined
    let raf = 0
    let dead = false
    navigator.mediaDevices
      .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false })
      .then((m) => {
        if (dead) return m.getTracks().forEach((t) => t.stop())
        stream = m
        ctx = new AudioContext()
        const an = ctx.createAnalyser()
        an.fftSize = 512
        ctx.createMediaStreamSource(m).connect(an)
        const buf = new Float32Array(an.fftSize)
        let loudSince = 0
        let lastLoud = 0
        let now = false
        const loop = (t: number) => {
          raf = requestAnimationFrame(loop)
          an.getFloatTimeDomainData(buf)
          let sum = 0
          for (const v of buf) sum += v * v
          if (Math.sqrt(sum / buf.length) > gateRef.current) {
            loudSince ||= t
            lastLoud = t
            // A moment of sound, not a click or a cough, before they count as speaking.
            if (!now && t - loudSince > 150) setSpeaking((now = true))
          } else {
            loudSince = 0
            // And a moment of quiet before they stop, so the gaps between words do not flicker.
            if (now && t - lastLoud > 600) setSpeaking((now = false))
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
      setSpeaking(false)
    }
  }, [on])
  return on && speaking
}
