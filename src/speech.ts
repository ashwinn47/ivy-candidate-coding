import { api } from './api'
import { LOOK } from './kind'
import { setTavusVolume, startTavus, tavusInterrupt, tavusSay } from './tavus'
// Ivy's voice: ElevenLabs through /api/tts, which keeps the API key on the dev server.
// Without a key, or if a call fails, the browser's own voice speaks. Her words are typed as she says them: a word
// shows at the moment she starts it. With an ElevenLabs clip the moments are the engine's own timings; otherwise
// they are worked out from the words and stretched over the clip, or over the text's reading time.
// v250: "Jessica", a warm, bright, conversational voice, in place of "Sarah" (EXAVITQu4vr4xnSDxMaL), whose calm
// read-aloud manner sounded like an agent.
// v296: in the anime version she speaks in "Laura", a brighter, younger stock voice, to suit her drawn face.
const VOICE = LOOK === 'anime' ? 'FGY2WhTYpPnrIDTdsKH5' : 'cgSgspJ2msm6clMCkdW9' // ElevenLabs "Laura" or "Jessica"
let audio: HTMLAudioElement | null = null
let turn = 0
let elevenOff = false
// A clip and when each word starts in it. `at` is in seconds; null when the engine gave no timings.
type Clip = { url: string; marks: Mark[] | null }
// A word of the line: `upto` is where it ends in the text, `at` when she starts saying it.
type Mark = { upto: number; at: number }
const clips = new Map<string, Promise<Clip | null>>()
// Cues for the voice in square brackets (v251, ElevenLabs v3: "[laughs softly]", "[excited]", "[warmly]"): the voice
// performs them, they are never shown, and the browser voice leaves them out. `plain` is the line as shown.
const CUE = /\[[^\]]*\]\s*/g
export const plain = (text: string) => text.replace(CUE, '').replace(/\s{2,}/g, ' ').trim()

