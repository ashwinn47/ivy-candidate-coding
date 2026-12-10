import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { IvyMark, Spoken, YouOrb } from './Ivy'
import { BARS, DEVICE_ICON, DeviceSelect, chime, useDevices, useMicLevel } from './Devices'
import { SelfCard, SelfView, SessionBar, VideoTile, useSelfPinned } from './RealTime'
import { SelfVideo } from './SelfVideo'
import { Fa, TsrButton } from './tessera'
import { CANDIDATE, COMPANY } from './task'
import { META } from './kind'
import { plain, speak, stopSpeaking } from './speech'
import { PermissionHelp, type Browser } from './PermissionHelp'
import { Diagnostics, Trouble } from './Diagnostics'
import { secondsSince, track } from './analytics'
import { CHAT_MAX } from './Chat'
import { IvyOrb, ORB_SMALL, useOrbSize } from './alt/IvyOrb'
import { TwoLines } from './alt/TwoLines'
import { TurnStatus, type Turn } from './alt/TurnStatus'
import { YouDisc } from './alt/YouDisc'
import { dictationSupported, useDictation } from './dictation'
import { nameIn, named, sameName, setHeardName } from './names'
import { natural } from './natural'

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
  // 'noname' (v248): she heard them but not their name, and asks for it again.
  mic: 'idle' | 'asking' | 'blocked' | 'none' | 'listen' | 'quiet' | 'noname' | 'heard'
  // The name she heard (v248), and how many times she has asked for it again.
  name?: string
  asks?: number
  cam: 'idle' | 'asking' | 'blocked' | 'none' | 'on'
  // With the camera on, Ivy looks before she says she can see the candidate: she asks them to wave and waits for
  // movement in the picture. It can be too dark to tell, or nothing may move; then she says so.
  look: 'wait' | 'dark' | 'still' | 'seen'
}
const START: SetupAt = { step: 'welcome', hi: 'welcome', sound: 'ask', mic: 'idle', cam: 'idle', look: 'wait' }

// What Ivy says at each point. One line at a time, in the candidate's terms; contracted as people speak (v250).
const say = (at: SetupAt): string => natural(written(at))
const written = (at: SetupAt): string => {
  // She does not greet them by the invite's name before she has asked for it (v248).
  if (at.step === 'welcome') return at.hi === 'welcome' ? '[warmly] Hi, welcome!' : "I'm Ivy, an AI agent. I will get your sound, microphone and camera ready, then we begin your assessment."
  if (at.step === 'sound') return at.sound === 'ask' ? 'First, your sound. I am playing two notes. Can you hear me?' : 'Let us pull up your sound settings. Pick your speaker, then play the notes again.'
  if (at.step === 'mic') {
    if (at.mic === 'idle' || at.mic === 'asking') return 'Good. Now your microphone. Press Allow microphone, then choose Allow when your browser asks.'
    if (at.mic === 'blocked') return 'The microphone is blocked for this page. Here is how to turn it on.'
    if (at.mic === 'none') return 'I cannot find a microphone. Connect one, then try again.'
    if (at.mic === 'listen') return 'Say a few words. Tell me your name.'
    if (at.mic === 'quiet') return 'I cannot hear you yet. Let us pull up your settings.'
    if (at.mic === 'noname') return (at.asks ?? 1) <= 1 ? 'I can hear you, but I did not catch your name. What is your name?' : 'Please say your first name.'
    // Welcomed by the name they gave; a name that is not the invited one is noted for the reviewer (v248).
    // v249: welcomed by the name as they said it.
    if (at.name) return sameName(at.name, CANDIDATE.first) ? `[warmly] Welcome, ${at.name}! I can hear you clearly.` : `Thank you, ${at.name}. This invite is for ${CANDIDATE.first}, so I will note that for the reviewer.`
    return 'I can hear you clearly.'
  }
  if (at.step === 'camera') {
    if (at.cam === 'idle' || at.cam === 'asking') return 'Now your camera. Press Allow camera, then choose Allow when your browser asks.'
    if (at.cam === 'blocked') return 'The camera is blocked for this page. Here is how to turn it on.'
    if (at.cam === 'none') return 'I cannot find a camera. Connect one, then try again.'
    if (at.look === 'wait') return '[laughs softly] There you are! Wave at me.'
    if (at.look === 'dark') return 'It is dark where you are. Turn a light on, or face a window.'
    if (at.look === 'still') return 'I cannot see you move. Sit in front of the camera, or pick another one.'
    return '[cheerfully] I can see you clearly.'
  }
  return named(`[excited] ${META.ready(CANDIDATE.first)}`)
}

// Why the browser did not hand a device over.
const refused = (e: unknown): 'blocked' | 'none' => ((e as DOMException)?.name === 'NotFoundError' || (e as DOMException)?.name === 'OverconstrainedError' ? 'none' : 'blocked')

