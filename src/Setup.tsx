import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { IvyMark, VoiceBars } from './Ivy'
import { BARS, DEVICE_ICON, DeviceSelect, chime, useDevices, useMicLevel } from './Devices'
import { PageHeader, VideoTile } from './RealTime'
import { Fa, TsrBubble, TsrButton, TsrPillTabs } from './tessera'
import { CANDIDATE, COMPANY, ROLE } from './task'
import { speak, stopSpeaking } from './speech'
import { PermissionHelp, type Browser } from './PermissionHelp'
import { CameraVisual, ComingVisual, MicVisual, SoundVisual } from './SetupVisual'

// Set-up, guided by Ivy. There is no lobby and no page of device settings to work out alone: Ivy takes the
// candidate through sound, microphone and camera one at a time, in conversation, and brings up a setting only
// when it is needed. She asks the browser for one permission at a time and says what to press; if it is refused
// or nothing is heard she says what to do about that. It is one column, so it works on a phone as well.
//
// Where the set-up is: the step, and how each device stands.
export type SetupAt = {
  step: 'welcome' | 'sound' | 'mic' | 'camera' | 'ready'
  // The welcome has two beats: Ivy welcomes the candidate, then says who she is and what comes next.
  hi: 'welcome' | 'greet'
  // Sound: Ivy asks, or the candidate could not hear and the speaker setting is up.
  sound: 'ask' | 'help'
  // Microphone and camera: not asked yet, the browser is asking, refused, no device, and then working.
  // The microphone works in three ways: Ivy is listening, she has heard nothing for a while, she has heard them.
  mic: 'idle' | 'asking' | 'blocked' | 'none' | 'listen' | 'quiet' | 'heard'
  cam: 'idle' | 'asking' | 'blocked' | 'none' | 'on'
}
const START: SetupAt = { step: 'welcome', hi: 'welcome', sound: 'ask', mic: 'idle', cam: 'idle' }

// What Ivy says at each point. One line at a time, in the candidate's terms.
const say = (at: SetupAt): string => {
  if (at.step === 'welcome') return at.hi === 'welcome' ? `Hi ${CANDIDATE.first}, welcome.` : "I'm Ivy, an AI agent. I will get your sound, microphone and camera ready, then we begin your assessment."
  if (at.step === 'sound') return at.sound === 'ask' ? 'First, your sound. I am playing two notes. Can you hear me?' : 'Let us pull up your sound settings. Pick your speaker, then play the notes again.'
  if (at.step === 'mic') {
    if (at.mic === 'idle' || at.mic === 'asking') return 'Good. Now your microphone. Your browser will ask for it: choose Allow.'
    if (at.mic === 'blocked') return 'The microphone is blocked for this page. Here is how to turn it on.'
    if (at.mic === 'none') return 'I cannot find a microphone. Connect one, then try again.'
    if (at.mic === 'listen') return 'Say a few words. Tell me your name.'
    if (at.mic === 'quiet') return 'I cannot hear you yet. Let us pull up your settings.'
    return 'I can hear you clearly.'
  }
  if (at.step === 'camera') {
    if (at.cam === 'idle' || at.cam === 'asking') return 'Now your camera. Choose Allow when your browser asks.'
    if (at.cam === 'blocked') return 'The camera is blocked for this page. Here is how to turn it on.'
    if (at.cam === 'none') return 'I cannot find a camera. Connect one, then try again.'
    return 'I can see you clearly.'
  }
  return `You are all set, ${CANDIDATE.first}. From here on the session is recorded.`
}

// Why the browser did not hand a device over.
const refused = (e: unknown): 'blocked' | 'none' => ((e as DOMException)?.name === 'NotFoundError' || (e as DOMException)?.name === 'OverconstrainedError' ? 'none' : 'blocked')

// Two ways to lay the set-up out, switched with the S key (a floating switch, as in the other prototypes):
// `column` is one column, Ivy's line with what it needs under it; `split` gives one half of the screen to what
// there is to see and set (the three checks, the level, the picture, the device fields) and the other half to
// the conversation with Ivy, as a thread with the candidate's replies at its foot.
export type SetupVariant = 'column' | 'split'
// What was said in the set-up, in order, with the time of each line.
export type SetupTalk = { who: 'ivy' | 'you'; text: string; t: string }[]
const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
const VARIANTS: { key: SetupVariant; label: string }[] = [
  { key: 'column', label: 'Conversation only' },
  { key: 'split', label: 'Visuals and conversation' },
]
const KEY = 'ivy-setup-variant'
const firstVariant = (): SetupVariant => {
  const asked = new URLSearchParams(window.location.search).get('setup')
  if (asked === 'split' || asked === 'column') return asked
  try {
    return window.localStorage.getItem(KEY) === 'split' ? 'split' : 'column'
  } catch {
    return 'column'
  }
}

