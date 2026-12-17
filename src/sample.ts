import { useSyncExternalStore } from 'react'
import type { IvyId } from './ivys'
import { isMuted, isPaused, setDucked } from './speech'

// How each look sounds (v342, Mani on 16 Dec: "repeat the same line in its own voice"): a press on one plays the same
// line in its voice, at once, opening with its name (v344). The clips are the Tavus voices themselves, recorded once from a call with each face
// ("Hi, I'm Raj. This is how I'll sound during your assessment."), as joining a call takes seconds and costs minutes. Voice only
// is her own voice, so it has Mia's. A face with another voice needs its clip recorded again.
const CLIP: Record<IvyId, string> = { ivy: '/ivys/voice/mia.m4a', woman: '/ivys/voice/olivia.m4a', man: '/ivys/voice/raj.m4a', voice: '/ivys/voice/mia.m4a' }
const ready = new Map<string, HTMLAudioElement>()
const clipOf = (id: IvyId) => {
  const url = CLIP[id]
  const a = ready.get(url) ?? Object.assign(new Audio(url), { preload: 'auto' })
  ready.set(url, a)
  return a
}
export const loadSamples = () => (Object.keys(CLIP) as IvyId[]).forEach(clipOf)

// The one playing, as a small store: who draws her shows her speaking, and the microphone is not listened to (it would
// take the clip for an answer).
let on: { id: IvyId; a: HTMLAudioElement } | null = null
const subs = new Set<() => void>()
const set = (v: typeof on) => ((on = v), setDucked(!!v), subs.forEach((f) => f()))
export const useSample = (): IvyId | null =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => on?.id ?? null,
  )
export function stopSample() {
  if (!on) return
  on.a.pause()
  set(null)
}
export function playSample(id: IvyId) {
  stopSample()
  if (isMuted() || isPaused()) return
  const a = clipOf(id)
  const mine = { id, a }
  const end = () => on === mine && set(null)
  a.currentTime = 0
  a.onended = end
  a.onerror = end
  set(mine)
  a.play().catch(end)
}