// What was said in the set-up, in order, with the time of each line.
// `voice`: the candidate said it (v273): the thread shows that they answered, not the words as they were heard.
export type SetupTalk = { who: 'ivy' | 'you'; text: string; t: string; voice?: boolean }[]
const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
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
// `answer` takes what the candidate types on the call, for when they would rather not, or cannot, say it.
export type SetupCall = {
  answer?: (text: string) => void
  // What Ivy is saying as far as she has got, or her last line. `full` is the whole of the line she is on, while
  // she is on it: it stands on screen from her first word, with the part still to come quiet.
  line: string
  full: string
  ivy: 'speaking' | 'listening' | 'quiet'
  // The candidate is speaking: their orb, beside "Ivy is listening", moves.
  you?: boolean
  // The candidate's words as they are heard.
  voice: string
  // While Ivy listens: she is listening, the candidate is muted, or she holds for the camera.
  state: 'listening' | 'muted' | 'camera' | null
  // The session's own camera picture; the set-up's picture stands in until it arrives.
  stream: MediaStream | null
  // A card of the intro under Ivy's line (v254): the company, the candidate's picture, the questions, the track.
  // With one up, the orb sits small beside her line, as in a set-up step with something to show.
  show?: ReactNode
  // The candidate's chosen avatar (v333): beside Ivy, one each, the aura on whoever talks. In place of the card with a
  // second, small Ivy and their avatar under her line.
  me?: ReactNode
  // The call's heading, when it is not the opening's (v309: the questions after Submit).
  title?: string
  // A push pane on the right of the call (v267: the avatars to choose from). It pushes the call over, it does not
  // cover it.
  pane?: ReactNode
  camOn: boolean
  micOn: boolean
  // The recording timer, Leave, and the call's controls (camera, settings). `barControls`: the ones beside the
  // small picture in the top bar (settings only; the camera button is on the tile).
  timer: ReactNode
  controls: ReactNode
  barControls?: ReactNode
}
// Once the camera check is done the candidate's picture leaves the middle of the screen for the corner, with the
// call's controls under it, built as it is beside the workspace: the same tile, the same row of controls.
// `dock` is what the session hands over for that before the call starts; on the call `call` carries the same.
// `leave`: the call's Leave, whose room is kept at the end of the bar before the call, so the picture does not
// shift when the call starts and Leave comes.
// `shell` (Coding 3, v294): the session's side nav is beside the set-up and carries the logo, the camera and settings,
// so the set-up has no top bar of its own.
export type SetupDock = { controls: ReactNode; barControls?: ReactNode; camOn: boolean; micOn: boolean; shell?: boolean }
// Typing an answer on the call, kept out of the way: Aswin did not like the outlined box with its send button
// under Ivy's question, where the candidate is meant to talk. It is a link, "Type instead". Pressed, the link's
// place holds one line to write on (a hairline under it, no box) and a plain send mark; Enter sends. The slot
// is the same height either way, so nothing under or over it moves. A press outside the line (or Escape) with
// nothing typed turns it back into the link.
function TypeAnswer({ onSend }: { onSend: (text: string) => void }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const send = () => {
    const t = text.trim()
    if (!t) return
    onSend(t)
    setText('')
  }
  if (!open)
    return (
      <button type="button" data-act="call-type" onClick={() => setOpen(true)} className="t-focus-gray t-p2 fade-in flex h-9 w-fit items-center rounded text-[var(--tsr-text-body)] underline decoration-[var(--tsr-border-strong)] underline-offset-4 hover:text-[var(--tsr-text-primary)]">
        Type instead
      </button>
    )
  return (
    <div
      data-call-type
      // Pressed anywhere outside it with nothing typed, it is the link again. Something typed keeps it open, so
      // the words are not put out of sight.
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && !text.trim() && setOpen(false)}
      className="fade-in flex h-9 max-w-[440px] items-center gap-2 border-b border-[var(--tsr-border-primary)] transition-colors duration-150 focus-within:border-[var(--tsr-interactive-primary)]"
    >
      <input
        autoFocus
        value={text}
        maxLength={CHAT_MAX}
        placeholder="Type your answer"
        aria-label="Your answer"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) (e.preventDefault(), send())
          if (e.key === 'Escape' && !text.trim()) setOpen(false)
        }}
        className="t-p1 min-w-0 flex-1 bg-transparent text-[var(--tsr-text-primary)] outline-none placeholder:text-[var(--tsr-text-subtle)]"
      />
      <button type="button" data-act="chat-send" title="Send" aria-label="Send" disabled={!text.trim()} onClick={send} className="t-focus-gray flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--tsr-text-primary)] transition-colors duration-150 hover:bg-[var(--tsr-bg-elevated)] disabled:pointer-events-none disabled:opacity-40">
        <Fa name="o-paper-airplane" size={18} />
      </button>
    </div>
  )
}