// When each word starts, from the engine's timing of every character. Words are matched by their order, so a
// character the engine wrote differently does not matter; if the word counts differ the timings are not used.
// `text` is the line as sent (with any cues); the marks are for the line as shown (without them): the engine times
// the cues as words too, so their words are left out before the rest are matched to the shown words.
function timedMarks(text: string, chars: unknown, starts: unknown): Mark[] | null {
  if (!Array.isArray(chars) || !Array.isArray(starts) || chars.length !== starts.length) return null
  const at: number[] = []
  let inWord = false
  chars.forEach((c, i) => {
    const gap = typeof c !== 'string' || !c.trim()
    if (!gap && !inWord) at.push(Number(starts[i]) || 0)
    inWord = !gap
  })
  const sent = [...text.matchAll(/\S+/g)]
  if (at.length !== sent.length) return null
  const cues = [...text.matchAll(CUE)].map((m) => [m.index, m.index + m[0].trimEnd().length])
  const kept = at.filter((_, i) => !cues.some(([a, b]) => sent[i].index! < b && sent[i].index! + sent[i][0].length > a))
  const ends = [...plain(text).matchAll(/\S+/g)].map((m) => m.index + m[0].length)
  return ends.length && kept.length === ends.length ? ends.map((upto, i) => ({ upto, at: kept[i] })) : null
}
// Without timings: each word takes time by its length, and she rests after a comma and longer after a full stop.
// `at` here is the share of the whole line (0 to 1) that has gone by when the word starts.
function guessMarks(text: string): Mark[] {
  const words = [...text.matchAll(/\S+/g)]
  let sum = 0
  const marks = words.map((m) => {
    const at = sum
    sum += m[0].length + 1 + (/[.!?…]["')\]]*$/.test(m[0]) ? 9 : /[,;:]$/.test(m[0]) ? 4 : 0)
    return { upto: m.index + m[0].length, at }
  })
  return marks.map((m) => ({ ...m, at: m.at / (sum || 1) }))
}
// How much of the line shows at a moment: up to the end of the last word she has started.
const shownAt = (marks: Mark[], t: number) => {
  let upto = 0
  for (const m of marks) {
    if (m.at > t) break
    upto = m.upto
  }
  return upto
}

const readingMs = (text: string) => Math.max(1400, (text.split(/\s+/).length / 2.7) * 1000 + 500)

function pickVoice(): SpeechSynthesisVoice | undefined {
  const vs = window.speechSynthesis?.getVoices() ?? []
  for (const w of ['Samantha', 'Karen', 'Moira', 'Google UK English Female', 'Microsoft Aria', 'Google US English']) {
    const v = vs.find((x) => x.name.includes(w))
    if (v) return v
  }
  return vs.find((v) => v.lang.startsWith('en'))
}

// Fetches a clip once per line; the next line is asked for while this one plays.
// v252 ("I'm still getting the browser voice"): the ElevenLabs plan allows three requests at a time, and the coding
// version asked for some forty lines at once; the refused ones turned ElevenLabs off for the whole visit. Now at
// most two are made at a time, the line about to be said goes ahead of lines fetched early, and "too many at once"
// (429) is waited out and tried again instead of counting as ElevenLabs being off.
const AT_ONCE = 2
let running = 0
const queue: { text: string; go: () => void }[] = []
const pump = () => {
  while (running < AT_ONCE && queue.length) {
    running++
    queue.shift()!.go()
  }
}
const slot = (text: string, urgent: boolean) =>
  new Promise<() => void>((res) => {
    const job = { text, go: () => res(() => ((running = Math.max(0, running - 1)), pump())) }
    if (urgent) queue.unshift(job)
    else queue.push(job)
    pump()
  })
async function fetchClip(text: string, urgent: boolean, voice = VOICE): Promise<Clip | null> {
  for (let tryNo = 0; tryNo < 5 && !elevenOff; tryNo++) {
    const done = await slot(text, urgent || tryNo > 0)
    let r: Response
    try {
      // Sent as plain text (v269): from the Storybook site a JSON post would need a preflight the server's host refuses.
      r = await fetch(api('/api/tts'), { method: 'POST', headers: { 'content-type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ text, voiceId: voice }) })
    } catch {
      done()
      return null
    }
    if (r.status === 429) {
      done()
      await new Promise((w) => window.setTimeout(w, 500 * 2 ** tryNo))
      continue
    }
    try {
      // No engine, or the engine refuses (out of credits, bad key): stop asking and use the browser voice.
      if (r.status === 503 || r.status === 502) elevenOff = true
      if (!r.ok) return null
      // ElevenLabs answers with the sound and the time of every character; Azure with the sound alone.
      if ((r.headers.get('content-type') ?? '').includes('json')) {
        const j = (await r.json()) as { audio?: string; chars?: unknown; starts?: unknown }
        if (!j.audio) return null
        const bytes = Uint8Array.from(atob(j.audio), (c) => c.charCodeAt(0))
        return { url: URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' })), marks: timedMarks(text, j.chars, j.starts) }
      }
      return { url: URL.createObjectURL(await r.blob()), marks: null }
    } catch {
      return null
    } finally {
      done()
    }
  }
  return null
}
// `urgent`: she is about to say it; it goes ahead of lines fetched early, and a queued early fetch is moved up.
function clip(text: string, urgent = false): Promise<Clip | null> {
  if (elevenOff) return Promise.resolve(null)
  const got = clips.get(text)
  if (got) {
    const i = queue.findIndex((j) => j.text === text)
    if (urgent && i > 0) queue.unshift(...queue.splice(i, 1))
    return got
  }
  const p = fetchClip(text, urgent).then((c) => {
    // A line that could not be had is asked for again the next time, unless ElevenLabs is off.
    if (!c) clips.delete(text)
    return c
  })
  clips.set(text, p)
  return p
}
export const prefetch = (text: string) => void clip(text)

// One line in another voice (v296, the anime version's avatars: each says one line in its own stock voice when it
// is picked). Not Ivy's turn: no captions, nothing to cut short. Muted, or with no engine, it is skipped quietly,
// so the session goes on as it would.
export async function speakAs(voiced: string, voiceId: string): Promise<void> {
  if (muted || elevenOff) return
  const c = await fetchClip(voiced, true, voiceId)
  if (!c || muted) return
  await new Promise<void>((resolve) => {
    const a = new Audio(c.url)
    const end = () => resolve()
    a.onended = end
    a.onerror = end
    a.play().catch(end)
  })
}
// Fetch the first line alone; only if the engine answers, fetch the rest. A refused engine is asked once.
export async function prefetchAll(lines: string[]) {
  // With Ivy on video (v255) Tavus speaks her lines; no ElevenLabs clips are made ahead.
  if (LOOK === 'video') return
  if (!lines.length) return
  const first = await clip(lines[0])
  if (first) lines.slice(1).forEach(prefetch)
}

// Whether ElevenLabs is set up on the server; asked once before any clip is fetched.
export async function elevenReady(): Promise<boolean> {
  try {
    const r = await fetch(api('/api/tts'))
    const ok = r.ok && (await r.json()).ready === true
    if (!ok) elevenOff = true
    return ok
  } catch {
    elevenOff = true
    return false
  }
}

// Mute keeps the pacing and captions but no sound: the clip plays silent, the browser voice is not started.
// v270 ("keep the ivy audio on until muted on v toggle"): she speaks from the start everywhere; in the prototype the
// mute control in the presenter's strip (v) silences her, and turns her back on. (Until v269 the prototype started
// her muted on every load.)
let muted = false
export function setMuted(v: boolean) {
  muted = v
  setTavusVolume(v ? 0 : 1)
  if (audio) audio.volume = v ? 0 : 1
  if (v) window.speechSynthesis?.cancel()
}
export const isMuted = () => muted

// Pause holds Ivy where she is: the clip or the browser voice stops mid-line, captions stay put, and every
// wait() in the script stands still. Resume carries on from the same word.
let paused = false
let pausedAt = 0
let pausedTotal = 0
let resumers: (() => void)[] = []
// The line the browser voice is on, if any: how to cut it and how to pick it up again.
let hold: { pause: () => void; resume: () => void } | null = null
// A clock that does not move while paused; all pacing reads this one.
const tick = () => (paused ? pausedAt : performance.now()) - pausedTotal
const whenRunning = () => (paused ? new Promise<void>((r) => resumers.push(r)) : Promise.resolve())
export function setPaused(v: boolean) {
  if (v === paused) return
  if (v) {
    pausedAt = performance.now()
    paused = true
    audio?.pause()
    hold?.pause()
    setTavusVolume(0)
  } else {
    pausedTotal += performance.now() - pausedAt
    paused = false
    hold?.resume()
    setTavusVolume(muted ? 0 : 1)
    audio?.play().catch(() => {})
    resumers.splice(0).forEach((r) => r())
  }
}
export const isPaused = () => paused

// The candidate can cut Ivy short (v248, Mani on 1 Dec: "it needs to pause, it can't keep saying its stuff when
// [the candidate] starts talking"; this reverses Aswin's earlier "don't let the user stop any response"). While
// she speaks the microphone's level is watched, with the browser's echo cancelling taking her own voice out; a
// voice held for 400 ms stops her line where it is, and speak() ends with 'cut' instead of 'done'. The first half
// second of a line is not watched, nor a paused line. The played candidate (demo) turns this off.
let bargeOn = true
export const setBargeIn = (v: boolean) => void (bargeOn = v)
let mic: Promise<MediaStream | null> | null = null
// One microphone stream for this, opened the first time it is needed, and only once the page already has the
// microphone (so it never asks for it before the set-up does).
function bargeMic(): Promise<MediaStream | null> {
  if (mic) return mic
  const p = (async () => {
    try {
      const st = await navigator.permissions?.query({ name: 'microphone' as PermissionName })
      if (st && st.state !== 'granted') return null
      return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
    } catch {
      return null
    }
  })()
  mic = p
  void p.then((s) => !s && mic === p && (mic = null))
  return p
}
function watchVoice(mine: number, onVoice: () => void): () => void {
  if (!bargeOn || !navigator.mediaDevices?.getUserMedia) return () => {}
  let dead = false
  let raf = 0
  let ctx: AudioContext | null = null
  void bargeMic().then((s) => {
    if (dead || !s || mine !== turn) return
    ctx = new AudioContext()
    const an = ctx.createAnalyser()
    an.fftSize = 512
    ctx.createMediaStreamSource(s).connect(an)
    const buf = new Float32Array(an.fftSize)
    const t0 = performance.now()
    let last = t0
    let voiced = 0
    const loop = (t: number) => {
      if (dead) return
      raf = requestAnimationFrame(loop)
      const dt = t - last
      last = t
      if (paused || t - t0 < 500) return
      an.getFloatTimeDomainData(buf)
      let sum = 0
      for (const v of buf) sum += v * v
      voiced = Math.sqrt(sum / buf.length) > 0.045 ? voiced + dt : Math.max(0, voiced - dt / 2)
      if (voiced > 400) ((dead = true), cancelAnimationFrame(raf), onVoice())
    }
    raf = requestAnimationFrame(loop)
  })
  return () => {
    dead = true
    cancelAnimationFrame(raf)
    void ctx?.close().catch(() => {})
  }
}

// `voiced` may hold cues; `onWord` counts in the line as shown (plain).
// v255: with Ivy on video, a line goes to Tavus (her own voice and lips); if the video cannot be had, the voice
// below speaks it, and does from then on.
let tavusOff = false
export function speak(voiced: string, onWord?: (upto: number) => void): Promise<'done' | 'cut'> {
  stopSpeaking()
  const mine = ++turn
  if (LOOK === 'video' && !tavusOff)
    return startTavus().then((ok) => {
      if (mine !== turn) return 'done' as const
      if (ok) return viaTavus(voiced, onWord, mine)
      tavusOff = true
      return speakHere(voiced, onWord, mine)
    })
  return speakHere(voiced, onWord, mine)
}

// A line said by Ivy on video: sent to Tavus; the words show from the moment her voice starts, paced over the line's
// reading time, and the line is whole when she reports the end. The candidate's voice cuts her short as it does
// the other voice; a new line or stopSpeaking() stops her too. Pausing silences her and holds the words.
function viaTavus(voiced: string, onWord: ((upto: number) => void) | undefined, mine: number): Promise<'done' | 'cut'> {
  const text = plain(voiced)
  const reading = readingMs(text)
  const guess = guessMarks(text)
  return new Promise((resolve) => {
    let done = false
    let cut = false
    let raf = 0
    let t0 = 0
    let last = -1
    setTavusVolume(muted || paused ? 0 : 1)
    const unwatch = watchVoice(mine, () => {
      if (done || mine !== turn) return
      cut = true
      tavusInterrupt()
    })
    const step = () => {
      if (done) return
      if (mine !== turn) return void tavusInterrupt()
      if (t0) {
        const upto = shownAt(guess, Math.min(0.97, (tick() - t0) / Math.max(1, reading - 400)))
        if (upto !== last) ((last = upto), onWord?.(upto))
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    void tavusSay(text, reading, () => (t0 = tick())).then((interrupted) => {
      done = true
      cancelAnimationFrame(raf)
      unwatch()
      if (!cut && !interrupted) onWord?.(text.length)
      resolve(cut ? 'cut' : 'done')
    })
  })
}

function speakHere(voiced: string, onWord: ((upto: number) => void) | undefined, mine: number): Promise<'done' | 'cut'> {
  const text = plain(voiced)
  return new Promise((resolve) => {
    let done = false
    let raf = 0
    let fellBack = false
    let cut = false
    const unwatch = watchVoice(mine, () => {
      if (done || mine !== turn) return
      cut = true
      stopSpeaking()
    })
    const finish = () => {
      if (done) return
      done = true
      cancelAnimationFrame(raf)
      unwatch()
      // A cut line keeps what was said so far on screen; the rest of it was never said.
      if (!cut) onWord?.(text.length)
      resolve(cut ? 'cut' : 'done')
    }
    // The words follow the clip itself: a word shows when the clip reaches the moment she starts it, so a stall in
    // playback holds the text and nothing runs ahead of the voice. Nothing shows before her first word.
    const guess = guessMarks(text)
    let timed: Mark[] | null = null
    let last = -1
    const show = (upto: number) => {
      if (upto === last) return
      last = upto
      onWord?.(upto)
    }
    const followAudio = () => {
      const a = audio
      if (mine !== turn) return finish()
      if (!a || done) return
      // A frame's head start, so the word is on screen as its first sound is heard.
      const t = a.currentTime + 0.05
      show(timed ? shownAt(timed, t) : a.duration ? shownAt(guess, t / a.duration) : 0)
      raf = requestAnimationFrame(followAudio)
    }
    // No clip, or it could not play: the browser voice, with captions on reading time. Runs once at most.
    const browser = () => {
      if (fellBack || done) return
      fellBack = true
      cancelAnimationFrame(raf)
      if (audio) {
        audio.pause()
        audio = null
      }
      const total = readingMs(text)
      const t0 = tick()
      let spoken = !window.speechSynthesis || muted
      let shown = 0
      let current: SpeechSynthesisUtterance | null = null
      const synth = window.speechSynthesis
      // The browser voice cannot be trusted to pause, so a pause cuts the utterance and a resume speaks the
      // rest of the line from the word the caption stopped on.
      const utter = (from: number) => {
        if (!synth || muted) return void (spoken = true)
        spoken = false
        synth.cancel()
        const u = new SpeechSynthesisUtterance(text.slice(from))
        const v = pickVoice()
        if (v) u.voice = v
        u.rate = 1.06
        u.pitch = 1.08
        u.onend = u.onerror = () => {
          if (current === u) spoken = true
        }
        current = u
        synth.speak(u)
      }
      hold = {
        pause: () => {
          current = null
          synth?.cancel()
        },
        resume: () => {
          // `shown` ends on a whole word, so the rest of the line starts at the next one.
          if (mine === turn && !done) utter(shown)
        },
      }
      if (!paused) utter(0)
      const step = () => {
        if (mine !== turn || done) return finish()
        const gone = tick() - t0
        shown = shownAt(guess, Math.min(1, gone / Math.max(1, total - 400)))
        show(shown)
        // The browser voice sometimes never reports its end; past 2.5 reading times the line counts as said.
        if ((spoken || gone >= total * 2.5) && gone >= total) return finish()
        raf = requestAnimationFrame(step)
      }
      step()
    }
    clip(voiced, true).then(async (c) => {
      await whenRunning()
      if (mine !== turn) return finish()
      if (!c) return browser()
      timed = c.marks
      const a = new Audio(c.url)
      a.volume = muted ? 0 : 1
      audio = a
      a.onplaying = () => {
        if (!raf) raf = requestAnimationFrame(followAudio)
      }
      a.onended = () => finish()
      a.onerror = () => browser()
      a.play().catch(() => browser())
    })
  })
}

export function stopSpeaking() {
  turn++
  hold = null
  if (audio) {
    audio.pause()
    audio = null
  }
  window.speechSynthesis?.cancel()
}

// A wait on the pausable clock: time spent paused does not count.
export const wait = (ms: number) =>
  new Promise<void>((r) => {
    const t0 = tick()
    const check = () => {
      const left = ms - (tick() - t0)
      if (left <= 0 && !paused) return r()
      window.setTimeout(check, paused ? 120 : Math.max(4, left))
    }
    check()
  })
