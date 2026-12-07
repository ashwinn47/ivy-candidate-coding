import Daily, { type DailyCall } from '@daily-co/daily-js'
import { api } from './api'
import { TAVUS_FACE } from './kind'
import { PICK_IVY, readIvy } from './ivys'

// Ivy as a live Tavus video (v255: "whole session"). The dev server starts a conversation with the stock "Ivy" face
// on an echo PAL (/api/tavus/start): she says only what this page sends her, in Tavus's own voice and lip-sync; no
// Tavus model talks for her, so the script, her reactions and the speech to text stay the app's. The page joins the
// call through Daily, receive-only (the candidate's camera and microphone are not sent to Tavus), plays her voice
// through one hidden audio element, and hands her picture to whatever shows Ivy (IvyVideo). Lines go as
// `conversation.echo` app messages; `conversation.started_speaking` and `stopped_speaking` say when she starts and
// ends each one. The call is ended when the page goes, so it stops costing minutes.
let call: DailyCall | null = null
let convId = ''
let ready: Promise<boolean> | null = null
let stream: MediaStream | null = null
let audio: HTMLAudioElement | null = null
const watchers = new Set<() => void>()
const tell = () => watchers.forEach((w) => w())
// The face she wears: Coding 4's, or since v322 the one the candidate chose (src/ivys.ts).
let face: string | null = PICK_IVY ? readIvy().face : TAVUS_FACE
export const tavusFace = () => face
// Before the call starts: the face it starts with.
export function setTavusFace(id: string) {
  face = id
}
// Her picture and voice, once they have arrived (null before).
export const tavusStream = () => stream
export const onTavus = (fn: () => void) => (watchers.add(fn), () => void watchers.delete(fn))

// What she is doing: the line in hand waits on these.
type Speech = { started: () => void; stopped: (interrupted: boolean) => void }
let current: Speech | null = null
const isPal = (role: unknown) => role === 'pal' || role === 'replica'

export function startTavus(): Promise<boolean> {
  if (ready) return ready
  ready = (async () => {
    // Plain text, so the Storybook site needs no preflight (v269).
    const r = await fetch(api('/api/tavus/start'), { method: 'POST', headers: { 'content-type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(face ? { face } : {}) })
    if (!r.ok) return false
    const j = (await r.json()) as { id?: string; url?: string }
    if (!j.id || !j.url) return false
    convId = j.id
    const c = Daily.createCallObject({ audioSource: false, videoSource: false, subscribeToTracksAutomatically: true })
    call = c
    c.on('track-started', (e) => {
      if (!e?.participant || e.participant.local || !e.track) return
      const tracks = [...(stream?.getTracks().filter((t) => t.kind !== e.track.kind) ?? []), e.track]
      stream = new MediaStream(tracks)
      if (e.track.kind === 'audio') {
        if (!audio) {
          audio = Object.assign(document.createElement('audio'), { autoplay: true })
          audio.setAttribute('data-tavus-audio', '')
          document.body.appendChild(audio)
        }
        audio.srcObject = new MediaStream([e.track])
        void audio.play().catch(() => {})
      }
      tell()
    })
    c.on('app-message', (e) => {
      const m = e?.data as { event_type?: string; properties?: { role?: string; interrupted?: boolean } } | undefined
      if (!m || !isPal(m.properties?.role)) return
      if (m.event_type === 'conversation.started_speaking') current?.started()
      if (m.event_type === 'conversation.stopped_speaking') current?.stopped(!!m.properties?.interrupted)
    })
    await c.join({ url: j.url, startVideoOff: true, startAudioOff: true })
    window.addEventListener('pagehide', endTavus)
    // Ready once her picture is in (it takes a few seconds for her to join), or after 25 seconds without it.
    await new Promise<void>((res) => {
      const t0 = Date.now()
      const check = () => (stream?.getVideoTracks().length || Date.now() - t0 > 25000 ? res() : window.setTimeout(check, 250))
      check()
    })
    return !!stream?.getVideoTracks().length
  })().catch(() => false)
  return ready
}

export function setTavusVolume(v: number) {
  if (audio) audio.volume = v
}

const send = (event_type: string, properties?: Record<string, unknown>) =>
  call?.sendAppMessage({ message_type: 'conversation', event_type, conversation_id: convId, ...(properties ? { properties } : {}) }, '*')

// She says a line. `onStart` when her voice starts, then resolves when it ends (true if cut short). A line she never
// starts, or never reports ending, counts as said after its reading time twice over, so nothing waits for ever.
export function tavusSay(text: string, readingMs: number, onStart: () => void): Promise<boolean> {
  return new Promise((resolve) => {
    let done = false
    const finish = (cut: boolean) => {
      if (done) return
      done = true
      window.clearTimeout(guard)
      if (current === me) current = null
      resolve(cut)
    }
    const me: Speech = { started: () => onStart(), stopped: (interrupted) => finish(interrupted) }
    current = me
    const guard = window.setTimeout(() => finish(false), readingMs * 2 + 6000)
    send('conversation.echo', { modality: 'text', text, done: true })
  })
}
// Cut her short (the candidate started talking, or the line was stopped).
export function tavusInterrupt() {
  if (!call) return
  send('conversation.interrupt')
  current?.stopped(true)
}

// A new face mid-session (v322, double-click Ivy): the call with the old face ends and one with the new face starts.
// Her picture goes blank while the new one joins (a few seconds). Resolves true once the new face is in.
export async function switchTavusFace(id: string): Promise<boolean> {
  face = id
  if (!ready) return startTavus()
  const old = call
  current?.stopped(true)
  endTavus()
  call = null
  ready = null
  stream = null
  tell()
  try {
    await old?.leave()
    await old?.destroy()
  } catch {
    // Already gone.
  }
  return startTavus()
}

export function endTavus() {
  if (!convId) return
  const id = convId
  convId = ''
  try {
    navigator.sendBeacon(api('/api/tavus/end'), JSON.stringify({ id }))
  } catch {
    void fetch(api('/api/tavus/end'), { method: 'POST', body: JSON.stringify({ id }), keepalive: true }).catch(() => {})
  }
  void call?.leave().catch(() => {})
}
