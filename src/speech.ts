// Ivy's voice: ElevenLabs through /api/tts, which keeps the API key on the dev server. Sarah, a warm female voice.
// Without a key, or if a call fails, the browser's own voice speaks. Captions are paced to the clip when there
// is one, and to the text's reading time otherwise, so a line never flashes past.
const VOICE = 'EXAVITQu4vr4xnSDxMaL' // ElevenLabs "Sarah"
let audio: HTMLAudioElement | null = null
let turn = 0
let elevenOff = false
const clips = new Map<string, Promise<string | null>>()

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
function clip(text: string): Promise<string | null> {
  if (elevenOff) return Promise.resolve(null)
  const got = clips.get(text)
  if (got) return got
  const p = fetch('/api/tts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, voiceId: VOICE }) })
    .then(async (r) => {
      // No engine, or the engine refuses (out of credits, bad key): stop asking and use the browser voice.
      if (r.status === 503 || r.status === 502) elevenOff = true
      if (!r.ok) throw new Error(`tts ${r.status}`)
      return URL.createObjectURL(await r.blob())
    })
    .catch(() => null)
  clips.set(text, p)
  return p
}
export const prefetch = (text: string) => void clip(text)
// Fetch the first line alone; only if the engine answers, fetch the rest. A refused engine is asked once.
export async function prefetchAll(lines: string[]) {
  if (!lines.length) return
  const first = await clip(lines[0])
  if (first) lines.slice(1).forEach(prefetch)
}

// Whether ElevenLabs is set up on the server; asked once before any clip is fetched.
export async function elevenReady(): Promise<boolean> {
  try {
    const r = await fetch('/api/tts')
    const ok = r.ok && (await r.json()).ready === true
    if (!ok) elevenOff = true
    return ok
  } catch {
    elevenOff = true
    return false
  }
}

// Mute keeps the pacing and captions but no sound: the clip plays silent, the browser voice is not started.
let muted = false
export function setMuted(v: boolean) {
  muted = v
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
  } else {
    pausedTotal += performance.now() - pausedAt
    paused = false
    hold?.resume()
    audio?.play().catch(() => {})
    resumers.splice(0).forEach((r) => r())
  }
}
export const isPaused = () => paused

// Once the session is over (the candidate left) nothing may speak again, whatever the script still has queued.
let silenced = false
export function silence() {
  silenced = true
  stopSpeaking()
}
export const unsilence = () => void (silenced = false)

export function speak(text: string, onWord?: (upto: number) => void): Promise<void> {
  if (silenced) return Promise.resolve()
  stopSpeaking()
  const mine = ++turn
  return new Promise((resolve) => {
    let done = false
    let raf = 0
    let fellBack = false
    const finish = () => {
      if (done) return
      done = true
      cancelAnimationFrame(raf)
      onWord?.(text.length)
      resolve()
    }
    // Captions follow the clip itself: the words shown are the share of the audio already played, so a stall
    // in playback holds the caption and nothing runs ahead of the voice.
    const followAudio = () => {
      const a = audio
      if (mine !== turn) return finish()
      if (!a || done) return
      const k = a.duration ? Math.min(1, (a.currentTime + 0.25) / a.duration) : 0
      onWord?.(Math.round(k * text.length))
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
        u.rate = 1.02
        u.pitch = 1.05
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
          if (mine === turn && !done) utter(text.lastIndexOf(' ', shown) + 1)
        },
      }
      if (!paused) utter(0)
      const step = () => {
        if (mine !== turn || done) return finish()
        const gone = tick() - t0
        const k = Math.min(1, gone / Math.max(1, total - 400))
        shown = Math.round(k * text.length)
        onWord?.(shown)
        // The browser voice sometimes never reports its end; past 2.5 reading times the line counts as said.
        if ((spoken || gone >= total * 2.5) && gone >= total) return finish()
        raf = requestAnimationFrame(step)
      }
      step()
    }
    clip(text).then(async (url) => {
      await whenRunning()
      if (mine !== turn) return finish()
      if (!url) return browser()
      const a = new Audio(url)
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