// `auto` plays the candidate's part (the recorded demo); `start` opens the set-up at a given point (for the stories);
// `onDone` hands over the camera the candidate chose and the conversation they had with Ivy, for the session's chat.
// `browser` picks whose pictures show when a device is blocked (read from the page when left out).
// `control` and `onStep` are for the presenter's bar: one move forward or back through the set-up, and what the
// moves on either side are called.
export type SetupControl = { next: () => void; back: () => void }
// The opening call, on this same screen. Once the set-up is done the session keeps the screen up and Ivy goes on
// talking where she is: she greets the candidate and asks her first question, in the same large type, with the
// candidate's picture still under her line. The session does the talking and the listening; this is what it
// hands over to be shown. The chat is not on screen yet, so every line of Ivy's shows once.
export type SetupCall = {
  // What Ivy is saying as far as she has got, or her last line. `live` is the part of it still being said.
  line: string
  live: string
  ivy: 'speaking' | 'listening' | 'quiet'
  // The candidate's words as they are heard.
  voice: string
  // While Ivy listens: she is listening, the candidate is muted, or she holds for the camera.
  state: 'listening' | 'muted' | 'camera' | null
  // The conversation so far, for the layout that shows it as a thread.
  talk: SetupTalk
  // The session's own camera picture; the set-up's picture stands in until it arrives.
  stream: MediaStream | null
  camOn: boolean
  micOn: boolean
  // The recording timer, Leave, and the call's controls (microphone, camera, settings).
  timer: ReactNode
  leave: ReactNode
  controls: ReactNode
}
// Once the camera check is done the candidate's picture leaves the middle of the screen for the corner, with the
// call's controls under it, built as it is beside the workspace: the same tile, the same row of controls.
// `dock` is what the session hands over for that before the call starts; on the call `call` carries the same.
export type SetupDock = { controls: ReactNode; camOn: boolean; micOn: boolean }
// `variant` fixes the layout (for the stories); left out, it is the one last picked with the S switch.
export function Setup({ onDone, auto = false, start, browser, variant: fixed, control, onStep, call, dock }: { onDone: (camId: string, talk: SetupTalk) => void; auto?: boolean; start?: Partial<SetupAt>; browser?: Browser; variant?: SetupVariant; call?: SetupCall; dock?: SetupDock; control?: { current: SetupControl | null }; onStep?: (s: { next: string; prev: string | null }) => void }) {
  const [picked, setPicked] = useState<SetupVariant>(firstVariant)
  const variant = fixed ?? picked
  // The S switch: S shows and hides it, Escape hides it. Not while typing in a field.
  const [switching, setSwitching] = useState(false)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 's' || e.key === 'S') setSwitching((v) => !v)
      else if (e.key === 'Escape') setSwitching(false)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  const pick = (v: SetupVariant) => {
    setPicked(v)
    try {
      window.localStorage.setItem(KEY, v)
    } catch {
      // Private windows may refuse storage; the choice then lasts for this visit.
    }
  }
  const [at, setAt] = useState<SetupAt>({ ...START, ...start })
  // A move to another step, or to the next beat of the welcome, is not a cut: what is on screen fades out, the
  // change is made, and what comes next fades in. Everything else (a device answering, a setting opening) is at once.
  const atRef = useRef(at)
  atRef.current = at
  const [leaving, setLeaving] = useState(false)
  const go = (patch: Partial<SetupAt>) => {
    const turn = (patch.step && patch.step !== atRef.current.step) || (patch.hi && patch.hi !== atRef.current.hi)
    if (!turn) return setAt((a) => ({ ...a, ...patch }))
    setLeaving(true)
    window.setTimeout(() => (setAt((a) => ({ ...a, ...patch })), setLeaving(false)), 200)
  }
  const [shown, setShown] = useState('')
  const [speaking, setSpeaking] = useState(false)
  const [micId, setMicId] = useState('')
  const [camId, setCamId] = useState('')
  const [speakerId, setSpeakerId] = useState('')
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [pickCam, setPickCam] = useState(false)
  const [tick, setTick] = useState(0)
  const devices = useDevices(`${tick}${stream ? 1 : 0}`)

  // Ivy says the line for where the set-up is; it is typed as she says it. `said` ends true once she is through.
  const line = say(at)
  const [said, setSaid] = useState(false)
  // The conversation so far: Ivy's lines as she starts them, and what the candidate answered. The split layout
  // shows it as a thread; the last of Ivy's lines is the one being typed.
  // It is kept in both layouts, since it goes on into the session's chat when the set-up is done.
  const [log, setLog] = useState<SetupTalk>([])
  const reply = (text: string) => setLog((l) => [...l, { who: 'you', text, t: now() }])
  // On the call the session speaks, not the set-up.
  const calling = !!call
  const callRef = useRef(calling)
  callRef.current = calling
  useEffect(() => {
    if (callRef.current) return void (setShown(line), setSaid(true))
    let on = true
    setLog((l) => (l[l.length - 1]?.who === 'ivy' && l[l.length - 1].text === line ? l : [...l, { who: 'ivy', text: line, t: now() }]))
    setShown('')
    setSaid(false)
    setSpeaking(true)
    void speak(line, (upto) => on && setShown(line.slice(0, upto))).then(() => on && (setSpeaking(false), setSaid(true)))
    return () => ((on = false), stopSpeaking())
  }, [line])

  // The call starts: whatever the set-up was still saying stops, so Ivy's next line is not spoken over it.
  useEffect(() => {
    if (calling) stopSpeaking()
  }, [calling])

  // Sound: the two notes play when she asks, and again from the setting.
  const [playing, setPlaying] = useState(false)
  const notes = () => (setPlaying(true), chime(speakerId).finally(() => setPlaying(false)))
  useEffect(() => {
    if (at.step === 'sound' && at.sound === 'ask') void notes()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at.step, at.sound])

  // Microphone: one ask, on the candidate's press. Then the level is read while Ivy listens.
  const askMic = async () => {
    go({ mic: 'asking' })
    try {
      const m = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      m.getTracks().forEach((t) => t.stop())
      go({ mic: 'listen' })
    } catch (e) {
      go({ mic: refused(e) })
    }
  }
  const listening = at.step === 'mic' && (at.mic === 'listen' || at.mic === 'quiet')
  const lit = useMicLevel(listening, micId, () => setTick((n) => n + 1))
  // The last few seconds of the level, sampled as time goes by, for the waveform the split layout draws.
  const litRef = useRef(0)
  litRef.current = lit
  const [wave, setWave] = useState<number[]>([])
  useEffect(() => {
    if (!listening) return
    const id = window.setInterval(() => setWave((w) => [...w.slice(-47), litRef.current / BARS]), 70)
    return () => window.clearInterval(id)
  }, [listening])
  // A voice is a level that stays up for a moment; a click or a bump does not count.
  const loud = useRef(0)
  // She listens once she has finished asking, so her own line and the room's noise under it are not taken for them.
  useEffect(() => {
    if (!listening || !said) return void (loud.current = 0)
    loud.current = lit >= 5 ? loud.current + 1 : Math.max(0, loud.current - 1)
    if (loud.current >= 8) go({ mic: 'heard' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lit, listening, said])
  // Nothing heard eight seconds after she asked: the microphone setting comes up, and she keeps listening.
  useEffect(() => {
    if (at.step !== 'mic' || at.mic !== 'listen' || !said) return
    const t = window.setTimeout(() => go({ mic: 'quiet' }), 8000)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at.step, at.mic, said])
  // Heard: she says so, then moves on to the camera.
  useEffect(() => {
    if (at.step !== 'mic' || at.mic !== 'heard' || !said) return
    const t = window.setTimeout(() => go({ step: 'camera' }), 700)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at.step, at.mic, said])

  // Camera: one ask, on the candidate's press; the picture stays up for the rest of the set-up.
  const askCam = async (id = camId) => {
    go({ cam: 'asking' })
    try {
      const m = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, ...(id ? { deviceId: { exact: id } } : {}) }, audio: false })
      setStream((old) => (old?.getTracks().forEach((t) => t.stop()), m))
      go({ cam: 'on' })
    } catch (e) {
      go({ cam: refused(e) })
    }
  }
  // A story that opens with the camera already on takes the picture as it mounts.
  useEffect(() => {
    if (start?.cam === 'on' && !callRef.current) void askCam()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const streamRef = useRef(stream)
  streamRef.current = stream
  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), [])
  const video = useRef<HTMLVideoElement>(null)
  // On the call the picture is the session's, so its camera button really turns the camera off. The set-up's own
  // picture stands in until the session's arrives, and is let go then: the picture never blinks.
  const tools = call ?? dock ?? null
  const camOff = tools ? !tools.camOn : false
  const pic = camOff ? null : (call?.stream ?? stream)
  // The camera button turns the set-up's own camera off as well, while it is still the one in use.
  useEffect(() => {
    stream?.getVideoTracks().forEach((t) => (t.enabled = !camOff))
  }, [stream, camOff])
  const theirs = call?.stream ?? null
  useEffect(() => {
    if (theirs) setStream((old) => (old?.getTracks().forEach((t) => t.stop()), null))
  }, [theirs])
  // The picture is put on whichever video element is on screen: a new one after each change of step or layout.
  useLayoutEffect(() => {
    if (video.current && pic) video.current.srcObject = pic
  })

  // The welcome needs nothing from the candidate. Ivy welcomes them, says who she is and what comes next, and
  // goes on to the first check by herself.
  // A story that opens on the welcome holds it there, so each beat can be looked at.
  const hold = useRef(start !== undefined && (start.step ?? 'welcome') === 'welcome')
  useEffect(() => {
    if (at.step !== 'welcome' || !said || calling || hold.current) return
    const t = window.setTimeout(() => (at.hi === 'welcome' ? go({ hi: 'greet' }) : go({ step: 'sound' })), at.hi === 'welcome' ? 600 : 1100)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at.step, at.hi, said, calling])

  // One move forward, as a candidate for whom everything works would make it: start, hear, let the browser have
  // each device, go on. The played candidate makes these moves on their own, and the presenter's bar makes one
  // with Next. `nextIs` is what that move is called.
  const forward = () => {
    if (callRef.current) return
    hold.current = false
    if (at.step === 'welcome') return at.hi === 'welcome' ? go({ hi: 'greet' }) : go({ step: 'sound' })
    if (at.step === 'sound') return (reply('Yes, I can hear you'), go({ step: 'mic' }))
    if (at.step === 'mic' && at.mic === 'idle') return void askMic()
    if (at.step === 'mic' && at.mic === 'heard') return go({ step: 'camera' })
    if (at.step === 'mic' && at.mic !== 'asking') return go({ mic: 'heard' })
    if (at.step === 'camera' && at.cam === 'idle') return void askCam()
    if (at.step === 'camera' && at.cam !== 'asking') return go({ step: 'ready' })
    if (at.step === 'ready') return onDone(camId, log)
  }
  const nextIs = at.step === 'welcome' ? (at.hi === 'welcome' ? 'Who Ivy is' : 'Sound check') : at.step === 'sound' ? 'Microphone' : at.step === 'mic' ? (at.mic === 'idle' ? 'Allow the microphone' : at.mic === 'heard' ? 'Camera' : 'Heard') : at.step === 'camera' ? (at.cam === 'idle' ? 'Allow the camera' : 'All set') : 'Begin'
  // One move back: to the start of the check before this one. The first screen has nothing behind it.
  const backward = () => {
    if (at.step === 'ready') return go({ step: 'camera' })
    if (at.step === 'camera') return go({ step: 'mic', mic: 'idle' })
    if (at.step === 'mic') return go({ step: 'sound', sound: 'ask', mic: 'idle' })
    // Back at the welcome she does not move on again by herself: it stays until Next.
    if (at.step === 'sound') return ((hold.current = true), go({ step: 'welcome', hi: 'greet', sound: 'ask' }))
  }
  const prevIs = at.step === 'ready' ? 'Camera' : at.step === 'camera' ? 'Microphone' : at.step === 'mic' ? 'Sound check' : at.step === 'sound' ? 'Welcome' : null
  // The presenter's bar steps through the set-up with these.
  useEffect(() => {
    if (!control) return
    control.current = { next: forward, back: backward }
    return () => void (control.current = null)
  })
  useEffect(() => {
    onStep?.({ next: nextIs, prev: prevIs })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextIs, prevIs])
  useEffect(() => {
    if (!auto || !said || calling) return
    const t = window.setTimeout(forward, 1200)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, said, at, calling])

  // The three checks, with where each stands: done, in hand, to come.
  const order = ['sound', 'mic', 'camera'] as const
  const idx = at.step === 'welcome' ? -1 : at.step === 'ready' ? 3 : order.indexOf(at.step)
  const cams = devices.filter((d) => d.kind === 'videoinput')
  const split = variant === 'split'
  const micUp = at.step === 'mic' && (at.mic === 'listen' || at.mic === 'quiet' || at.mic === 'heard')
  const camUp = (at.step === 'camera' || at.step === 'ready') && at.cam === 'on'
  // In the corner: from the end of the camera check on, through the call. Not on a narrow screen (a phone has no
  // room for it), and not in the layout that keeps the picture in its own half.
  // It is the screen's own width that counts, not the window's, so the set-up in a phone-sized frame behaves as
  // it does on a phone.
  const rootRef = useRef<HTMLDivElement>(null)
  const [wide, setWide] = useState(() => window.innerWidth >= 820)
  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    const read = () => setWide(el.getBoundingClientRect().width >= 820)
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [variant])
  const docked = !split && wide && camUp && at.step === 'ready'
  // The picture travels there: it is drawn in its new place and played from where it was (300 ms).
  const tile = useRef<HTMLDivElement>(null)
  const was = useRef<{ docked: boolean; box: DOMRect | null }>({ docked, box: null })
  useLayoutEffect(() => {
    const el = tile.current
    const now = el?.getBoundingClientRect() ?? null
    const prev = was.current
    if (el && now && prev.box && prev.docked !== docked && now.width > 0) {
      el.animate(
        [
          { transformOrigin: 'top left', transform: `translate(${prev.box.left - now.left}px, ${prev.box.top - now.top}px) scale(${prev.box.width / now.width}, ${prev.box.height / now.height})` },
          { transformOrigin: 'top left', transform: 'none' },
        ],
        { duration: 300, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
      )
    }
    was.current = { docked, box: now }
  })
  const threadEnd = useRef<HTMLDivElement>(null)
  useEffect(() => {
    threadEnd.current?.scrollIntoView({ block: 'end' })
  }, [log, shown, split, call?.talk.length, call?.live, call?.voice])

  // What changes from step to step fades out before the change and in after it.
  const turn = `transition-opacity duration-200 ease-out ${leaving ? 'opacity-0' : 'opacity-100'}`

  // The pieces both layouts are made of.
  const head = (
    <div className="flex items-center gap-3">
      <IvyMark size={split ? 36 : 44} state={call ? call.ivy : speaking ? 'speaking' : listening ? 'listening' : 'quiet'} />
      <span className="flex flex-col">
        <span className="t-l1 text-[var(--tsr-text-primary)]">Ivy</span>
        <span className="t-p3 text-[var(--tsr-text-body)]">AI agent</span>
      </span>
      <VoiceBars on={call ? call.ivy === 'speaking' : speaking} className="ml-2" />
    </div>
  )
  // The three checks: done, in hand, to come. In one column they are not shown before the candidate has
  // started; in the split layout they are there from the first screen, all still to come.
  const checks = (idx >= 0 || split) && (
    <ol data-setup-steps className="flex flex-wrap items-center gap-x-5 gap-y-2 t-p3">
      {(['Sound', 'Microphone', 'Camera'] as const).map((name, i) => (
        <li key={name} data-state={i < idx ? 'done' : i === idx ? 'now' : 'todo'} className={`flex items-center gap-1.5 ${i === idx ? 'font-medium text-[var(--tsr-text-primary)]' : 'text-[var(--tsr-text-body)]'}`}>
          <span aria-hidden className={`flex h-3.5 w-3.5 items-center justify-center rounded-full ${i < idx ? 'text-[var(--tsr-success-strong)]' : i === idx ? 'border-[1.5px] border-[var(--tsr-interactive-primary)]' : 'border-[1.5px] border-[var(--tsr-border-primary)]'}`}>
            {i < idx ? <Fa name="o-check" size={12} /> : i === idx ? <span className="h-1.5 w-1.5 rounded-full bg-[var(--tsr-interactive-primary)]" /> : null}
          </span>
          {name}
        </li>
      ))}
    </ol>
  )
  const level = (
    <div data-level={lit} {...(at.mic === 'heard' ? { 'data-heard': '' } : {})} aria-hidden className="flex items-center gap-[5px] overflow-hidden py-2">
      {/* Heard: the same bars settle, all lit in the success colour. Nothing takes their place, so nothing is left alone under her line. */}
      {Array.from({ length: BARS }, (_, i) => <span key={i} className={`h-4 w-2 shrink-0 rounded transition-colors duration-150 ${at.mic === 'heard' ? 'bg-[var(--tsr-success-strong)]' : i < lit ? 'bg-[var(--tsr-interactive-link)]' : 'bg-[var(--tsr-border-primary)]'}`} />)}
    </div>
  )
  const picture = (
    <div ref={tile} data-setup-tile={docked ? 'docked' : 'large'} className={docked ? 'w-full' : `w-full ${split ? '' : 'max-w-[min(360px,38vh)]'}`}>
      <VideoTile on={!!pic} name={CANDIDATE.name} {...(tools ? { mic: tools.micOn ? ('on' as const) : ('off' as const) } : {})} initials={CANDIDATE.initials} avatarPx={64} className={`w-full ${docked ? 'aspect-[284/172]' : 'aspect-[16/10]'}`} data-setup-picture="">
        <video ref={video} autoPlay muted playsInline disablePictureInPicture disableRemotePlayback className="h-full w-full object-cover [transform:scaleX(-1)]" />
      </VideoTile>
    </div>
  )
  const speakerField = <DeviceSelect kind="audiooutput" icon={DEVICE_ICON.audiooutput} devices={devices} value={speakerId} onChange={setSpeakerId} />
  const micField = <DeviceSelect kind="audioinput" icon={DEVICE_ICON.audioinput} devices={devices} value={micId} onChange={setMicId} />
  const camField = <DeviceSelect kind="videoinput" icon={DEVICE_ICON.videoinput} devices={devices} value={camId || (stream?.getVideoTracks()[0]?.getSettings().deviceId ?? '')} onChange={(id) => (setCamId(id), void askCam(id))} />
  const playNotes = (
    <TsrButton icon="o-play" disabled={playing} onClick={() => void notes()}>
      Play the notes
    </TsrButton>
  )

  // What the candidate can answer or press at this point. In one column it sits under Ivy's line; in the split
  // layout it is the foot of the conversation.
  const replies = (
    <>
      {at.step === 'sound' && at.sound === 'ask' && (
        <Actions>
          <TsrButton type="primary" data-act="setup-yes" onClick={() => (reply('Yes, I can hear you'), go({ step: 'mic' }))}>
            Yes, I can hear you
          </TsrButton>
          <TsrButton data-act="setup-no" onClick={() => (reply('No'), go({ sound: 'help' }))}>
            No
          </TsrButton>
        </Actions>
      )}
      {at.step === 'sound' && at.sound === 'help' && (
        <Actions>
          {!split && playNotes}
          <TsrButton type="primary" data-act="setup-yes" onClick={() => (reply('I can hear them now'), go({ step: 'mic' }))}>
            I can hear them now
          </TsrButton>
        </Actions>
      )}
      {at.step === 'mic' && (at.mic === 'idle' || at.mic === 'asking') && (
        <Actions>
          <TsrButton type="primary" icon="o-microphone" data-act="setup-mic" disabled={at.mic === 'asking'} onClick={() => void askMic()}>
            {at.mic === 'asking' ? 'Waiting for your browser' : 'Allow microphone'}
          </TsrButton>
        </Actions>
      )}
      {at.step === 'mic' && (at.mic === 'blocked' || at.mic === 'none') && (
        <Actions>
          <TsrButton type="primary" icon="o-arrow-path" data-act="setup-mic" onClick={() => void askMic()}>
            Try again
          </TsrButton>
        </Actions>
      )}
      {at.step === 'camera' && (at.cam === 'idle' || at.cam === 'asking') && (
        <Actions>
          <TsrButton type="primary" icon="o-video-camera" data-act="setup-cam" disabled={at.cam === 'asking'} onClick={() => void askCam()}>
            {at.cam === 'asking' ? 'Waiting for your browser' : 'Allow camera'}
          </TsrButton>
        </Actions>
      )}
      {at.step === 'camera' && (at.cam === 'blocked' || at.cam === 'none') && (
        <Actions>
          <TsrButton type="primary" icon="o-arrow-path" data-act="setup-cam" onClick={() => void askCam()}>
            Try again
          </TsrButton>
        </Actions>
      )}
      {at.step === 'camera' && at.cam === 'on' && (
        <Actions>
          <TsrButton type="primary" data-act="setup-next" onClick={() => go({ step: 'ready' })}>
            Continue
          </TsrButton>
          {!split && cams.length > 1 && !pickCam && <TsrButton onClick={() => setPickCam(true)}>Use another camera</TsrButton>}
        </Actions>
      )}
      {at.step === 'ready' && !call && (
        <Actions>
          <TsrButton type="primary" data-act="setup-begin" onClick={() => onDone(camId, log)}>
            Begin
          </TsrButton>
        </Actions>
      )}
    </>
  )

  // On the call: what Ivy is waiting for, while she listens; and the candidate's words as she hears them.
  const waiting = call?.state && (
    <p data-listening={call.state} className="flex items-center gap-2 t-p3 text-[var(--tsr-text-body)]">
      <Fa name={call.state === 'camera' ? 'o-video-camera-slash' : call.state === 'muted' ? 'o-microphone-slash' : 'o-microphone'} size={13} className={call.state === 'listening' ? 'text-[var(--tsr-success-strong)]' : 'text-[var(--tsr-error-strong)]'} />
      {call.state === 'camera' ? 'Turn your camera on to continue' : call.state === 'muted' ? 'You are muted' : 'Ivy is listening'}
    </p>
  )
  const controls = tools && (
    <div data-call-controls className="flex h-13 items-center justify-between">
      {tools.controls}
    </div>
  )

  // The S switch, floating over either layout.
  const theSwitch = switching && !fixed && (
    <div role="dialog" aria-label="Set-up layout" data-setup-switch className="fade-in fixed bottom-16 left-1/2 z-[70] -translate-x-1/2 rounded-xl border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] p-1 shadow-xl">
      <TsrPillTabs label="Set-up layout" tabs={VARIANTS} value={variant} onChange={pick} />
    </div>
  )
  const root = { 'data-setup': at.step, 'data-mic': at.mic, 'data-cam': at.cam, 'data-sound': at.sound, 'data-variant': variant, ...(call ? { 'data-call': call.ivy } : {}) }

  if (split) {
    // What the frame shows for the step in hand. The frame is the same size at every step, so nothing jumps: a
    // sign of the device while it is being asked for, the level under the microphone while Ivy listens, the
    // candidate's picture once the camera is on, and the two pictures of how to unblock a device.
    const frame =
      at.step === 'mic' && at.mic === 'blocked' ? (
        <PermissionHelp device="microphone" browser={browser} />
      ) : at.step === 'camera' && at.cam === 'blocked' ? (
        <PermissionHelp device="camera" browser={browser} />
      ) : camUp ? (
        picture
      ) : at.step === 'sound' ? (
        <SoundVisual playing={playing} />
      ) : at.step === 'mic' ? (
        <MicVisual state={at.mic === 'none' ? 'none' : at.mic === 'heard' ? 'heard' : micUp ? 'listen' : 'ask'} level={lit / BARS} wave={wave} />
      ) : at.step === 'camera' ? (
        <CameraVisual state={at.cam === 'none' ? 'none' : 'ask'} />
      ) : (
        <ComingVisual done={at.step === 'ready' ? 3 : 0} now={-1} />
      )
    // The device field for the step, once the browser has handed the device over; the sound step has its own.
    const field = at.step === 'sound' ? speakerField : micUp ? micField : camUp && at.step === 'camera' ? camField : null
    // The thread: the set-up's own conversation, or on the call the session's, with the line being said and the
    // candidate's words as they are heard at its end.
    const talking = call ? call.ivy === 'speaking' : speaking
    const thread: { who: 'ivy' | 'you'; text: string; live?: boolean }[] = call
      ? [...call.talk, ...(call.live ? [{ who: 'ivy' as const, text: call.live, live: true }] : []), ...(call.voice ? [{ who: 'you' as const, text: call.voice, live: true }] : [])]
      : log.flatMap((m, i) => {
          const live = i === log.length - 1 && m.who === 'ivy' && !said
          return live && !shown ? [] : [{ who: m.who, text: live ? shown : m.text, live }]
        })
    return (
      <div ref={rootRef} {...root} className="@container absolute inset-0 z-40 bg-[var(--tsr-bg-surface)]">
        {/* Side by side from 768 wide; under that the halves stack, what there is to see on top. It follows the
            width of the set-up itself, not of the window. Both halves are built on the same lines: a header row
            of the same height with one hairline running across both, the same 32 at the sides, and one left
            edge for everything in each half. */}
        <div className="flex h-full flex-col @3xl:flex-row">
          {/* One half: what there is to see and to set. The three checks, the frame, the device field and its
              action, in one column of one width, each in a place that does not move from step to step. */}
          <section data-setup-visual className="flex min-h-0 flex-1 basis-1/2 flex-col bg-[var(--tsr-bg-muted)]">
            <header className="flex h-15 shrink-0 items-center border-b border-[var(--tsr-border-subtle)] px-6 @3xl:px-8">
              <p className="t-l1 text-[var(--tsr-text-primary)]">
                {ROLE} assessment <span className="font-normal text-[var(--tsr-text-body)]">· {COMPANY}</span>
              </p>
              {call && <span className="ml-auto flex">{call.timer}</span>}
            </header>
            <div className="flex min-h-0 flex-1 overflow-auto px-6 py-6 @3xl:px-8">
              <div className="m-auto flex w-full max-w-[460px] flex-col gap-4">
                {/* On the call the checks are behind the candidate; their room is kept so the picture does not move. */}
                <div className={call ? 'invisible' : ''}>{checks}</div>
                <div className={`flex min-h-[200px] items-center ${turn}`}>{frame}</div>
                <div className={`min-h-[62px] ${turn}`}>{field}</div>
                <div className="flex min-h-9 items-center">{at.step === 'sound' && playNotes}</div>
              </div>
            </div>
          </section>

          {/* The other half: the conversation. Ivy in the header; her lines and the candidate's answers as a
              thread, the line being said typed at its end; and what can be answered now at the foot. Her name,
              her lines and the replies all start on the same line, 40 in from her mark. */}
          <section data-setup-talk className="flex min-h-0 flex-1 basis-1/2 flex-col border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] @3xl:border-l @3xl:border-t-0">
            <header className="flex h-15 shrink-0 items-center gap-2 border-b border-[var(--tsr-border-subtle)] px-6 @3xl:px-8">
              <IvyMark size={32} state={listening ? 'listening' : 'quiet'} />
              <span className="t-l1 text-[var(--tsr-text-primary)]">Ivy</span>
              <span className="t-p3 text-[var(--tsr-text-body)]">AI agent</span>
              {call && <span className="ml-auto flex">{call.leave}</span>}
            </header>
            <div data-setup-thread className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto px-6 py-6 @3xl:px-8">
              {thread.map((m, i) =>
                m.who === 'ivy' ? (
                  <div key={i} className="fade-in flex items-start gap-2 pr-10">
                    <IvyMark size={32} state={m.live && talking ? 'speaking' : 'quiet'} />
                    <TsrBubble from="recipient">
                      <span {...(m.live ? { 'data-setup-line': '' } : {})} className={m.live ? 'caret' : ''}>
                        {m.text}
                      </span>
                    </TsrBubble>
                  </div>
                ) : (
                  <div key={i} className="fade-in flex justify-end pl-10">
                    <TsrBubble from="sender">
                      <span className={m.live ? 'caret' : ''}>{m.text}</span>
                    </TsrBubble>
                  </div>
                ),
              )}
              {waiting && <div className="pl-10">{waiting}</div>}
              <div ref={threadEnd} />
            </div>
            <footer className="flex min-h-[76px] shrink-0 flex-col justify-center gap-3 border-t border-[var(--tsr-border-subtle)] px-6 py-4 pl-16 @3xl:px-8 @3xl:pl-[72px]">{call ? controls : replies}</footer>
          </section>
        </div>
        {theSwitch}
      </div>
    )
  }

  return (
    <div ref={rootRef} {...root} className="absolute inset-0 z-40 flex flex-col overflow-auto bg-[var(--tsr-bg-muted)]">
      <span className={`ivy-ambient left-[2%] top-[10%] h-[44%] w-[46%] bg-[var(--tsr-bg-accent-elevated)] ${speaking ? 'is-speaking' : ''}`} />
      <span className={`ivy-ambient bottom-[4%] right-[4%] h-[40%] w-[40%] bg-[var(--tsr-purple-surface)] [animation-delay:-6s] ${speaking ? 'is-speaking' : ''}`} />
      {/* The column hangs from a fixed height, not from the middle: Ivy stays where she is from step to step,
          whatever is under her line. */}
      {/* On the call: the recording timer and Leave, across the top. No bar under them; the page stays as it was. */}
      {call && <PageHeader className="absolute inset-x-0 top-0 z-10 border-b-0! bg-transparent!" timer={call.timer} title="" actions={call.leave} />}
      <div className="relative mx-auto flex w-full max-w-[560px] flex-col px-5 pb-8 pt-[max(2rem,16vh)]">
        <p className="t-p3 mb-6 text-[var(--tsr-text-body)]">
          {ROLE} assessment · {COMPANY}
        </p>
        <div className="mb-4">{head}</div>
        {/* Her line holds the room it needs from the start, so the controls under it do not move as it is typed. */}
        {call ? (
          // On the call her lines are of different lengths and are not known ahead: room for four is kept, so
          // the picture under them stays where it is.
          <p data-setup-line data-ivy-line className="setup-line min-h-[8rem] text-[var(--tsr-text-primary)] sm:min-h-[9.5rem]">
            <span className={call.ivy === 'speaking' ? 'caret' : ''}>{call.line}</span>
          </p>
        ) : (
          <p data-setup-line className={`setup-line relative text-[var(--tsr-text-primary)] ${turn}`}>
            <span aria-hidden className="invisible">
              {line}
            </span>
            <span className={`absolute inset-0 ${speaking ? 'caret' : ''}`}>{shown}</span>
          </p>
        )}

        <div className={`mt-6 flex min-h-[132px] flex-col gap-4 ${turn}`}>
          {/* What the step needs to show or set, only when it is needed, then what can be answered. */}
          {at.step === 'sound' && at.sound === 'help' && speakerField}
          {/* Blocked: the two presses that turn it back on, in pictures, for the candidate's browser. */}
          {at.step === 'mic' && at.mic === 'blocked' && <PermissionHelp device="microphone" browser={browser} />}
          {micUp && (
            <>
              {at.mic === 'quiet' && micField}
              {level}
            </>
          )}
          {at.step === 'camera' && at.cam === 'blocked' && <PermissionHelp device="camera" browser={browser} />}
          {camUp && !docked && picture}
          {camUp && at.step === 'camera' && pickCam && camField}
          {call ? (
            // Two lines of room, always: a long answer shows its newest words.
            <div className="flex h-12 flex-col justify-end overflow-hidden">
              {call.voice ? (
                <p data-call-voice className="t-p1 text-[var(--tsr-text-body)]">
                  <span className="caret">{call.voice}</span>
                </p>
              ) : (
                <div className="flex h-full items-start">{waiting}</div>
              )}
            </div>
          ) : (
            replies
          )}
        </div>

        {/* On a narrow window the picture stays in the column, and on the call the controls come under it. */}
        <div className={call ? 'mt-4' : 'mt-8'}>{call ? !docked && <div className="max-w-[min(360px,38vh)] min-w-[220px]">{controls}</div> : checks}</div>
      </div>
      {/* The corner: the candidate's tile over the call's controls, exactly where they are at the foot of the chat
          beside the workspace: bottom right, the chat's width (328, or 300 on a window under 1000 wide) with its
          one pixel of border, 12 around the tile, 8 around the controls. When the workspace comes up they do
          not move. */}
      {docked && (
        <div data-setup-dock className="absolute bottom-0 right-0 z-10 w-[328px] border-l border-transparent max-[1000px]:w-[300px]">
          <div className="p-3">{picture}</div>
          {tools && <div className="px-2">{controls}</div>}
        </div>
      )}
      {theSwitch}
    </div>
  )
}

const Actions = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap items-center gap-3">{children}</div>