// `orb`: the conversation version's look (v221), as its room: a white page, a title, Ivy's orb (orange while she
// speaks, blue on the candidate's turn and moving with the microphone in its check, green when all is set) and
// her line under it in large type; the checks' controls under that, centred. No name row, no level bars.
export function Setup({ onDone, auto = false, start, browser, control, onStep, call, dock, orb = false }: { onDone: (camId: string, talk: SetupTalk) => void; auto?: boolean; start?: Partial<SetupAt>; browser?: Browser; call?: SetupCall; dock?: SetupDock; control?: { current: SetupControl | null }; onStep?: (s: { next: string; prev: string | null }) => void; orb?: boolean }) {
  const [at, setAt] = useState<SetupAt>({ ...START, ...start })
  // A move to another step, or to the next beat of the welcome, is not a cut: what is on screen fades out, the
  // change is made, and what comes next fades in. Everything else (a device answering, a setting opening) is at once.
  const atRef = useRef(at)
  atRef.current = at
  const [leaving, setLeaving] = useState(false)
  const go = (patch: Partial<SetupAt>) => {
    const turn = (patch.step && patch.step !== atRef.current.step) || (patch.hi && patch.hi !== atRef.current.hi) || (patch.look && patch.look !== atRef.current.look)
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
  // As shown (no cues); `sayLine` is as said, with any cues for the voice (v251).
  const sayLine = say(at)
  const line = plain(sayLine)
  const [said, setSaid] = useState(false)
  // The conversation so far: Ivy's lines as she starts them, and what the candidate answered. It is not shown
  // here; it goes on into the session's chat when the set-up is done.
  const [log, setLog] = useState<SetupTalk>([])
  const reply = (text: string, voice?: boolean) => setLog((l) => [...l, { who: 'you', text, t: now(), ...(voice ? { voice } : {}) }])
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
    void speak(sayLine, (upto) => on && setShown(line.slice(0, upto))).then(() => on && (setSpeaking(false), setSaid(true)))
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
  const listening = at.step === 'mic' && (at.mic === 'listen' || at.mic === 'quiet' || at.mic === 'noname')
  const lit = useMicLevel(listening, micId, () => setTick((n) => n + 1))
  // A voice is a level that stays up for a moment; a click or a bump does not count.
  const loud = useRef(0)
  // A voice was heard in this step (the name may still be to come): the "cannot hear you" setting stays away.
  const voiced = useRef(false)
  // She listens once she has finished asking, so her own line and the room's noise under it are not taken for them.
  useEffect(() => {
    if (!listening || !said) return void (loud.current = 0)
    loud.current = lit >= 5 ? loud.current + 1 : Math.max(0, loud.current - 1)
    // With speech to text she waits for the name (below); the level alone is enough only without it.
    if (loud.current >= 8) voiced.current = true
    if (loud.current >= 8 && (!canDictate || auto)) go({ mic: 'heard' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lit, listening, said])
  // The name (v248, Mani on 1 Dec: "they don't say the name, you have to keep insisting"): what they say is read
  // for a name a moment after they stop. A name moves on to the camera; none, and she asks again, twice; after
  // that she goes on without it. A name that is not the invited one is flagged.
  const canDictate = dictationSupported()
  const nameTimer = useRef(0)
  useDictation(listening && said && canDictate && !auto && !calling, (final, interim) => {
    const words = [final, interim].filter(Boolean).join(' ')
    window.clearTimeout(nameTimer.current)
    if (!words) return
    nameTimer.current = window.setTimeout(() => {
      reply(words, true)
      const n = nameIn(words)
      if (n) {
        if (!sameName(n, CANDIDATE.first)) track('Name Mismatch', { kind: 'setup' })
        setHeardName(n)
        return go({ mic: 'heard', name: n })
      }
      const asks = (atRef.current.asks ?? 0) + 1
      if (asks > 2) return (track('Name Not Given', { kind: 'setup' }), go({ mic: 'heard' }))
      go({ mic: 'noname', asks })
    }, 1500)
  })
  useEffect(() => () => window.clearTimeout(nameTimer.current), [])
  // Nothing heard eight seconds after she asked: the microphone setting comes up, and she keeps listening.
  useEffect(() => {
    if (at.step !== 'mic' || at.mic !== 'listen' || !said) return
    const t = window.setTimeout(() => !voiced.current && go({ mic: 'quiet' }), 8000)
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
  // Only when it is not already on it: giving a video its own stream again makes it load afresh, and this runs
  // on every word Ivy types, which made the picture flicker.
  useLayoutEffect(() => {
    if (video.current && pic && video.current.srcObject !== pic) video.current.srcObject = pic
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
    if (at.step === 'mic' && at.mic !== 'asking') return (reply(`I am ${CANDIDATE.first}.`, true), go({ mic: 'heard', name: CANDIDATE.first }))
    if (at.step === 'camera' && at.cam === 'idle') return void askCam()
    if (at.step === 'camera' && at.cam === 'on' && at.look !== 'seen') return go({ look: 'seen' })
    if (at.step === 'camera' && at.cam !== 'asking') return go({ step: 'ready' })
    if (at.step === 'ready') return onDone(camId, log)
  }
  const nextIs = at.step === 'welcome' ? (at.hi === 'welcome' ? 'Who Ivy is' : 'Sound check') : at.step === 'sound' ? 'Microphone' : at.step === 'mic' ? (at.mic === 'idle' ? 'Allow the microphone' : at.mic === 'heard' ? 'Camera' : 'Heard') : at.step === 'camera' ? (at.cam === 'idle' ? 'Allow the camera' : at.cam === 'on' && at.look !== 'seen' ? 'Seen' : 'All set') : 'Begin'
  // One move back: to the start of the check before this one. The first screen has nothing behind it.
  const backward = () => {
    if (at.step === 'ready') return go({ step: 'camera' })
    if (at.step === 'camera') return go({ step: 'mic', mic: 'idle', name: undefined, asks: 0 })
    if (at.step === 'mic') return go({ step: 'sound', sound: 'ask', mic: 'idle', name: undefined, asks: 0 })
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
  const micUp = at.step === 'mic' && (at.mic === 'listen' || at.mic === 'quiet' || at.mic === 'noname' || at.mic === 'heard')
  const camUp = (at.step === 'camera' || at.step === 'ready') && at.cam === 'on'
  // Looking at the picture, five times a second: how bright it is, and how much of it changed since the last
  // look. Each look is a small copy of the picture in grey, 48 by 36, every cell the average of a patch, so the
  // grain of a webcam in poor light does not count as change. A cell has changed when it moved by a tenth of the
  // picture's brightness (so a dim room counts as readily as a bright one). A wave is a part of the picture
  // changing in three looks of the last six; someone sitting, breathing or leaning changes far less.
  // A story that opens on one of these states holds it.
  const guide = useRef<HTMLSpanElement>(null)
  const watching = at.step === 'camera' && at.cam === 'on' && at.look !== 'seen' && said && !calling && start?.look === undefined
  useEffect(() => {
    if (!watching) return
    const W = 48
    const H = 36
    const S = 4
    const c = document.createElement('canvas')
    c.width = W * S
    c.height = H * S
    const x = c.getContext('2d', { willReadFrequently: true })
    let prev: Float32Array | null = null
    const hits: boolean[] = []
    let dim = 0
    const since = Date.now()
    const id = window.setInterval(() => {
      const v = video.current
      if (!x || !v || v.readyState < 2) return
      x.drawImage(v, 0, 0, W * S, H * S)
      const d = x.getImageData(0, 0, W * S, H * S).data
      const g = new Float32Array(W * H)
      let sum = 0
      for (let cy = 0; cy < H; cy++)
        for (let cx = 0; cx < W; cx++) {
          let a = 0
          for (let y = 0; y < S; y++)
            for (let xx = 0; xx < S; xx++) {
              const k = ((cy * S + y) * W * S + cx * S + xx) * 4
              a += d[k] * 0.3 + d[k + 1] * 0.6 + d[k + 2] * 0.1
            }
          sum += g[cy * W + cx] = a / (S * S)
        }
      const bright = sum / g.length
      const step = Math.min(24, Math.max(8, bright * 0.1))
      let changed = 0
      if (prev) for (let k = 0; k < g.length; k++) if (Math.abs(g[k] - prev[k]) > step) changed++
      const share = prev ? changed / g.length : 0
      prev = g
      hits.push(share > 0.015)
      if (hits.length > 6) hits.shift()
      // The outline answers to movement, so the candidate can tell she is watching.
      guide.current?.style.setProperty('--seen', String(Math.min(1, share / 0.03)))
      dim = bright < 36 ? dim + 1 : 0
      const now = atRef.current.look
      // One verdict per watch: the change of state starts a new one.
      const settle = (look: SetupAt['look']) => (window.clearInterval(id), go({ look }))
      if (hits.filter(Boolean).length >= 3) return settle('seen')
      if (dim >= 5 && now !== 'dark') return settle('dark')
      if (now === 'dark' && bright >= 48) return settle('wait')
      if (now === 'wait' && Date.now() - since > 8000) settle('still')
    }, 200)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watching, at.look])
  const [diag, setDiag] = useState(false)
  const trouble = <Trouble onDiagnostics={() => (track('Diagnostics Opened', { step: at.step }), setDiag(true))} />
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
  }, [])
  // Reported: that the set-up opened, each check as it passes or fails (with why), and that it is done, with how
  // long it took. Only what changes is reported, so a set-up opened part-way (a story, a step back) says nothing
  // about the steps before it. Not during the call: the set-up's screen is only the place it is held.
  const seen = useRef<SetupAt | null>(null)
  const opened = useRef(Date.now())
  useEffect(() => {
    const was = seen.current
    seen.current = at
    if (call) return
    if (!was) return void track('Setup Opened', { step: at.step })
    if (was.step !== at.step) {
      if (was.step === 'sound') track('Setup Check Passed', { check: 'sound', needed_help: was.sound === 'help' })
      if (at.step === 'ready') track('Setup Completed', { seconds: secondsSince(opened.current), camera_seen: was.look === 'seen' })
    }
    if (was.sound !== at.sound && at.sound === 'help') track('Setup Check Failed', { check: 'sound', reason: 'not heard' })
    if (was.mic !== at.mic) {
      if (at.mic === 'heard') track('Setup Check Passed', { check: 'microphone' })
      if (at.mic === 'blocked' || at.mic === 'none' || at.mic === 'quiet') track('Setup Check Failed', { check: 'microphone', reason: at.mic })
    }
    if (was.cam !== at.cam && (at.cam === 'blocked' || at.cam === 'none')) track('Setup Check Failed', { check: 'camera', reason: at.cam })
    if (was.look !== at.look) {
      if (at.look === 'seen') track('Setup Check Passed', { check: 'camera' })
      if (at.look === 'dark' || at.look === 'still') track('Setup Check Failed', { check: 'camera', reason: at.look })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at])
  const docked = wide && camUp && at.step === 'ready'
  // The top bar is there on every step, as on every page of the flow: the logo alone at first; the picture goes
  // into it when the camera check is done; the timer comes later, when the walkthrough of the workspace is over.
  const bar = !dock?.shell
  // Where the picture is: large in the column; small in the top bar; or, pressed out of the bar, a tile in the
  // corner of the window.
  const pinned = useSelfPinned()
  const where: 'large' | 'bar' | 'corner' = !docked ? 'large' : pinned ? 'corner' : 'bar'
  // The picture travels there: it is drawn in its new place and played from where it was (300 ms).
  const tile = useRef<HTMLDivElement>(null)
  const was = useRef<{ where: string; box: DOMRect | null }>({ where, box: null })
  useLayoutEffect(() => {
    const el = tile.current
    const now = el?.getBoundingClientRect() ?? null
    const prev = was.current
    if (el && now && prev.box && prev.where !== where && now.width > 0) {
      el.animate(
        [
          { transformOrigin: 'top left', transform: `translate(${prev.box.left - now.left}px, ${prev.box.top - now.top}px) scale(${prev.box.width / now.width}, ${prev.box.height / now.height})` },
          { transformOrigin: 'top left', transform: 'none' },
        ],
        { duration: 300, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
      )
    }
    was.current = { where, box: now }
  })
  // What changes from step to step fades out before the change and in after it.
  const turn = `transition-opacity duration-200 ease-out ${leaving ? 'opacity-0' : 'opacity-100'}`

  // The pieces the screen is made of.
  const head = (
    // Who is speaking: her orb (its light moving while she speaks), her name, and what she is. One row; her
    // line under it shows when she speaks.
    <div data-ivy-head className="flex items-center gap-2">
      <IvyMark size={24} state={call ? call.ivy : speaking ? 'speaking' : listening ? 'listening' : 'quiet'} />
      <span className="t-h5 text-[var(--tsr-text-primary)]">Ivy</span>
      <span className="t-p3 text-[var(--tsr-text-body)]">AI agent</span>
    </div>
  )
  // The three checks: done, in hand, to come. They are not shown before the first check starts.
  const checks = idx >= 0 && (
    <ol data-setup-steps className={`flex flex-wrap items-center gap-x-5 gap-y-2 t-p3 ${orb ? 'justify-center' : ''}`}>
      {(['Sound', 'Microphone', 'Camera'] as const).map((name, i) => (
        <li key={name} data-state={i < idx ? 'done' : i === idx ? 'now' : 'todo'} className={`flex items-center gap-1.5 ${i === idx ? 'font-medium text-[var(--tsr-text-primary)]' : 'text-[var(--tsr-text-body)]'}`}>
          {/* Done is a green tick, to come is an empty ring, and the one in hand is a yellow dot: a dot, not a
              ring with a dot in it, which reads as something selected. */}
          <span aria-hidden className={`flex h-3.5 w-3.5 items-center justify-center rounded-full ${i < idx ? 'text-[var(--tsr-success-strong)]' : i === idx ? '' : 'border-[1.5px] border-[var(--tsr-border-primary)]'}`}>
            {i < idx ? <Fa name="o-check" size={12} /> : i === idx ? <span data-now-dot className="pulse-dot h-2 w-2 rounded-full bg-[var(--tsr-yellow-text)]" /> : null}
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
    <div ref={tile} data-setup-tile={where === 'large' ? 'large' : where === 'bar' ? 'docked' : 'corner'} data-look={at.step === 'camera' ? at.look : undefined} className={where === 'bar' ? 'flex' : where === 'corner' ? 'w-full' : orb ? 'relative aspect-[16/10] h-full max-h-[325px] max-w-full' : `relative w-full ${call ? 'max-w-[min(360px,38vh)]' : 'max-w-[min(520px,max(200px,calc(134vh-580px)))]'}`}>
      {/* In the top bar it is the small picture (64 by 36), with no name on it; in the column it is the large
          one; in the corner it is the S tile. */}
      <VideoTile
        on={!!pic}
        {...(where === 'bar' ? { avatar: <Fa name="o-video-camera-slash" size={16} className="text-[var(--tsr-text-body)]" /> } : { name: CANDIDATE.name, initials: CANDIDATE.initials, avatarPx: 64, ...(tools ? { mic: tools.micOn ? ('on' as const) : ('off' as const) } : {}) })}
        className={where === 'bar' ? 'h-9 w-16 rounded-md!' : where === 'corner' ? 'aspect-[284/172] w-full' : orb ? 'h-full w-full' : 'aspect-[16/10] w-full'}
        data-setup-picture=""
      >
        <video ref={video} autoPlay muted playsInline disablePictureInPicture disableRemotePlayback className="h-full w-full object-cover [transform:scaleX(-1)]" />
      </VideoTile>
      {/* While Ivy is looking: where the face goes. It leaves once she has seen the candidate. */}
      {!docked && at.step === 'camera' && (
        <span ref={guide} aria-hidden data-setup-guide className={`setup-guide pointer-events-none absolute left-1/2 top-[8%] h-[72%] aspect-[3/4] -translate-x-1/2 rounded-[50%] border-2 border-dashed transition-opacity duration-300 ${at.look === 'seen' ? 'opacity-0' : 'opacity-100'}`} />
      )}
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

  // What the candidate can answer or press at this point, under Ivy's line.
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
          {playNotes}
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
          {/* Continue comes once she has seen the candidate. If she cannot, they may still go on. */}
          {at.look === 'seen' && (
            <TsrButton type="primary" data-act="setup-next" onClick={() => go({ step: 'ready' })}>
              Continue
            </TsrButton>
          )}
          {at.look === 'still' && (
            <TsrButton data-act="setup-anyway" onClick={() => go({ step: 'ready' })}>
              Continue anyway
            </TsrButton>
          )}
          {cams.length > 1 && !pickCam && <TsrButton onClick={() => setPickCam(true)}>Use another camera</TsrButton>}
        </Actions>
      )}
      {at.step === 'ready' && !call && !orb && (
        <Actions>
          <TsrButton type="primary" data-act="setup-begin" onClick={() => onDone(camId, log)}>
            Continue
          </TsrButton>
        </Actions>
      )}
    </>
  )

  // On the call: what Ivy is waiting for, while she listens. When it is the candidate's turn to speak: their orb,
  // blue, where a microphone icon was, still while she waits and moving while they speak, with "Ivy is listening"
  // beside it. Their words are not shown (v273, Mani on 3 Dec: a word heard wrong on screen makes the candidate
  // think that is what went wrong, and they repeat themselves): the moving orb is the sign she hears them.
  const callTurn: Turn = !call ? null : call.ivy === 'speaking' ? 'ivy' : call.state === 'listening' || call.ivy === 'listening' ? (call.voice || call.you ? 'hearing' : 'you') : null
  const waiting =
    call &&
    (call.voice || call.state) &&
    (call.voice || call.state === 'listening' ? (
      <div data-listening="listening" className="flex items-start gap-2">
        <YouOrb size={16} speaking={!!call.you || !!call.voice} className="mt-px" />
        <p className="t-p3 text-[var(--tsr-text-body)]">{call.voice || call.you ? 'Ivy is listening to you' : 'Ivy is listening'}</p>
      </div>
    ) : (
      <p data-listening={call.state} className="flex items-center gap-2 t-p3 text-[var(--tsr-text-body)]">
        <Fa name={call.state === 'camera' ? 'o-video-camera-slash' : 'o-microphone-slash'} size={13} className="text-[var(--tsr-error-strong)]" />
        {call.state === 'camera' ? 'Turn your camera on to continue' : 'You are muted'}
      </p>
    ))
  const controls = tools && (
    <div data-call-controls className="flex h-13 items-center gap-3">
      {tools.controls}
    </div>
  )

  // A check that did not go through: its diagnostics show under the step.
  const failing = !call && ((at.step === 'sound' && at.sound === 'help') || (at.step === 'mic' && (at.mic === 'blocked' || at.mic === 'none' || at.mic === 'quiet')) || (at.step === 'camera' && (at.cam === 'blocked' || at.cam === 'none' || (at.cam === 'on' && (at.look === 'still' || at.look === 'dark')))))
  // In the orb look, a step with something to show (the picture, the browser's help, a field, the diagnostics)
  // has the orb small and beside Ivy's line, not over it, so all of it fits the window (Aswin: "resize the orb
  // and align the caption horizontally with the orb to fit in the setup components").
  const busy = orb && (!!call?.show || (camUp && !docked) || (at.step === 'mic' && at.mic === 'blocked') || (at.step === 'camera' && at.cam === 'blocked') || failing || (at.step === 'sound' && at.sound === 'help') || (micUp && at.mic === 'quiet'))
  // The orb and Ivy's line move only when the layout changes between those two (v224: "the orb shouldn't move up
  // and down"): played from where they were to where they are (300 ms, the same ease as the picture's), the orb
  // at its new size from the start (v227). Within a layout nothing over the line changes height, so the orb stays put.
  const orbBig = useOrbSize(rootRef, 800)
  const orbEl = useRef<HTMLSpanElement>(null)
  const lineEl = useRef<HTMLDivElement>(null)
  const flip = useRef<{ busy: boolean; orb: DOMRect | null; line: DOMRect | null }>({ busy, orb: null, line: null })
  useLayoutEffect(() => {
    if (!orb) return
    const o = orbEl.current?.getBoundingClientRect() ?? null
    const l = lineEl.current?.getBoundingClientRect() ?? null
    const was = flip.current
    if (was.busy !== busy && was.orb && o && o.width > 0) {
      const ease = { duration: 300, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' }
      // Centre to centre, and faded in at its new size: no scaling, as orb-ui measures its sphere from its box on
      // screen and a scale while it measures leaves it the wrong size (v227).
      orbEl.current!.animate([{ transform: `translate(${was.orb.left + was.orb.width / 2 - (o.left + o.width / 2)}px, ${was.orb.top + was.orb.height / 2 - (o.top + o.height / 2)}px)`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], ease)
      if (was.line && l) lineEl.current!.animate([{ transform: `translate(${was.line.left - l.left}px, ${was.line.top - l.top}px)` }, { transform: 'none' }], ease)
    }
    flip.current = { busy, orb: o, line: l }
  })
  // In the orb look there is no Continue: once Ivy has said the set-up is done, the interview starts by itself
  // (v224: "no need for continue button start seamlessly after setup is done"). The room has the same title,
  // orb and line in the same places, so only the words change.
  useEffect(() => {
    if (!orb || call || at.step !== 'ready' || !said) return
    const t = window.setTimeout(() => onDone(camId, log), 700)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orb, call, at.step, said])
  const root = { 'data-setup': at.step, 'data-mic': at.mic, 'data-cam': at.cam, 'data-sound': at.sound, ...(call ? { 'data-call': call.ivy } : {}) }

  return (
    <div ref={rootRef} {...root} className={`absolute inset-0 z-40 flex ${call?.pane ? 'flex-row' : 'flex-col'} ${orb ? 'overflow-hidden bg-[var(--tsr-bg-surface)]' : 'overflow-auto bg-[var(--tsr-bg-muted)]'}`}>
      {/* The column hangs from a fixed height, not from the middle: Ivy stays where she is from step to step,
          whatever is under her line. */}
      {/* The session's top bar, the one the workspace has. It comes when the camera check is done: the picture
          goes into it, small, with the microphone, camera and settings beside it, where it stays for the rest
          of the session. On the call it has the recording timer and Leave as well; before the call the timer's
          room is kept, so the picture does not shift when the timer starts. On a narrow window the picture
          stays in the column and the bar comes with the call. The page's own colour shows through it. */}
      {bar && (
        <SessionBar
          className="absolute inset-x-0 top-0 z-10"
          timer={call?.timer}
          media={
            docked && (
              <SelfView
                controls={tools?.barControls ?? tools?.controls}
                thumb={where === 'bar' ? picture : null}
                preview={
                  <VideoTile on={!!pic} name={CANDIDATE.name} initials={CANDIDATE.initials} avatarPx={64} {...(tools ? { mic: tools.micOn ? ('on' as const) : ('off' as const) } : {})} className="aspect-[284/172] w-full">
                    <SelfVideo stream={pic} />
                  </VideoTile>
                }
              />
            )
          }
        />
      )}
      {/* The column is as tall as the page. Nothing in it moves from step to step: Ivy's line has the room of its
          longest (three lines, four on a phone) from the start, so what comes under it starts at one height
          whatever she says; and the row of checks is held at the foot of the page, whatever is over it. The
          camera's picture is as large as leaves room for the button under it and that row, so the page does
          not grow when the button comes. */}
      {/* In the orb look everything fits the window, with no scrolling (v222): the column is the window's height
          under the bar, and the camera's picture takes the height that is left. */}
      <div className={orb ? 'relative mx-auto flex min-h-0 w-full max-w-[960px] flex-1 flex-col items-center px-5 pb-[clamp(0.5rem,2vh,1rem)] pt-[calc(4rem+clamp(0.5rem,3vh,2rem))] text-center' : 'relative mx-auto flex w-full max-w-[560px] shrink-0 grow flex-col px-5 pb-8 pt-[max(6rem,16vh)]'}>
        {/* Once the bar at the top is there it names the assessment; this line keeps its room, so nothing moves. */}
        {!orb && (
          <p className={`t-p3 mb-6 text-[var(--tsr-text-body)] ${bar ? 'invisible' : ''}`}>
            {META.role} assessment · {COMPANY}
          </p>
        )}
        {orb ? (
          <>
            <h1 className="t-h1 text-[var(--tsr-text-primary)]">{call?.title ?? (call?.show || call?.pane || call?.me ? 'Getting to know you' : at.step === 'ready' ? 'All set! Let’s begin' : 'Let’s get you ready for your interview')}</h1>
            {/* Side by side, the orb sits at the top of the row: a line of three rows grows downward, the orb stays. */}
            <div data-setup-head={busy ? 'row' : 'column'} className={busy ? 'mt-[clamp(0.5rem,3vh,1.5rem)] flex w-full max-w-[760px] items-center gap-6 text-left' : 'flex flex-col items-center'}>
              <div data-setup-orb className={`flex shrink-0 items-center justify-center ${busy ? '' : 'py-[clamp(0.25rem,2vh,1rem)]'}`}>
                <span ref={orbEl} className="flex">
                {/* On the call (coding's opening, v230) the orb is Ivy's: orange while she speaks, blue while she
                    listens, moving with the microphone (it opens its own level, the microphone being allowed). */}
                {call?.me ? (
                  // Ivy and the candidate, the two ends of the call (v333). Her aura while she speaks, theirs while
                  // she listens; the arrows between say it goes both ways.
                  <span data-call-pair className="flex items-center gap-[clamp(1rem,3vw,2.5rem)]">
                    <IvyOrb turn="ivy" speaking={call.ivy === 'speaking'} quiet={call.ivy !== 'speaking'} size={busy ? ORB_SMALL : orbBig} />
                    <Fa name="o-arrows-right-left" size={16} className="text-[var(--tsr-text-subtle)]" />
                    <YouDisc size={busy ? ORB_SMALL : orbBig} live={call.ivy === 'listening' && call.state === 'listening'}>
                      {call.me}
                    </YouDisc>
                  </span>
                ) : call ? (
                  <IvyOrb turn={call.ivy === 'speaking' ? 'ivy' : call.ivy === 'listening' ? 'you' : 'ivy'} speaking={call.ivy === 'speaking'} size={busy ? ORB_SMALL : orbBig} />
                ) : (
                  <IvyOrb turn={at.step === 'ready' && !speaking ? 'done' : speaking ? 'ivy' : 'you'} speaking={speaking} level={listening ? lit / BARS : 0} size={busy ? ORB_SMALL : orbBig} />
                )}
                </span>
              </div>
              <div ref={lineEl} className={`min-w-0 ${busy ? 'flex h-[110px] flex-1 items-center' : 'w-full max-w-[900px]'}`}>
                <TwoLines data-setup-line lh={busy ? 36 : 45} className={`${busy ? 't-n2 w-full' : 't-n1'} text-[var(--tsr-text-tertiary)] ${turn}`}>
                  {/* Her line only, never the candidate's words (v273): while they answer, her question stays and the
                      status under it shows she is listening. */}
                  {call ? (
                    call.ivy === 'speaking' && call.full ? (
                      <Spoken text={call.full} upto={call.line.length} />
                    ) : (
                      call.line
                    )
                  ) : speaking ? (
                    <Spoken text={line} upto={shown.length} />
                  ) : (
                    line
                  )}
                </TwoLines>
              </div>
            </div>
          </>
        ) : (
          <div className="mb-4">{head}</div>
        )}
        {/* Her line holds the room it needs from the start, so the controls under it do not move as it is typed. */}
        {orb ? null : call ? (
          // On the call her lines are of different lengths: room for four is kept, so what is under them stays
          // where it is. The line she is on is whole from her first word, the word she is on marked.
          <p data-setup-line data-ivy-line className="setup-line min-h-[8rem] text-[var(--tsr-text-primary)] sm:min-h-[9.5rem]">
            {call.ivy === 'speaking' && call.full ? <Spoken text={call.full} upto={call.line.length} /> : call.line}
          </p>
        ) : (
          <p data-setup-line className={`setup-line min-h-[8rem] text-[var(--tsr-text-primary)] sm:min-h-[7.125rem] ${turn}`}>{speaking ? <Spoken text={line} upto={shown.length} /> : line}</p>
        )}

        <div data-setup-body className={`flex flex-col ${orb ? 'mt-[clamp(0.5rem,2.5vh,1.5rem)] min-h-0 w-full max-w-[520px] flex-1 items-center gap-[clamp(0.5rem,2vh,1rem)] text-left' : 'mt-6 gap-4'} ${turn}`}>
          {/* What the step needs to show or set, only when it is needed, then what can be answered. */}
          {at.step === 'sound' && at.sound === 'help' && speakerField}
          {/* Blocked: the two presses that turn it back on, in pictures, for the candidate's browser. */}
          {at.step === 'mic' && at.mic === 'blocked' && <PermissionHelp device="microphone" browser={browser} />}
          {micUp && (
            <>
              {at.mic === 'quiet' && micField}
              {!orb && level}
            </>
          )}
          {at.step === 'camera' && at.cam === 'blocked' && <PermissionHelp device="camera" browser={browser} />}
          {camUp && !docked && (orb ? <div className="flex min-h-0 w-full flex-1 justify-center">{picture}</div> : picture)}
          {camUp && at.step === 'camera' && pickCam && camField}
          {call ? (
            <>
            {/* Two lines of room, always: a long answer shows its newest words. */}
            {/* In the orb look her line and the candidate's words are under the orb, so only a held call's notice
                (muted, camera off) shows here. */}
            {/* In the orb look, whose turn it is under her line, with the audio signal (v273). */}
            {call.show}
            {(!orb || (call.state && call.state !== 'listening' && !call.voice)) && <div className="flex h-12 items-start overflow-hidden">{waiting}</div>}
            {/* While she waits, the answer can be typed as well, for whoever asks to: a quiet link, and a line to
                write on in its place once it is pressed. Talking is what the screen is for. */}
            {/* Not in the orb look (v234: "this not needed since its going to be interactive"): the call is spoken. */}
            {!orb && call.answer && call.state && call.state !== 'camera' && <TypeAnswer onSend={call.answer} />}
            </>
          ) : (
            replies
          )}
          {/* A check that did not go through: diagnostics, and who to write to. */}
          {failing && <div data-setup-negative>{trouble}</div>}
        </div>

        {/* On a narrow window the picture stays in the column, and on the call the controls come under it. */}
        {/* In the orb look the call has no controls under the line (v233: "what is the cam n setting icon doing
            here?"): the orb and Ivy's line are the whole screen. */}
        <div className={call ? 'mt-4' : orb ? 'shrink-0 pt-6' : 'mt-auto pt-8'}>{call ? !docked && !orb && <div className="max-w-[min(360px,38vh)] min-w-[220px]">{controls}</div> : checks}</div>
      </div>
      {call?.pane && (
        // Under the top bar (64), so the bar's picture and settings stay in view; from the top where there is no bar
        // (Coding 3, v295: "the top is cut").
        <aside data-push-pane className={`intro-in relative z-10 ${bar ? 'mt-16' : ''} flex w-[400px] shrink-0 flex-col border-l border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] max-[900px]:w-[320px]`}>
          {call.pane}
        </aside>
      )}
      {/* Whose turn it is, in one place (v333, Mani on 8 Dec: "Ivy speaking could be in the bottom left ... it can be
          a little distracting if you keep changing it"): the call's bottom left, whatever is on screen. */}
      {orb && call && <TurnStatus pill turn={callTurn} className="absolute bottom-5 left-6 z-20" />}
      {diag && <Diagnostics onClose={() => setDiag(false)} />}
      {/* The picture kept in the corner: where it is at the foot of the chat's column beside the workspace (bottom
          right, in a column 328 wide, 300 on a window under 1000), so it does not move when the workspace comes. */}
      {where === 'corner' && (
        <div data-setup-dock className="absolute bottom-0 right-0 z-10 w-[328px] border-l border-transparent max-[1000px]:w-[300px]">
          <SelfCard controls={tools?.controls}>{picture}</SelfCard>
        </div>
      )}
    </div>
  )
}

const Actions = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap items-center gap-3">{children}</div>
