import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Fa, TsrBubble, TsrButton, TsrIconButton, TsrModal } from './tessera'
import { Workspace, TESTS, PREVIEW, TERMINAL, previewWin, type Hand } from './Workspace'
import { TestsPane, type Running } from './Tests'
import { counted, taskPass, RUN_MS } from './testrun'
import { Stage, SelfVideo, type Cue } from './Stage'
import { IvyFace } from './IvyVideo'
import { useTavus } from './tavus'
import { useRetell } from './retell'
import { useMicSpeaking } from './level'
import { DeviceSettings, Lobby } from './Lobby'
import { PAGE_HEADER, PushPaneHeader, VideoTile, WORKSPACE_STRIP } from './RealTime'
import { CANDIDATE, COMPANY, DEMO_EDITS, DEMO_FILE, DEMO_PLAY, HELP_TOPICS, ROLE, STARTER, STEPS, TASKS, type File, type RunResult, type StepId } from './task'
import { runTests } from './sandbox'
import { elevenReady, isMuted, isPaused, prefetchAll, setMuted, setPaused, silence, speak, stopSpeaking, unsilence, wait } from './speech'
import { dictationSupported, useDictation, useVoiceEnd, useWakeWord } from './dictation'

type Phase = 'hello' | 'coding' | 'wrap' | 'done'
type IvyState = 'speaking' | 'listening' | 'quiet'
// The thread in the Ivy pane: what Ivy said, what the candidate said, and what happened in the workspace.
type Line = { who: 'ivy' | 'you' | 'event'; text: string; t: string; tone?: 'ok' | 'warn' }
// What the ring sits on: a part of the workspace, or one row of the file tree ('file:README.md', 'dir:src').
type Spot = 'self' | 'call' | 'newtab' | 'controls' | 'files' | 'tasks' | 'run' | 'console' | 'preview' | 'editor' | `file:${string}` | `dir:${string}` | null

// From the conversation to the workspace there is a wait while the environment starts. In production this is a VM, warmed up
// from the moment the conversation begins, so the wait is whatever is left of the warm-up; here it is 5 to 8 seconds, a
// different length each time, as it is in practice. `?warmup=6000` fixes it, `?warmup=0` skips it.
const warmupMs = () => {
  const q = new URLSearchParams(window.location.search)
  if (q.has('warmup')) return Math.max(0, Number(q.get('warmup')) || 0)
  return 5000 + Math.round(Math.random() * 3000)
}
// After each finished step Ivy used to say the next one. Off: she comes in when the candidate raises a hand. The demo, which
// plays a candidate who waits for her, keeps them.
const CHECK_IN = false
// Every fixed line Ivy says, fetched from ElevenLabs ahead of time so nothing waits on the network.
// The opening: Ivy greets the candidate, says what she is and what kind of interview this is, asks one
// general question, and only then moves to the coding part.
const GREET = `Hi, I'm Ivy. Welcome to your interview with ${COMPANY} for the ${ROLE.toLowerCase()} role.`
const AI_NOTE = 'I am an AI agent, and I run this interview. This session is being recorded for the recruitment team. It is a coding interview: you work in a real workspace, and I ask you a few questions along the way.'
const ASK_INTRO = 'Before we get to the code, tell me a little about yourself and the work you have been doing.'
const THANKS = 'Thank you. Good to have you here.'
const TO_CODING = 'Now to the coding part. It is one small project with three tickets.'
// What the candidate would say about themselves; the demo and the flow control use it.
const DEMO_INTRO = `I'm a front-end developer with four years in React. Most recently I rebuilt the booking flow for a travel product and moved its tests to Testing Library. I like the part where design meets code.`
// What Ivy says off script: when the candidate raises a hand, and when their camera has been off for a while.
const HAND_YES = 'Yes, go ahead.'
const HAND_NOTED = 'Thanks. I have noted that.'
const CAMERA_ASK = 'Your camera is off. Please turn it on.'
// What Ivy says when the workspace comes up: the brief is the README, where the tools are, and how to reach her. She does
// not tour the project's own files or folders (not every project has the same ones), and she comes back only when the
// candidate raises a hand.
const WS_README = 'This is your workspace. The README is open in the editor, and everything you need for this task is in it.'
const WS_CALL = 'I will be available throughout the session. While you work on this task I will be monitoring your progress, and I may ask you a few questions along the way. You can ask me anything too: just say my name, Ivy, or raise your hand.'
const WAKE_YES = 'Yes, I am here.'
// What Ivy says on her own while the candidate works. Questions, never hints: the task is independent work.
const IDLE_LINES = [
  'Still with me? Tell me what you are trying right now.',
  'How is it going? Walk me through what you are thinking.',
  'I am not seeing much movement. What part are you on?',
  'Take your time. Tell me where you are with it.',
]
const AWAY_LINE = 'Please come back to the assessment window. For this task, please stay in the app.'
const AWAY_AGAIN = 'You have left the window again. Please stay in the app while you work on this task.'
const WS_TOOLS = 'Above the editor, the plus opens a new tab, and from there you can open any tool you need.'
const WS_TERMINAL = 'There is a Terminal, to run commands.'
const WS_PREVIEW = 'A Preview, to see your app running.'
const WS_MORE = 'And Problems, Search and Changes. Open as many as you like.'
const WS_BAR = 'You can run your tests and submit from the bar at the bottom. Go ahead and get started.'
const LINES = [
  HAND_YES,
  HAND_NOTED,
  CAMERA_ASK,
  GREET,
  AI_NOTE,
  ASK_INTRO,
  THANKS,
  TO_CODING,
  WS_README,
  WS_CALL,
  WS_TOOLS,
  WS_TERMINAL,
  WS_PREVIEW,
  WS_MORE,
  WS_BAR,
  WAKE_YES,
  ...IDLE_LINES,
  AWAY_LINE,
  AWAY_AGAIN,
  'Thanks, your work is in. Four short questions, then we are done. First: summarise the changes you made and the problem they address.',
  'Did you use any tool or assistant to get there? What did it produce that you kept, changed or rejected?',
  'How did you verify that the result works?',
  'And what would you improve next, and why?',
  `That is the end of the task. Your code, the runs and your answers are saved for the ${COMPANY} team. They will be in touch within three working days. Thanks, and good luck.`,
]
// The code a run is about: everything the tests can see.
const codeOf = (files: File[]) => files.filter((f) => f.language === 'javascript').map((f) => `${f.name}\n${f.value}`).join('\n')
const clock = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
const mmss = (s: number) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`

// The task in Replit's shape: Ivy in the agent pane on the left, the workspace in the middle, files on the
// right. Ivy drives the script; the candidate works and answers. With `demo` on, the candidate's part is
// played too, so the whole session records as a video.
// The presenter's bar stays open when Previous opens the session again.
let barOpen = false
// The session can open at any step of the flow (see FLOW): the state a candidate would have reached by then
// is put in place. The flow control's Previous uses it, and so do `?at=task` and `?at=wrap`.
const filesAt = (step: number): File[] => {
  // Tickets fixed before this step: ticket 1 by step 9, ticket 2 by step 10, all three from step 11 on.
  const fixed = Math.max(0, Math.min(step - 8, TASKS.length))
  let code = STARTER.find((f) => f.name === DEMO_FILE)!.value
  for (const edits of DEMO_EDITS.slice(0, fixed)) for (const e of edits) code = code.replace(e.find, () => e.replace)
  return fixed ? STARTER.map((f) => (f.name === DEMO_FILE ? { ...f, value: code } : f)) : STARTER
}

export function Session({ demo, from, t0, onBack }: { demo: boolean; from?: number; t0?: number; onBack?: (step: number, clock: number) => void }) {
  // `?at=task` opens straight into the unlocked workspace, `?at=wrap` at the questions, `?at=9` at step 9 of the
  // flow: for checking parts without playing what comes before.
  const jump = new URLSearchParams(window.location.search).get('at')
  // The step the session opens at; 0 is the Join screen.
  const start = from ?? (jump === 'wrap' ? 12 : jump === 'task' ? 5 : Math.max(0, Math.min(Number(jump) || 0, 13)))
  const [phase, setPhase] = useState<Phase>(start >= 13 ? 'done' : start >= 12 ? 'wrap' : start >= 4 ? 'coding' : 'hello')
  const [files, setFiles] = useState<File[]>(() => filesAt(start))
  const [active, setActive] = useState(start >= 8 ? TESTS : start >= 7 ? PREVIEW : start >= 6 ? TERMINAL : 'README.md')
  // From step 8 on there is a run behind the candidate; it is made on the way in.
  const [seeding, setSeeding] = useState(start >= 8)
  const [run, setRun] = useState<RunResult | null>(null)
  // A run in progress in the Tests tab; the result lands in `run` when its last step is done.
  const [running, setRunning] = useState<Running | null>(null)
  const pendingRun = useRef<Promise<RunResult> | null>(null)
  // Ends the on-screen part of a run at once, for the flow control.
  const finishRun = useRef<(() => void) | null>(null)
  // The last finished run: the task the candidate was on, and the code it ran against.
  const [last, setLast] = useState<{ result: RunResult; taskAt: number; code: string } | null>(null)
  // Tasks go in order: the candidate is on this one until it passes and they proceed.
  const [taskAt, setTaskAt] = useState(Math.max(0, Math.min(start - 9, TASKS.length - 1)))
  const taskAtRef = useRef(taskAt)
  taskAtRef.current = taskAt
  const lastRef = useRef(last)
  lastRef.current = last
  // From scratch: the steps the candidate has completed, in the sandbox's own terms.
  const [installed, setInstalled] = useState(start >= 6)
  const [devRunning, setDevRunning] = useState(start >= 7)
  const [committed, setCommitted] = useState(false)
  const script = useRef<((cmd: string) => void) | null>(null)
  const [ivy, setIvy] = useState<IvyState>('quiet')
  const ivyRef = useRef<IvyState>('quiet')
  ivyRef.current = ivy
  const [caption, setCaption] = useState('')
  const [lines, setLines] = useState<Line[]>([])
  const [spot, setSpot] = useState<Spot>(null)
  const [submitted, setSubmitted] = useState(start >= 12)
  const [confirm, setConfirm] = useState(false)
  const [openTask, setOpenTask] = useState<string | null>(null)
  // The steps are one line of progress; the list opens on a click.
  const [stepsOpen, setStepsOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(true)
  const [leaving, setLeaving] = useState(false)
  // The candidate ended the session with Leave, as against reaching the end of it.
  const [leftEarly, setLeftEarly] = useState(false)
  const startedAt = useRef(t0 ?? Date.now())
  // Below 1100px the files pane goes; the tree is reachable through the tabs.
  const [narrow, setNarrow] = useState(window.innerWidth < 1100)
  useEffect(() => {
    const on = () => setNarrow(window.innerWidth < 1100)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  const listenResolve = useRef<((text?: string) => void) | null>(null)
  const [micOn, setMicOn] = useState(true)
  // The candidate answers by voice; there is no message box. While Ivy listens and the mic is on, speech to text
  // runs: the words show in the thread as they come, and two seconds of quiet after them sends the answer.
  // Where the browser has no speech to text, the microphone's level tells when they have spoken and stopped.
  const [voice, setVoice] = useState('')
  const voiceTimer = useRef(0)
  const canDictate = dictationSupported()
  const hearing = ivy === 'listening' && !demo && micOn
  const sendVoice = (text: string) => {
    window.clearTimeout(voiceTimer.current)
    setVoice('')
    listenResolve.current?.(text)
  }
  useDictation(hearing && canDictate, (final, interim) => {
    const text = [final, interim].filter(Boolean).join(' ')
    setVoice(text)
    window.clearTimeout(voiceTimer.current)
    if (text) voiceTimer.current = window.setTimeout(() => sendVoice(text), 2000)
  })
  useVoiceEnd(hearing && !canDictate, () => sendVoice('Answered by voice.'))
  useEffect(() => {
    if (ivy !== 'listening') (window.clearTimeout(voiceTimer.current), setVoice(''))
  }, [ivy])
  const [offline, setOffline] = useState(false)
  // What the candidate would answer to the question Ivy is waiting on; the flow control sends it.
  const demoAnswerRef = useRef('')
  // The workspace unlocks once Ivy has shown it.
  const [started, setStarted] = useState(start >= 5)
  // Nothing plays until the candidate joins; demo too, one click.
  const [joined, setJoined] = useState(from !== undefined && from >= 1)
  // The workspace walkthrough shows the whole workspace; the part Ivy is talking about and the parts
  // she has finished are at full strength, the parts still to come are dimmed. The set holds the parts reached so
  // far; null = no walkthrough, everything at full strength.
  const [reveal, setReveal] = useState<Set<string> | null>(start >= 5 ? null : new Set(['editor', 'call', 'self', 'thread']))
  const bring = (part: string) => setReveal((r) => (r ? new Set(r).add(part) : r))
  // fr keeps the part's frame at full strength and dims what is inside it.
  const fr = (part: string) => (reveal ? `part ${reveal.has(part) ? '' : 'part-off'}` : '')
  const [cue, setCue] = useState<Cue | null>(null)
  // The README card stays on screen for a moment after the workspace comes up, then fades over the editor.
  const [handoff, setHandoff] = useState(false)
  useEffect(() => {
    if (!handoff) return
    const t = window.setTimeout(() => setHandoff(false), 600)
    return () => window.clearTimeout(t)
  }, [handoff])
  // The candidate's own camera: on from the lobby, so the preview there and the tile in the call are the same stream.
  const [selfStream, setSelfStream] = useState<MediaStream | null>(null)
  const [camId, setCamId] = useState('')
  const [camOn, setCamOn] = useState(true)
  useEffect(() => {
    let st: MediaStream | undefined
    let dead = false
    navigator.mediaDevices
      ?.getUserMedia({ video: { width: { ideal: 1280 }, ...(camId ? { deviceId: { exact: camId } } : {}) }, audio: false })
      .then((m) => (dead ? m.getTracks().forEach((t) => t.stop()) : ((st = m), setSelfStream(m))))
      .catch(() => {})
    return () => ((dead = true), st?.getTracks().forEach((t) => t.stop()))
  }, [camId])
  useEffect(() => {
    selfStream?.getVideoTracks().forEach((t) => (t.enabled = camOn))
  }, [selfStream, camOn])
  const selfView = camOn ? selfStream : null
  // The v bar: mute Ivy, skip the intro, skip the walkthrough. `skip` makes every remaining line of that part return at once.
  const [bar, setBarState] = useState(barOpen)
  const setBar = (f: (v: boolean) => boolean) => setBarState((v) => (barOpen = f(v)))
  const barRef = useRef(false)
  barRef.current = bar
  const [muted, setMutedState] = useState(isMuted())
  const [paused, setPausedState] = useState(isPaused())
  const pause = (v: boolean) => (setPaused(v), setPausedState(v))
  const skip = useRef<null | 'greet' | 'intro' | 'tour'>(null)
  // Where the opening is: Ivy's greeting, the candidate's turn, or the brief. `heard` is the
  // candidate's answer, held for a moment once it is in (it is in the thread by then).
  const [helloAt, setHelloAt] = useState<'greet' | 'ask' | 'brief'>(start === 2 ? 'ask' : start === 3 ? 'brief' : 'greet')
  const [heard, setHeard] = useState('')
  const lastActivity = useRef(Date.now())
  // When Ivy last finished a line: the quiet she waits for before speaking up again is counted from the later of this and the last activity.
  const lastTalk = useRef(0)
  const filesRef = useRef(files)
  filesRef.current = files
  const alive = useRef(true)
  const threadEnd = useRef<HTMLDivElement>(null)

  // The preview can open in a window of its own; it reads the files from here.
  useEffect(() => {
    try {
      localStorage.setItem('ivy-files', JSON.stringify(files))
    } catch {
      /* storage off */
    }
  }, [files])
  useEffect(() => {
    alive.current = true
    unsilence()
    elevenReady().then((ok) => {
      if (ok) void prefetchAll(LINES)
    })
    return () => ((alive.current = false), stopSpeaking(), setPaused(false))
  }, [])
  useEffect(() => {
    const off = () => setOffline(true)
    const on = () => setOffline(false)
    window.addEventListener('offline', off)
    window.addEventListener('online', on)
    const key = (e: KeyboardEvent) => {
      if (e.key === 'o' && (e.metaKey || e.ctrlKey)) (e.preventDefault(), setOffline((v) => !v))
      const el = e.target as HTMLElement | null
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable || !!el.closest('.monaco-editor'))
      if (e.key === 'v' && !e.metaKey && !e.ctrlKey && !e.altKey && !typing) setBar((v) => !v)
      if (e.key === 'n' && !e.metaKey && !e.ctrlKey && !e.altKey && !typing && barRef.current) flowRef.current?.go()
      if (e.key === 'p' && !e.metaKey && !e.ctrlKey && !e.altKey && !typing && barRef.current) backRef.current()
    }
    window.addEventListener('keydown', key)
    return () => (window.removeEventListener('offline', off), window.removeEventListener('online', on), window.removeEventListener('keydown', key))
  }, [])
  useEffect(() => {
    threadEnd.current?.scrollIntoView({ block: 'end' })
  }, [lines, caption, voice, ivy])

  const add = (who: Line['who'], text: string, tone?: Line['tone']) => setLines((l) => [...l, { who, text, t: clock(), tone }])

  // The opening as a Tavus video call: Ivy is live, her words and the candidate's land in the thread, and when she
  // ends the call (she says she is opening the workspace) the page goes into the workspace as it always did.
  // `?demo` and `?scripted` keep the scripted opening, and so does a Tavus that is not set up or does not connect.
  const wantTavus = !demo && start <= 1 && !new URLSearchParams(window.location.search).has('scripted')
  const phaseNow = useRef(phase)
  phaseNow.current = phase
  const afterTavus = useRef<() => void>(() => {})
  const tavus = useTavus({ onUtterance: (who, text) => add(who, text), onEnd: () => afterTavus.current() })
  const tavusMode = wantTavus && tavus.status !== 'unavailable' && tavus.status !== 'failed'
  // The Tavus call is up but Ivy has not appeared yet: the candidate is alone on the stage and the chat is not there.
  const ivyJoining = tavusMode && phase === 'hello' && (tavus.status === 'checking' || tavus.status === 'idle' || tavus.status === 'connecting' || (tavus.status === 'live' && !tavus.ivyVideo))
  // The conversation is over and the workspace is starting: a short wait on the stage before it opens.
  const [preparing, setPreparing] = useState(0)
  const tavusBusy = useRef(false)
  tavusBusy.current = tavusMode && phase === 'hello'
  afterTavus.current = () => {
    if (phaseNow.current !== 'hello') return
    tavus.stop()
    setIvy('quiet')
    const open = () => {
      if (phaseNow.current !== 'hello') return
      setPreparing(0)
      setCue({ section: 'workspace' })
      setHandoff(true)
      setPhase('coding')
    }
    const ms = warmupMs()
    if (!ms) return open()
    setPreparing(ms)
    window.setTimeout(open, ms)
  }
  useEffect(() => {
    if (wantTavus && joined && tavus.status === 'idle') void tavus.start({ role: ROLE, company: COMPANY })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantTavus, joined, tavus.status])
  useEffect(() => {
    if (tavusMode && phase === 'hello' && tavus.status === 'live') setIvy(tavus.speaking ? 'speaking' : 'quiet')
  }, [tavusMode, phase, tavus.status, tavus.speaking])
  useEffect(() => {
    tavus.setMic(micOn)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [micOn, tavus.status])
  // Leaving, or any move out of the opening, ends the Tavus call so it stops running.
  useEffect(() => {
    if (phase !== 'hello') tavus.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  // Ivy's live voice for the coding phase (Retell), from the end of the workspace tour to Submit or Leave. While it is up the
  // candidate just talks to her, so the wake word and the raised hand are not needed, and the watcher below hands her notes
  // instead of speaking fixed lines. If Retell is not set up, does not connect or drops, the scripted Ivy carries on as before.
  const retell = useRetell({ onLine: (who, text) => add(who, text) })
  const retellRef = useRef(retell)
  retellRef.current = retell
  useEffect(() => {
    retell.mute(!micOn)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [micOn, retell.status])
  useEffect(() => {
    if (retell.live) setIvy(retell.speaking ? 'speaking' : 'quiet')
  }, [retell.live, retell.speaking])
  // Whether the candidate is speaking, so their tile and the chat show it as Ivy's do. The bar is higher while Ivy speaks, so
  // her voice from the speakers is not taken for theirs; a real interruption is louder than that.
  const youSpeaking = useMicSpeaking(joined && micOn && !demo && phase !== 'done', ivy === 'speaking' ? 0.08 : 0.03)
  useEffect(() => {
    threadEnd.current?.scrollIntoView({ block: 'end' })
  }, [youSpeaking, retell.partial])
  // Submitting, leaving or any move out of the coding phase hangs up, so it stops billing.
  useEffect(() => {
    if (phase !== 'coding') retell.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  // Ivy says a line: the text streams in with the voice, and stays in the thread when done.
  const sayNow = useCallback(async (text: string) => {
    if (!alive.current || skip.current) return
    setIvy('speaking')
    setCaption('')
    await speak(text, (upto) => setCaption(text.slice(0, upto)))
    if (!alive.current) return
    if (!skip.current) add('ivy', text)
    setCaption('')
    lastTalk.current = Date.now()
  }, [])
  // Between two of her lines Ivy deals with what the candidate has signalled (a raised hand, a camera left off):
  // every scripted line waits for that first. `runAsides` holds the one aside in flight, so nothing talks over it.
  const runAsides = useRef<() => Promise<void>>(async () => {})
  const say = useCallback(
    async (text: string) => {
      if (!alive.current || skip.current) return
      await runAsides.current()
      await sayNow(text)
    },
    [sayNow],
  )

  // Ivy waits for the candidate. Live: the candidate speaks; the words show in the thread and a pause sends them.
  // Demo: the candidate's answer arrives on its own.
  const listen = useCallback(
    async (demoAnswer: string, demoAfter = 3000): Promise<string | undefined> => {
      if (!alive.current) return
      setIvy('listening')
      if (demo) {
        await wait(demoAfter)
        if (!alive.current) return
        add('you', demoAnswer)
        await wait(600)
        setIvy('quiet')
        return demoAnswer
      }
      demoAnswerRef.current = demoAnswer
      const said = await new Promise<string | undefined>((resolve) => {
        listenResolve.current = (text) => {
          if (text) add('you', text)
          listenResolve.current = null
          resolve(text)
        }
      })
      setIvy('quiet')
      return said
    },
    [demo],
  )

  const show = useCallback(async (s: Spot, text: string) => {
    if (s === 'call' || s === 'controls' || s === 'tasks') setChatOpen(true)
    setSpot(s)
    await say(text)
    setSpot(null)
  }, [say])

  // The played candidate, shown move by move: a pointer that travels to what they click, a caret where they
  // type, and time to read in between. `hurry` (Speed up, in the v bar) cuts the waits of the step in hand.
  const hand = useRef<Hand | null>(null)
  const [acting, setActingState] = useState(false)
  const actingRef = useRef(false)
  const setActing = (v: boolean) => ((actingRef.current = v), setActingState(v))
  const [ptr, setPtr] = useState<{ x: number; y: number; ms: number } | null>(null)
  const [ptrClick, setPtrClick] = useState(0)
  const hurry = useRef(false)
  const pace = (ms: number) => wait(hurry.current ? Math.min(ms, 30) : ms)
  const moveTo = async (x: number, y: number, ms = 700) => {
    if (!alive.current) return
    const go = hurry.current ? 120 : ms
    setPtr({ x, y, ms: go })
    await wait(go + 80)
  }
  const find = (sel: string) => document.querySelector<HTMLElement>(sel)
  const pointAt = async (el: Element | null, ms?: number) => {
    if (!el) return false
    const r = el.getBoundingClientRect()
    await moveTo(r.left + r.width / 2, r.top + r.height / 2, ms)
    return true
  }
  const press = async (el: Element | null) => {
    if (!(await pointAt(el))) return false
    await pace(180)
    setPtrClick((n) => n + 1)
    await pace(320)
    return true
  }
  // A tab in the strip; if it is closed, the file's row in the tree.
  const openTab = async (name: string) => {
    if (!(await press(find(`[data-act="tab:${name}"]`)))) await press(find(`[data-spot="file:${name}"]`))
    setActive(name)
    await pace(700)
  }
  const pressRun = async () => {
    await press(find('[data-act="run"]'))
    hurry.current = false
    return doRunRef.current()
  }
  // A command in Terminal 1, a key at a time, then Enter.
  const typeCmd = async (cmd: string) => {
    if (actingRef.current) return
    setActing(true)
    try {
      await openTab(TERMINAL)
      await pointAt(document.getElementById(`term-${TERMINAL}`), 500)
      setPtrClick((n) => n + 1)
      await pace(400)
      for (let n = 1; n <= cmd.length; n++) {
        hand.current?.typeCmd(cmd.slice(0, n))
        await pace(70 + Math.random() * 60)
      }
      await pace(500)
      hand.current?.typeCmd('')
      script.current?.(cmd)
    } finally {
      hurry.current = false
      setActing(false)
      setPtr(null)
    }
  }
  // The candidate reads the ticket in the README: the file opens, scrolls to the ticket, the pointer follows the text.
  const readTicket = async (i: number) => {
    await openTab('README.md')
    const h = Array.from(document.querySelectorAll<HTMLElement>('[data-spot="editor"] h3')).find((el) => el.textContent?.startsWith(`Ticket ${i + 1}`))
    if (!h) return
    h.scrollIntoView({ block: 'start', behavior: 'smooth' })
    await pace(900)
    const r = h.getBoundingClientRect()
    await moveTo(r.left + 60, r.top + r.height / 2, 600)
    await pace(1300)
    await moveTo(r.left + 320, r.top + r.height + 44, 1600)
    await pace(1100)
    await moveTo(r.left + 140, r.top + r.height + 96, 1600)
    await pace(1400)
  }
  // The candidate tries the app in the Preview: before the change to see the fault, after it to see it gone.
  const tryPreview = async (i: number, after: boolean) => {
    await openTab(PREVIEW)
    await wait(400)
    const frame = find('iframe[title="Preview of the app"]') as HTMLIFrameElement | null
    // The app is rebuilt when the tab opens and its books take a moment to load: wait for the list, at any speed.
    for (let k = 0; k < 50 && alive.current && !frame?.contentDocument?.querySelector('h2'); k++) await wait(100)
    await pace(700)
    const doc = frame?.contentDocument
    const win = frame?.contentWindow as (Window & typeof globalThis) | null | undefined
    if (!frame || !doc || !win) return
    const box = frame.getBoundingClientRect()
    const to = async (el: Element, ms?: number) => {
      const r = el.getBoundingClientRect()
      await moveTo(box.left + r.left + Math.min(r.width / 2, 120), box.top + r.top + r.height / 2, ms)
    }
    const setValue = (el: HTMLInputElement | HTMLSelectElement, value: string, event: string) => {
      const proto = el.tagName === 'SELECT' ? win.HTMLSelectElement.prototype : win.HTMLInputElement.prototype
      Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, value)
      el.dispatchEvent(new win.Event(event, { bubbles: true }))
    }
    try {
      if (i === 0) {
        const input = doc.querySelector('input')
        if (!input) return
        await to(input)
        setPtrClick((n) => n + 1)
        await pace(400)
        for (let n = 1; n <= 4; n++) (setValue(input, 'dune'.slice(0, n), 'input'), await pace(220))
        // Before: nothing is found. After: Dune is there.
        const count = doc.querySelector('.count')
        if (count) await to(count, 600)
        await pace(2200)
        await to(input, 500)
        for (let n = 3; n >= 0; n--) (setValue(input, 'dune'.slice(0, n), 'input'), await pace(120))
        await pace(500)
      } else if (i === 1) {
        const star = doc.querySelector<HTMLElement>('button[aria-label="Add to favorites"]')
        if (!star) return
        await to(star)
        setPtrClick((n) => n + 1)
        star.click()
        await pace(500)
        const count = doc.querySelector('.count')
        if (count) await to(count, 700)
        await pace(2000)
        if (after) {
          const again = doc.querySelector<HTMLElement>('button[aria-label="Remove from favorites"]')
          if (again) {
            await to(again)
            setPtrClick((n) => n + 1)
            again.click()
            await pace(500)
            if (count) await to(count, 700)
            await pace(1600)
          }
        }
      } else {
        const select = doc.querySelector('select')
        if (!select) {
          // Before: there is nothing to sort with. The pointer goes over where it should be.
          const count = doc.querySelector('.count')
          if (count) await to(count)
          await pace(2000)
          return
        }
        for (const v of ['title', 'year', 'rating']) {
          await to(select, 500)
          setPtrClick((n) => n + 1)
          await pace(400)
          setValue(select, v, 'change')
          const first = doc.querySelector('h2')
          if (first) await to(first, 700)
          await pace(1700)
        }
      }
    } catch {
      /* the preview was rebuilt under the pointer; the candidate moves on */
    }
  }

  // The candidate at the keyboard: for each edit, the old text is selected and removed, and the new text is typed
  // a key at a time, with the caret on it and the line in view.
  const typeEdits = useCallback(async (edits: { find: string; replace: string }[]) => {
    await openTab(DEMO_FILE)
    const put = (value: string) => setFiles((fs) => fs.map((f) => (f.name === DEMO_FILE ? { ...f, value } : f)))
    for (const e of edits) {
      if (!alive.current) return
      const src = filesRef.current.find((f) => f.name === DEMO_FILE)!.value
      const at = src.indexOf(e.find)
      if (at < 0) continue
      const before = src.slice(0, at)
      const after = src.slice(at + e.find.length)
      // What both texts start with stays; only the rest is removed and typed.
      let keep = 0
      while (keep < e.find.length && e.find[keep] === e.replace[keep]) keep++
      // The pointer goes to the place, and what is about to go is selected.
      const xy = hand.current?.mark(DEMO_FILE, at + keep, at + e.find.length)
      if (xy) await moveTo(xy.x + 4, xy.y + 4)
      setPtrClick((n) => n + 1)
      await pace(keep < e.find.length ? 1300 : 700)
      if (keep < e.find.length) {
        put(before + e.find.slice(0, keep) + after)
        await pace(60)
        hand.current?.mark(DEMO_FILE, at + keep, at + keep)
        await pace(500)
      }
      for (let n = keep + 1; n <= e.replace.length; n++) {
        const ch = e.replace[n - 1]
        // The editor indents a new line by itself.
        if (ch === ' ' && (e.replace[n - 2] === ' ' || e.replace[n - 2] === '\n') && e.replace[n] === ' ') continue
        // Speed up: the text lands a dozen keys at a time.
        if (hurry.current && n % 12 && n < e.replace.length) continue
        put(before + e.replace.slice(0, n) + after)
        lastActivity.current = Date.now()
        await pace(14)
        hand.current?.mark(DEMO_FILE, at + n, at + n)
        await pace(ch === '\n' ? 320 : 55 + Math.random() * 70)
      }
      put(before + e.replace + after)
      await pace(700)
    }
    hand.current?.clear()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // The demo candidate works a ticket straight to the reference fix.
  const typeTicket = useCallback((i: number) => typeEdits(DEMO_EDITS[i]), [typeEdits])

  // A run: the tests really execute at once, the Tests tab shows the steps running together for a moment, and when the run
  // is done the result counts: the steps update, Ivy checks in and the thread notes the outcome.
  const doRun = useCallback((): Promise<RunResult> => {
    if (pendingRun.current) return pendingRun.current
    lastActivity.current = Date.now()
    const at = taskAtRef.current
    const code = codeOf(filesRef.current)
    const started = Date.now()
    setRunning({ at: started, result: null, taskAt: at })
    setActive(TESTS)
    const p = (async () => {
      let r: RunResult
      try {
        r = await runTests(filesRef.current)
      } catch (e) {
        r = { tests: [], log: [], error: e instanceof Error ? e.message : String(e), ms: 0 }
      }
      if (alive.current) setRunning({ at: started, result: r, taskAt: at })
      await new Promise<void>((done) => {
        const t = window.setTimeout(done, Math.max(0, RUN_MS - (Date.now() - started)))
        finishRun.current = () => (window.clearTimeout(t), done())
      })
      finishRun.current = null
      pendingRun.current = null
      if (alive.current) {
        setRunning(null)
        setRun(r)
        setLast({ result: r, taskAt: at, code })
        const c = counted(r, at)
        const passed = c.filter((t) => t.pass).length
        add('event', r.error ? `Ran the tests · ${r.error}` : `Ran the tests · ${passed} of ${c.length} pass`, r.error || passed < c.length ? 'warn' : 'ok')
      }
      return r
    })()
    pendingRun.current = p
    return p
  }, [])
  // Submit from the Tests tab: if the code changed since the last run, the tests run again first; then the
  // candidate confirms.
  const stale = !!last && last.code !== codeOf(files)
  const doRunRef = useRef(doRun)
  doRunRef.current = doRun
  const askSubmit = useCallback(async () => {
    if (pendingRun.current || !lastRef.current || lastRef.current.code !== codeOf(filesRef.current)) await doRun()
    if (alive.current) setConfirm(true)
  }, [doRun])
  // The task in hand passes: the next one opens, with the file to work in.
  const proceed = () => {
    if (taskAt >= TASKS.length - 1 || !taskPass(run, taskAt)) return
    setTaskAt(taskAt + 1)
    add('event', `Moved on to ticket ${taskAt + 2} · ${TASKS[taskAt + 1].title}`, 'ok')
    setActive('src/App.jsx')
  }

  // Which steps are done, from what the sandbox has seen.
  const taskPasses = (i: number) => taskPass(run, i)
  const done: Record<StepId, boolean> = {
    install: installed,
    dev: devRunning,
    test: !!run,
    t1: taskPasses(0),
    t2: taskPasses(1),
    t3: taskPasses(2),
    submit: submitted,
  }
  const doneCount = STEPS.filter((st) => done[st.id]).length
  // Ivy checks in once per finished step, with the next one.
  const NEXT: Partial<Record<StepId, string>> = {
    install: 'Dependencies are in. Now start the app: npm run dev, then look at the Preview tab.',
    dev: 'The app is up. Try searching for dune in lower case: nothing shows, and that is ticket one. Run the tests next and see what fails.',
    test: 'Some tests fail on purpose; they describe the tickets. Start with ticket one, the search, in src, App dot jsx.',
    t1: 'Search works; ticket one passes. Next is ticket two: the star does nothing and the favorites count never changes.',
    t2: 'Favorites work. Ticket three is a feature: add a Sort dropdown above the list.',
    t3: 'All three tickets pass. If you have time, ticket four is in the README, and add a test of your own. Submit from the bar at the bottom when you are ready.',
  }
  const spoken = useRef<Set<StepId>>(new Set())
  const checkin = useRef(0)
  const queue = useRef<Promise<void>>(Promise.resolve())
  useEffect(() => {
    if (phase !== 'coding' || !started) return
    // The furthest step just finished gets Ivy's line; anything before it counts as seen.
    const fresh = STEPS.filter((st) => done[st.id] && !spoken.current.has(st.id) && NEXT[st.id])
    if (!fresh.length) return
    const st = fresh[fresh.length - 1]
    STEPS.slice(0, STEPS.indexOf(st) + 1).forEach((e) => spoken.current.add(e.id))
    const line = NEXT[st.id]!
    // Only the newest check-in is spoken: if another step finishes while this one waits, this one stays a note.
    const mine = ++checkin.current
    queue.current = queue.current.then(async () => {
      await wait(600)
      if (!alive.current) return
      add('event', `Step done · ${st.title}`, 'ok')
      if (mine !== checkin.current || !(CHECK_IN || demo)) return
      await say(line)
      setIvy('quiet')
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [installed, devRunning, run, committed, phase, started])

  // The script. Each phase is one async run; it stops if the component goes away.
  useEffect(() => {
    if (phase !== 'hello' || !joined || tavusMode) return
    let on = true
    ;(async () => {
      await wait(800)
      if (!on) return
      // The call comes first. The brief is the README and nothing else; Ivy explains it once the workspace is up,
      // where it is open in the editor.
      const go = (c: Cue) => setCue(c)
      go({ section: 'intro' })
      // First the people part: who Ivy is, what this interview is, and one general question. The code comes after.
      if (start <= 1) {
        setHelloAt('greet')
        await say(GREET)
        await say(AI_NOTE)
      }
      if (start <= 2) await say(ASK_INTRO)
      if (skip.current === 'greet') skip.current = null
      if (!on) return
      if (!skip.current && start <= 2) {
        setHelloAt('ask')
        const answer = await listen(DEMO_INTRO, 5200)
        if (!on) return
        // A beat after the answer lands in the thread; longer when it was played for the candidate.
        if (answer && !skip.current) {
          setHeard(answer)
          await wait(demo || answer === DEMO_INTRO ? 3200 : 1200)
          setHeard('')
          if (!on) return
        }
      }
      setHelloAt('brief')
      await say(THANKS)
      await say(TO_CODING)
      // From the call straight into the workspace: the two tiles travel to the head of the channel as the workspace
      // comes up under them, with the README open in the editor and everything else still blurred.
      const moved = !skip.current
      const ms = moved ? warmupMs() : 0
      if (ms) {
        setPreparing(ms)
        await wait(ms)
        setPreparing(0)
        if (!on) return
      }
      go({ section: 'workspace' })
      if (on && moved) setHandoff(true)
      if (on) setPhase('coding')
    })()
    return () => {
      on = false
    }
  }, [phase, joined, say, listen, tavusMode])

  useEffect(() => {
    if (phase !== 'coding' || start >= 5) return
    if (skip.current === 'intro') skip.current = null
    let on = true
    setActive('README.md')
    bring('editor')
    bring('call')
    bring('self')
    ;(async () => {
      // Let the workspace arrive and the tiles land before Ivy starts.
      await wait(900)
      if (!on) return
      // The workspace is on screen, blurred, except the editor with the README and the call the candidate has been on
      // since Join. Ivy says the README is the brief and that she is on the line, shows where the tools are, and then
      // everything clears and the workspace is the candidate's. No tour of the project's files.
      await show('editor', WS_README)
      await show('call', WS_CALL)
      // Where the tools are: the new tab button opens the Terminal, Preview, Problems, Search and Changes. Then the bar.
      bring('tabs')
      setSpot('newtab')
      await say(WS_TOOLS)
      setActive(TERMINAL)
      await say(WS_TERMINAL)
      setActive(PREVIEW)
      await say(WS_PREVIEW)
      await say(WS_MORE)
      setActive('README.md')
      setSpot(null)
      bring('actions')
      await show('run', WS_BAR)
      if (!on) return
      setReveal(null)
      setIvy('quiet')
      setStarted(true)
      skip.current = null
      setSpot(null)
      setCaption('')
      lastActivity.current = Date.now()
      // The tour is over: the live Ivy comes on the line, silent until the candidate talks or the watcher gives her a note.
      if (!demo && retellRef.current.status === 'idle') {
        retellRef.current.start({ role: ROLE, company: COMPANY, tickets: TASKS.map((t) => `${t.title} (${t.kind})`).join('; ') })
      }
      if (!demo) return
      // The demo candidate, from scratch, waiting for Ivy between steps.
      const quiet = async () => {
        while (on && ivyRef.current === 'speaking') await wait(300)
      }
      await wait(2000)
      script.current?.('npm install')
      await wait(2600)
      await quiet()
      if (!on) return
      script.current?.('npm run dev')
      await wait(2500)
      await quiet()
      if (!on) return
      script.current?.('npm test')
      await wait(600)
      await doRun()
      await wait(1500)
      await quiet()
      if (!on) return
      const say2 = ['The search compares the title as typed. Lower casing both sides, trimming, and checking the author too.', 'toggleFavorite mutates the array, so React never sees a change. Returning a new array, and removing on the second click.', 'Adding a sort state, a labelled select, and sorting a copy of the visible books.']
      for (let i = 0; i < TASKS.length; i++) {
        add('you', say2[i])
        await typeTicket(i)
        await wait(800)
        if (!on) return
        await doRun()
        await wait(1500)
        await quiet()
        if (!on) return
        if (i < TASKS.length - 1) {
          setTaskAt(i + 1)
          add('event', `Moved on to ticket ${i + 2} · ${TASKS[i + 1].title}`, 'ok')
        }
      }
      add('you', 'All three tickets green. Submitting.')
      await wait(1200)
      if (on) await askSubmit()
      await wait(1600)
      if (on) submit()
    })()
    return () => {
      on = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, demo, say, show, typeTicket, doRun, askSubmit])

  useEffect(() => {
    if (phase !== 'wrap' || !joined) return
    let on = true
    ;(async () => {
      await wait(800)
      if (!on) return
      await say('Thanks, your work is in. Four short questions, then we are done. First: summarise the changes you made and the problem they address.')
      await listen('Three changes in src/App.jsx. Search now lower cases and trims the query and checks the author as well as the title. Favorites return a new array instead of mutating state, and a second click removes the book. And there is a Sort select that orders a copy of the visible books by title, year or rating.', 5600)
      if (!on) return
      await say('Did you use any tool or assistant to get there? What did it produce that you kept, changed or rejected?')
      await listen('No assistant on this one. I read App.jsx against the failing tests, saw the case sensitive includes and the push on state, and wrote the fixes by hand.', 4200)
      if (!on) return
      await say('How did you verify that the result works?')
      await listen('I ran the tests after each ticket, all twelve pass, and checked the Preview: dune finds Dune, the star fills and the count moves, and each sort option reorders the list while a search is on.', 4800)
      if (!on) return
      await say('And what would you improve next, and why?')
      await listen('Ticket four: the fetch has no error path, so a failed request leaves Loading on screen for good. I would add an error state with a retry, and key the list by book id instead of index so the read checkbox stays with its book when the order changes.', 4600)
      if (!on) return
      await say(`That is the end of the task. Your code, the runs and your answers are saved for the ${COMPANY} team. They will be in touch within three working days. Thanks, and good luck.`)
      if (on) setPhase('done')
    })()
    return () => {
      on = false
    }
  }, [phase, joined, say, listen])

  // A tick so the elapsed clock moves.
  const [, force] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => force((n) => n + 1), 1000)
    return () => window.clearInterval(id)
  }, [])

  const submit = () => {
    setConfirm(false)
    setSubmitted(true)
    add('event', 'Submitted your work · the code is read only now', 'ok')
    setPhase('wrap')
  }
  // Raise hand: the candidate's way to ask for the floor. Ivy answers it at once if she is not speaking, else
  // right after the line she is on: she says so and listens; a how-to question during the task opens the matching
  // help page. Lowering the hand while she listens withdraws it. A camera left off for more than five seconds
  // gets the same treatment: she asks for it to be turned on.
  const [raised, setRaised] = useState(false)
  const raisedRef = useRef(false)
  const camAsk = useRef(false)
  const camOnRef = useRef(camOn)
  camOnRef.current = camOn
  const asideRun = useRef<Promise<void> | null>(null)
  // Set when the candidate has said her name: what came after it ('' when it was only the name), until she has dealt with it.
  const wakeRef = useRef<string | null>(null)
  const where = useRef({ phase, started })
  where.current = { phase, started }
  const [settings, setSettings] = useState(false)
  const doAsides = async () => {
    // Ivy may be waiting on a scripted answer; she goes back to listening after the aside.
    const wasListening = ivyRef.current === 'listening' && !!listenResolve.current
    if (camAsk.current && !camOnRef.current) {
      camAsk.current = false
      await sayNow(CAMERA_ASK)
    }
    // What she does with a question, however it was asked: open the matching help page, or note it.
    const reply = async (said: string | undefined) => {
      const hit = said && where.current.phase === 'coding' && where.current.started ? HELP_TOPICS.find((h) => h.match.test(said)) : undefined
      if (hit) {
        setActive(hit.file)
        await sayNow(`I opened the help page on ${hit.topic}. It is in the help folder if you need it again.`)
      } else if (said) await sayNow(HAND_NOTED)
    }
    // The candidate said her name: with the question in the same breath she answers it; with only her name she says she is
    // here and listens.
    if (wakeRef.current !== null && !wasListening) {
      const heard = wakeRef.current
      wakeRef.current = null
      let said: string | undefined = heard
      if (heard) add('you', heard)
      else {
        await sayNow(WAKE_YES)
        said = await listen('How do I run the tests?', 2600)
      }
      await reply(said)
    }
    if (raisedRef.current && !wasListening) {
      await sayNow(HAND_YES)
      const said = await listen('How do I run the tests?', 2600)
      raisedRef.current = false
      setRaised(false)
      await reply(said)
    }
    if (alive.current) setIvy(wasListening ? 'listening' : 'quiet')
  }
  runAsides.current = () => {
    const pending = (camAsk.current && !camOnRef.current) || raisedRef.current || wakeRef.current !== null
    if (!pending && !asideRun.current) return Promise.resolve()
    return (asideRun.current ??= doAsides().finally(() => (asideRun.current = null)))
  }
  // A signal that arrives while Ivy speaks waits for her next line or for her to stop; otherwise she takes it now.
  const nudge = () => {
    if (tavusBusy.current) return
    if (ivyRef.current !== 'speaking' && joined && where.current.phase !== 'done') void runAsides.current()
  }
  useEffect(() => {
    raisedRef.current = raised
    if (raised) nudge()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raised])
  useEffect(() => {
    // When Ivy turns to listen to a scripted answer the candidate has the floor: the hand comes down.
    if (ivy === 'listening' && !asideRun.current && raisedRef.current) ((raisedRef.current = false), setRaised(false))
    if (ivy !== 'speaking') nudge()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ivy])
  useEffect(() => {
    if (camOn || !joined || phase === 'done') {
      camAsk.current = false
      return
    }
    const t = window.setTimeout(() => ((camAsk.current = true), nudge()), 5000)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camOn, joined, phase])
  const toggleHand = () => {
    if (raised && asideRun.current && ivy === 'listening') listenResolve.current?.()
    setRaised((v) => !v)
  }
  // Saying "Ivy" gets her attention, so the candidate need not raise a hand: the mic listens for her name while she is quiet
  // and the candidate is working (not while she speaks or listens, so she cannot hear herself, and not when muted). Where the
  // browser has no speech to text, the raised hand is the way.
  const canWake = dictationSupported() && !demo && !tavusBusy.current && !retell.live && micOn && phase === 'coding' && started && ivy === 'quiet' && !paused
  const wake = useWakeWord(canWake, (rest) => {
    wakeRef.current = rest
    nudge()
  })

  // What Ivy watches while the candidate works on the task, and what she says when it matters. For now the lines are fixed
  // and questions only (no hints); with a live voice agent behind her they become questions about what the candidate did.
  //  - Nothing done for 30 seconds (60 before the first action, so they can read the brief): she asks what they are trying.
  //    The next time she waits longer, and she stops after four.
  //  - The candidate leaves the window (another tab, minimised, another app): after a few seconds she asks them to come back.
  //    Looking things up is not allowed at this stage. The preview window the app opens itself does not count.
  const watching = phase === 'coding' && started && !demo
  // What she is told about the work when she is asked to speak up: progress and where they are, never the code itself.
  const workSummary = () => {
    const doneSteps = STEPS.filter((st) => done[st.id]).map((st) => st.title)
    const changed = filesRef.current.filter((f) => STARTER.find((x) => x.name === f.name)?.value !== f.value).map((f) => f.name)
    const run = lastRef.current?.result
    const tests = run ? (run.error ? 'the last test run failed to start' : `${run.tests.filter((t) => t.pass).length} of ${run.tests.length} tests passed at the last run`) : 'the tests have not been run yet'
    return `Steps done: ${doneSteps.join('; ') || 'none'}. Files changed: ${changed.join(', ') || 'none'}. ${tests}.`
  }
  const acted = useRef(false)
  const idleNudges = useRef(0)
  const awayNudges = useRef(0)
  const nudging = useRef(false)
  const away = useRef(false)
  const busy = useRef(false)
  busy.current = !!running || confirm || leaving || settings || actingRef.current
  useEffect(() => {
    if (!watching) return
    const touch = () => {
      lastActivity.current = Date.now()
      acted.current = true
      // Back to work while Ivy waits for an answer: she stops waiting.
      if (nudging.current && listenResolve.current) listenResolve.current()
    }
    const evs = ['keydown', 'pointerdown', 'wheel'] as const
    for (const e of evs) window.addEventListener(e, touch, true)
    return () => {
      for (const e of evs) window.removeEventListener(e, touch, true)
    }
  }, [watching])
  useEffect(() => {
    if (!watching) return
    const id = window.setInterval(async () => {
      if (nudging.current || away.current || document.hidden || ivyRef.current !== 'quiet' || asideRun.current || busy.current) return
      if (idleNudges.current >= 4) return
      const need = (acted.current ? 30000 : 60000) * (1 + idleNudges.current)
      if (Date.now() - Math.max(lastActivity.current, lastTalk.current) < need) return
      // With the live Ivy on the line she gets a note and speaks for herself, about what they have done.
      if (retellRef.current.live) {
        console.debug('[ivy watch] no activity: asking Ivy to check in')
        idleNudges.current++
        lastTalk.current = Date.now()
        const secs = Math.round((Date.now() - lastActivity.current) / 1000)
        await retellRef.current.nudge(
          `WATCHER: The candidate has done nothing for ${secs} seconds. ${workSummary()} Check in with one short question about what they are trying right now or what they are thinking. Do not give hints or solutions.`,
        )
        return
      }
      nudging.current = true
      const line = IDLE_LINES[idleNudges.current % IDLE_LINES.length]
      idleNudges.current++
      await say(line)
      // She listens for an answer, but not for long: if they carry on working she stops, and so she does after 15 seconds.
      const stop = window.setTimeout(() => listenResolve.current?.(), 15000)
      const said = await listen('', 0)
      window.clearTimeout(stop)
      if (said) await say(HAND_NOTED)
      nudging.current = false
    }, 1000)
    return () => window.clearInterval(id)
  }, [watching, say, listen])
  useEffect(() => {
    if (!watching) return
    let timer = 0
    let leftAt = 0
    const gone = () => document.hidden || (!document.hasFocus() && !(previewWin.current && !previewWin.current.closed))
    // Her line waits for any line of hers that is in the middle of being said, so the two never cut each other off.
    const speakUp = () => {
      if (!away.current) return
      // They have left, so an answer she was waiting for will not come: stop waiting and say it.
      if (nudging.current && ivyRef.current === 'listening') listenResolve.current?.()
      if (ivyRef.current !== 'quiet' || nudging.current) return void (timer = window.setTimeout(speakUp, 800))
      if (awayNudges.current >= 3) return
      if (retellRef.current.live) {
        console.debug('[ivy watch] candidate left the window: asking Ivy to bring them back')
        const first = awayNudges.current++ === 0
        lastTalk.current = Date.now()
        void retellRef.current.nudge(
          `WATCHER: The candidate has left the assessment window${leftAt ? ` for ${Math.round((Date.now() - leftAt) / 1000)} seconds` : ''}${first ? '' : ', again'}. Ask them politely, in one short sentence, to come back to the app, and say that for this task they should stay in it.`,
        )
        return
      }
      void say(awayNudges.current++ === 0 ? AWAY_LINE : AWAY_AGAIN)
    }
    const leave = () => {
      if (leftAt) return
      leftAt = Date.now()
      window.clearTimeout(timer)
      // A glance away, or a prompt from the browser, should not set her off.
      timer = window.setTimeout(() => {
        if (!gone()) return
        away.current = true
        speakUp()
      }, document.hidden ? 5000 : 8000)
    }
    const back = () => {
      if (!leftAt || gone()) return
      window.clearTimeout(timer)
      const secs = Math.round((Date.now() - leftAt) / 1000)
      leftAt = 0
      away.current = false
      if (secs >= 3) add('event', `Left the window · ${secs} s`, 'warn')
      lastActivity.current = Date.now()
    }
    const onVisible = () => (document.hidden ? leave() : back())
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('blur', leave)
    window.addEventListener('focus', back)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('blur', leave)
      window.removeEventListener('focus', back)
      away.current = false
    }
  }, [watching, say])

  const elapsed = joined ? Math.round((Date.now() - startedAt.current) / 1000) : 0

  // The presenter's way through the whole session, in the bar that opens on v: one Next button that does the
  // step in front of it, from Join to the end screen. It uses the same commands, edits and answers as the demo.
  const FLOW = ['Join', 'Greeting', 'About you', 'Brief', 'Walkthrough', 'Install', 'Start the app', 'Run the tests', 'Ticket 1', 'Ticket 2', 'Ticket 3', 'Submit', 'Questions', 'End']
  // A ticket as a candidate works it, every move on screen: proceed, read the ticket, try the fault in the
  // Preview, change the code, run the tests, read what failed, fix it, run again, and try it in the Preview.
  const playTicket = async (i: number) => {
    if (actingRef.current) return
    setActing(true)
    try {
      const p = DEMO_PLAY[i]
      if (taskAtRef.current < i) {
        await openTab(TESTS)
        await press(find('[data-act="proceed"]'))
        setTaskAt(i)
        add('event', `Moved on to ticket ${i + 1} · ${TASKS[i].title}`, 'ok')
        await pace(900)
      }
      await readTicket(i)
      if (!alive.current) return
      await tryPreview(i, false)
      if (!alive.current) return
      add('you', p.say)
      await typeEdits(p.first)
      if (!alive.current) return
      await pressRun()
      // The run is on screen with what went wrong; the candidate reads it, then goes back to the file.
      if (!alive.current) return
      await pointAt(find('[data-act="fail"]') ?? find('[data-act="result"]'))
      await pace(2800)
      add('you', p.oops)
      await pace(900)
      await typeEdits(p.fix)
      if (!alive.current) return
      await pressRun()
      if (!alive.current) return
      await pointAt(find('[data-act="result"]'))
      await pace(2200)
      await tryPreview(i, true)
    } finally {
      hurry.current = false
      hand.current?.clear()
      setActing(false)
      setPtr(null)
    }
  }
  const fixTicket = (i: number) => void playTicket(i)
  const playRun = async () => {
    if (actingRef.current) return
    setActing(true)
    try {
      await pressRun()
    } finally {
      setActing(false)
      setPtr(null)
    }
  }
  const playSubmit = async () => {
    if (actingRef.current) return
    setActing(true)
    try {
      await press(find('[data-act="submit"]'))
    } finally {
      setActing(false)
      setPtr(null)
    }
    void askSubmit()
  }
  // Opening at a step past the first run: the tests run on the code as it stands there, without the show.
  useEffect(() => {
    if (!seeding) return
    let on = true
    const at = taskAtRef.current
    runTests(filesRef.current)
      .catch((e): RunResult => ({ tests: [], log: [], error: e instanceof Error ? e.message : String(e), ms: 0 }))
      .then((r) => {
        if (!on) return
        setRun(r)
        setLast({ result: r, taskAt: at, code: codeOf(filesRef.current) })
        setSeeding(false)
      })
    return () => {
      on = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const flow: { at: number; next: string; go: () => void; busy?: boolean } | null = (() => {
    if (seeding) return { at: start, next: 'Getting the step ready', go: () => {}, busy: true }
    if (!joined) return { at: 0, next: 'Join', go: () => ((startedAt.current = Date.now()), setJoined(true)) }
    if (phase === 'hello') {
      if (helloAt === 'greet') return { at: 1, next: 'The question', go: () => ((skip.current = 'greet'), stopSpeaking(), pause(false), setCaption('')) }
      if (helloAt === 'ask') return ivy === 'listening' ? { at: 2, next: 'Answer', go: () => listenResolve.current?.(demoAnswerRef.current) } : heard ? { at: 2, next: 'Candidate has answered', go: () => {}, busy: true } : { at: 2, next: 'The question', go: () => ((skip.current = 'greet'), stopSpeaking(), pause(false), setCaption('')) }
      return { at: 3, next: 'Walkthrough', go: () => ((skip.current = 'intro'), stopSpeaking(), pause(false), setCaption('')) }
    }
    if (phase === 'coding' && !started) return { at: 4, next: 'Start the task', go: () => ((skip.current = 'tour'), stopSpeaking(), pause(false), setSpot(null), setCaption('')) }
    if (phase === 'coding') {
      if (running) return { at: !run ? 7 : 8 + Math.min(taskAt, 2), next: 'Finish the run', go: () => (stopSpeaking(), finishRun.current?.()) }
      if (acting) return { at: !installed ? 5 : !devRunning ? 6 : !run ? 7 : 8 + Math.min(taskAt, 2), next: 'Speed up', go: () => ((hurry.current = true), undefined) }
      if (confirm) return { at: 11, next: 'Confirm submit', go: () => submit() }
      if (!installed) return { at: 5, next: 'Install', go: () => void typeCmd('npm install') }
      if (!devRunning) return { at: 6, next: 'Start the app', go: () => void typeCmd('npm run dev') }
      if (!run) return { at: 7, next: 'Run the tests', go: () => void playRun() }
      const i = TASKS.findIndex((_t, k) => !taskPass(run, k))
      if (i >= 0) return { at: 8 + i, next: `Fix ticket ${i + 1}`, go: () => (stopSpeaking(), fixTicket(i)) }
      return { at: 11, next: 'Submit', go: () => (stopSpeaking(), void playSubmit()) }
    }
    if (phase === 'wrap') return { at: 12, next: ivy === 'listening' ? 'Answer' : 'Skip to the answer', go: () => (ivy === 'listening' ? listenResolve.current?.(demoAnswerRef.current) : stopSpeaking()) }
    return null
  })()
  const flowRef = useRef(flow)
  flowRef.current = flow
  // Previous: the session opens again at the step before this one. While the candidate is at work on a step
  // or a run is on, it opens again at the start of that step.
  const at = flow?.at ?? FLOW.length - 1
  const backTo = seeding ? -1 : phase === 'coding' && started && (acting || !!running) ? at : at - 1
  const back = () => backTo >= 0 && onBack?.(backTo, startedAt.current)
  const backRef = useRef(back)
  backRef.current = back
  // Press v: a floating bar to mute Ivy, pause her, and step back and forth through the whole session. Press v
  // again to hide it. It is the presenter's, not the candidate's: dark glass, icons only, the words in the tooltips.
  const barEl = bar && (
        <div className={`glass fixed left-1/2 z-[60] flex -translate-x-1/2 items-center gap-1 rounded-xl p-1 bottom-14`}>
          <button type="button" onClick={() => (setMuted(!muted), setMutedState(!muted))} title={muted ? 'Unmute Ivy' : 'Mute Ivy'} aria-label={muted ? 'Unmute Ivy' : 'Mute Ivy'} aria-pressed={muted} className={`glass-btn ${muted ? 'is-on' : ''}`}>
            <Fa name={muted ? 'o-speaker-x-mark' : 'o-speaker-wave'} size={16} />
          </button>
          <button type="button" onClick={() => pause(!paused)} title={paused ? 'Resume' : 'Pause'} aria-label={paused ? 'Resume' : 'Pause'} aria-pressed={paused} className={`glass-btn ${paused ? 'is-on' : ''}`}>
            <Fa name={paused ? 'o-play' : 'o-pause'} size={16} />
          </button>
          <span className="glass-rule" />
          <button type="button" onClick={back} disabled={backTo < 0} title={backTo < 0 ? 'First step' : backTo === at ? `Start ${FLOW[at]} again (p)` : `Previous: ${FLOW[backTo]} (p)`} aria-label="Previous step" className="glass-btn">
            <Fa name="o-arrow-right" size={16} className="-scale-x-100" />
          </button>
          {/* The flow: where the session is, a block per step, and the step's name. */}
          <span className="flex items-center gap-2 px-2">
            <span className="flex items-center gap-0.5" aria-hidden>
              {FLOW.map((name, i) => <span key={name} title={name} className={`glass-step ${i < at ? 'is-done' : i === at ? 'is-now' : ''}`} />)}
            </span>
            <span className="glass-text whitespace-nowrap t-p3 font-medium">{FLOW[at]}</span>
          </span>
          <button type="button" onClick={flow?.go} disabled={!flow || flow.busy} title={!flow ? 'End of the session' : flow.busy ? flow.next : `Next: ${flow.next} (n)`} aria-label="Next step" className="glass-btn">
            <Fa name="o-arrow-right" size={16} />
          </button>
        </div>
      )
  // The session is over: Ivy stops at once and stays quiet whatever the script still has queued, the Tavus call ends,
  // and the camera and microphone are let go (the light goes off).
  useEffect(() => {
    if (phase !== 'done') return
    alive.current = false
    silence()
    setIvy('quiet')
    setCaption('')
    setSpot(null)
    tavus.stop()
    selfStream?.getTracks().forEach((t) => t.stop())
    setSelfStream(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])
  // After every hook: the end screen replaces the workspace.
  if (phase === 'done') return <><Done run={run} used={elapsed} leftEarly={leftEarly} steps={STEPS.filter((st) => done[st.id]).length} onRejoin={() => onBack?.(0, Date.now())} />{barEl}</>
  const locked = phase !== 'coding' || submitted || !started
  const canRun = phase === 'coding' && started

  return (
    <div className="flex h-full bg-[var(--tsr-bg-surface)] text-[var(--tsr-text-primary)]">

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        {offline && (
          <div className="flex h-8 shrink-0 items-center justify-center gap-2 bg-[var(--tsr-warning-surface)] t-p3 text-[var(--tsr-warning-strong)]">
            <Fa name="o-signal-slash" size={13} /> Connection lost. Your work is saved up to a moment ago; reconnecting. Ivy will pick up where you were.
          </div>
        )}
        {/* One row for the whole session: the stage (the call) or the workspace on the left, the channel on the right.
            The channel is there from the first hello, so Ivy's words and the candidate's answers are in one thread throughout. */}
        <div className="relative flex min-h-0 flex-1">
          {phase === 'hello' ? <div className="min-w-0 flex-1" /> : (
          <div className="layout-in flex min-w-0 flex-1">
          <Workspace
            files={files}
            active={active}
            setActive={setActive}
            onEdit={(name, value) => {
              lastActivity.current = Date.now()
              setFiles((fs) => fs.map((f) => (f.name === name && !f.readOnly ? { ...f, value } : f)))
            }}
            onFiles={(u) => {
              lastActivity.current = Date.now()
              setFiles(u)
            }}
            onEvent={(text, tone) => add('event', text, tone)}
            run={last ? { ...last.result, tests: counted(last.result, last.taskAt) } : null}
            onRun={doRun}
            testsPane={<TestsPane running={running} last={last} taskAt={taskAt} stale={stale} installed={installed} onProceed={proceed} />}
            onLeave={() => setLeaving(true)}
            showLeave={!chatOpen}
            onSubmit={askSubmit}
            canSubmit={!locked && !running && !!last}
            submitLabel={last && stale ? 'Run and submit' : 'Submit'}
            running={!!running}
            locked={locked}
            canRun={canRun}
            showFiles={!narrow}
            elapsed={mmss(elapsed)}
            onToggleChat={() => setChatOpen((v) => !v)}
            installed={installed}
            devRunning={devRunning}
            onAction={(k) => (k === 'install' ? setInstalled(true) : k === 'dev' ? setDevRunning(true) : setCommitted(true))}
            script={script}
            hand={hand}
            reveal={reveal}
            lean={!demo}
          />
          </div>
          )}
          {/* On the right: the channel with Ivy: header, the thread, Progress, the call's two tiles, the controls. */}
          {(chatOpen || phase === 'hello') && !ivyJoining && (
            <aside className="chat-in flex w-[328px] shrink-0 flex-col border-l border-[var(--tsr-border-subtle)] max-[1000px]:w-[300px]">
              {/* Tessera Real-Time Push Pane Header: title, the company as a chip, and one action, Leave (the Tessera
                  tertiary destructive button with a leading icon), beside the call it ends. */}
              <PushPaneHeader
                title="Project task"
                chip={COMPANY}
                height={phase === 'hello' ? PAGE_HEADER : WORKSPACE_STRIP}
                className={fr('call')}
                actions={
                  <span data-leave className="flex">
                    <TsrButton type="tertiary-destructive" icon="o-phone-down" onClick={() => setLeaving(true)}>
                      Leave
                    </TsrButton>
                  </span>
                }
              />

              {/* The thread, Slack-shaped: avatar, name, time, text. Workspace events as one-line system notes. */}
              <div data-thread className="min-h-0 flex-1 overflow-auto px-4 py-3">
                {lines.map((l, i) =>
                  l.who === 'event' ? (
                    <div key={i} className="mb-3 flex items-start gap-2 pl-10 t-p3 text-[var(--tsr-text-body)]">
                      <Fa name={l.tone === 'ok' ? 'o-check-circle' : 'o-exclamation-circle'} size={14} className={`mt-1 shrink-0 ${l.tone === 'ok' ? 'text-[var(--tsr-success-strong)]' : 'text-[var(--tsr-warning-strong)]'}`} />
                      <span>
                        {l.text} <span className="text-[var(--tsr-text-subtle)]">· {l.t}</span>
                      </span>
                    </div>
                  ) : (
                    <Msg key={i} who={l.who} t={l.t}>
                      {l.text}
                    </Msg>
                  ),
                )}
                {/* While Ivy speaks: a moving level, not a text cursor. Her words join the thread once she has said them. */}
                {(ivy === 'speaking' || retell.partial?.who === 'ivy') && (
                  <div data-speaking>
                    <Msg who="ivy" t={clock()}>
                      <span className="flex items-start gap-2">
                        <span className="speaking-bars mt-1 shrink-0" aria-hidden><i /><i /><i /><i /></span>
                        {retell.partial?.who === 'ivy' ? <span>{retell.partial.text}</span> : <span className="text-[var(--tsr-text-subtle)]">Speaking…</span>}
                      </span>
                    </Msg>
                  </div>
                )}
                {/* The candidate speaking: the same moving bars, on their side. Their words, when the browser transcribes them, replace it. */}
                {(youSpeaking || retell.partial?.who === 'you') && !voice && (
                  <div data-you-speaking>
                    <Msg who="you" t={clock()}>
                      <span className="flex items-start gap-2">
                        <span className="speaking-bars mt-1 shrink-0" aria-hidden><i /><i /><i /><i /></span>
                        {retell.partial?.who === 'you' ? <span>{retell.partial.text}</span> : <span className="text-[var(--tsr-text-subtle)]">Speaking…</span>}
                      </span>
                    </Msg>
                  </div>
                )}
                {/* The candidate's words as they are heard, then the state: listening, or muted. */}
                {voice && (
                  <Msg who="you" t={clock()}>
                    <span className="caret">{voice}</span>
                  </Msg>
                )}
                {ivy === 'listening' && !voice && (
                  <div data-listening className="mb-3 flex items-center gap-2 pl-10 t-p3 text-[var(--tsr-text-body)]">
                    {micOn ? <Fa name="o-microphone" size={13} className="text-[var(--tsr-success-strong)]" /> : <Fa name="o-microphone-slash" size={13} className="text-[var(--tsr-error-strong)]" />}
                    {micOn ? 'Ivy is listening' : 'You are muted'}
                  </div>
                )}
                <div ref={threadEnd} />
              </div>

              {/* The steps, pinned above the composer: the current one marked, the two coding steps open to their brief. */}
              {phase !== 'hello' && (
              <div data-spot="tasks" className={`shrink-0 border-t border-[var(--tsr-border-subtle)] ${fr('steps')}`}>
                {/* Progress as a banner: a light grey strip across the chat, sitting on the divider over the controls.
                    A block per step, filled when done; the strip opens the steps. No chevrons. */}
                <button type="button" onClick={() => setStepsOpen((v) => !v)} aria-expanded={stepsOpen} title={stepsOpen ? 'Hide the steps' : 'Show the steps'} className="flex h-9 w-full items-center gap-2 bg-[var(--tsr-bg-elevated)] px-3 text-left t-p3 transition-colors duration-150 hover:bg-[var(--tsr-border-subtle)]">
                  <span className="font-medium">Progress</span>
                  <span className="flex items-center gap-0.5" aria-hidden>
                    {STEPS.map((st) => <span key={st.id} className={`h-2 w-4 rounded-sm transition-colors duration-300 ${done[st.id] ? 'bg-[var(--tsr-success-strong)]' : 'bg-[var(--tsr-border-primary)]'}`} />)}
                  </span>
                  <span className="ml-auto tabular text-[var(--tsr-text-body)]">{doneCount} of {STEPS.length} done</span>
                </button>
                {stepsOpen && (
                <ol className="max-h-[260px] overflow-auto border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">
                  {STEPS.map((st, i) => {
                    const isDone = done[st.id]
                    const t = st.task
                    const results = t ? (run?.tests.filter((x) => t.tests.includes(x.name)) ?? []) : []
                    const passed = results.filter((x) => x.pass).length
                    const openNow = openTask === st.id
                    return (
                      <li key={st.id} className={i > 0 ? 'border-t border-[var(--tsr-border-subtle)]' : ''}>
                        <button type="button" onClick={() => setOpenTask(openNow ? null : st.id)} className="flex w-full items-center gap-2 px-3 py-1.5 text-left t-p3 hover:bg-[var(--tsr-bg-muted)]">
                          <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full t-p4 ${isDone ? 'bg-[var(--tsr-success-strong)] text-[var(--tsr-text-on-primary)]' : 'bg-[var(--tsr-bg-elevated)] text-[var(--tsr-text-body)]'}`}>
                            {isDone ? <Fa name="o-check" size={10} /> : i + 1}
                          </span>
                          <span className={`min-w-0 flex-1 truncate ${isDone ? 'text-[var(--tsr-text-body)]' : ''}`}>{st.title}</span>
                          {t && run && !isDone && <span className="shrink-0 tabular t-p3 text-[var(--tsr-warning-strong)]">{passed}/{t.tests.length}</span>}
                        </button>
                        {openNow && (
                          <div className="px-3 pb-3 pl-10 t-p3 text-[var(--tsr-text-body)]">
                            <p dangerouslySetInnerHTML={{ __html: (t ? t.brief : st.hint).replace(/\*\*(.+?)\*\*/g, '<b class="text-[var(--tsr-text-primary)]">$1</b>').replace(/`(.+?)`/g, '<code class="mono rounded bg-[var(--tsr-bg-elevated)] px-1 t-p3 text-[var(--tsr-text-primary)]">$1</code>') }} />
                            {t && (
                              <ul className="mt-2 flex flex-col gap-0.5">
                                {t.tests.map((n) => {
                                  const r = run?.tests.find((x) => x.name === n)
                                  return (
                                    <li key={n} className="flex items-center gap-1.5">
                                      <Fa name={r ? (r.pass ? 'o-check-circle' : 'o-x-circle') : 'o-minus'} size={12} className={r ? (r.pass ? 'text-[var(--tsr-success-strong)]' : 'text-[var(--tsr-error-strong)]') : 'text-[var(--tsr-text-subtle)]'} />
                                      <span className="mono truncate t-p3">{n}</span>
                                    </li>
                                  )
                                })}
                              </ul>
                            )}
                            {t && (
                              <button type="button" onClick={() => setActive('src/App.jsx')} className="mt-2 t-p3 font-medium text-[var(--tsr-interactive-link)] hover:underline">
                                Open src/App.jsx
                              </button>
                            )}
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ol>
                )}
              </div>
              )}

              {/* The call, under Progress and over the controls: Ivy, voice only, and the candidate's own tile, side by
                  side. Both have their place here for the whole session; nothing floats over the workspace. The tiles
                  from the opening call arrive at exactly these two places. Ivy speaking shows as the blue speech
                  border on her tile; there is no status line under the tiles. */}
              <div className={`grid shrink-0 transition-[grid-template-rows] duration-300 ease-out ${phase === 'hello' ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'}`}>
              <div data-spot="call" className={`min-h-0 overflow-hidden ${fr('call')}`}>
              <div className="p-3">
                <div className="flex gap-2">
                  {/* Two Tessera Video Tiles. Ivy is voice only here, so hers is the camera-off tile with her picture as
                      the avatar; the blue speech border shows while she speaks. */}
                  <VideoTile
                    on={false}
                    speaking={ivy === 'speaking' && !paused}
                    name="Ivy"
                    avatar={<IvyFace size={40} />}
                    className="aspect-[284/172] min-w-0 flex-1"
                    data-ivy-state={paused ? 'paused' : ivy}
                  />
                  <VideoTile on={!!selfView} speaking={youSpeaking} name={CANDIDATE.name} mic={micOn ? 'on' : 'off'} hand={raised} initials={CANDIDATE.initials} avatarPx={40} data-spot="self" className={`aspect-[284/172] min-w-0 flex-1 ${fr('self')}`}>
                    <SelfVideo stream={selfView} />
                  </VideoTile>
                </div>
              </div>
              </div>
              </div>

              {/* The call's controls, in place of a message box. Tessera Icon Buttons in a row shaped like the Real-Time
                  Dock (52 high, 8 around, 12 apart): mic, camera and raise hand on the left, settings at the far right. */}
              <div data-spot="controls" className="flex h-13 shrink-0 items-center justify-between border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] p-2">
                <div className="flex items-center gap-3">
                  <span className="relative flex">
                    <TsrIconButton icon={micOn ? 'o-microphone' : 'o-microphone-slash'} title={micOn ? 'Mute' : 'Unmute'} selected={!micOn} onClick={() => setMicOn((v) => !v)} />
                    {hearing && <span className="pulse-dot pointer-events-none absolute right-1 top-1 h-2 w-2 rounded-full bg-[var(--tsr-destructive-primary)]" />}
                  </span>
                  <TsrIconButton icon={camOn ? 'o-video-camera' : 'o-video-camera-slash'} title={camOn ? 'Turn the camera off' : 'Turn the camera on'} selected={!camOn} onClick={() => setCamOn((v) => !v)} />
                  {!retell.live && <TsrIconButton icon="o-hand-raised" title={raised ? 'Lower your hand' : 'Raise your hand'} selected={raised} disabled={ivy === 'listening' && !raised} onClick={toggleHand} />}
                </div>
                {phase === 'coding' && started && dictationSupported() && !demo && (
                  <span className="min-w-0 flex-1 truncate px-2 text-center t-p4 text-[var(--tsr-text-subtle)]">{!micOn ? 'Unmute to talk to Ivy' : retell.live ? 'Talk to Ivy any time' : wake === 'blocked' ? 'Mic blocked: raise your hand' : wake === 'offline' ? 'No speech service: raise your hand' : 'Say “Ivy” to ask'}</span>
                )}
                <TsrIconButton icon="o-cog-6-tooth" title="Settings" onClick={() => setSettings(true)} />
              </div>
            </aside>
          )}
          {/* The stage: beside the channel on the call, over the whole row for the moment the tiles travel to it. */}
          {(phase === 'hello' || handoff) && (
            <div className={`absolute inset-y-0 left-0 z-20 flex ${phase === 'hello' ? (ivyJoining ? 'right-0' : 'right-[328px] max-[1000px]:right-[300px]') : 'pointer-events-none right-0'}`}>
              {preparing > 0 && <WorkspaceLoading ms={preparing} />}
              <Stage cue={cue} ivy={paused ? 'quiet' : ivy} youSpeaking={youSpeaking} live={tavus.status === 'live' ? tavus.ivyVideo : null} waiting={ivyJoining} stream={selfView} micOn={micOn} hand={raised} clock={joined ? mmss(elapsed) : undefined} handoff={handoff && phase !== 'hello'} />
            </div>
          )}
        </div>
        {/* The lobby: devices, consent, then Join. Browsers only allow sound after a gesture, and Join is that gesture. */}
        {!joined && <Lobby stream={selfStream} camOn={camOn} micOn={micOn} camId={camId} onCam={setCamOn} onMic={setMicOn} onCamId={setCamId} onJoin={() => ((startedAt.current = Date.now()), setJoined(true))} />}
      </div>

      <Spotlight id={spot} />

      {/* The played candidate's pointer, with their name on it, and a ring where they click. */}
      {ptr && (
        <div className="ptr" style={{ transform: `translate(${ptr.x}px, ${ptr.y}px)`, ['--ptr-ms' as string]: `${ptr.ms}ms` }} aria-hidden>
          {ptrClick > 0 && <span key={ptrClick} className="ptr-click absolute -left-3 -top-3 h-6 w-6 rounded-full border-2 border-[var(--tsr-interactive-primary)]" />}
          <svg width="18" height="22" viewBox="0 0 18 22" className="drop-shadow-sm">
            <path d="M1 1v17l4.6-4.2 3 7 2.9-1.3-3-6.8H15L1 1z" fill="var(--tsr-interactive-primary)" stroke="var(--tsr-bg-surface)" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
          <span className="absolute left-4 top-5 whitespace-nowrap rounded bg-[var(--tsr-interactive-primary)] px-1.5 t-p4 font-medium text-[var(--tsr-text-on-primary)]">{CANDIDATE.name}</span>
        </div>
      )}
      {barEl}

      {settings && (
        <TsrModal title="Settings" onClose={() => setSettings(false)} width={340}>
          <div className="flex flex-col gap-6 pb-1">
            <DeviceSettings stream={selfStream} micOn={micOn} camId={camId} onCamId={setCamId} />
          </div>
        </TsrModal>
      )}

      {leaving && (
        <TsrModal
          title="Leave the session?"
          onClose={() => setLeaving(false)}
          footer={
            <>
              <TsrButton onClick={() => setLeaving(false)}>Stay</TsrButton>
              <TsrButton type="primary-destructive" data-act="leave" onClick={() => (setLeaving(false), setLeftEarly(true), setPhase('done'))}>
                Leave
              </TsrButton>
            </>
          }
        >
          <p className="t-p2 text-[var(--tsr-text-body)]">{submitted ? 'Your work is submitted. Leaving ends the conversation with Ivy.' : 'Your work is not submitted yet. It is saved, and you can reopen this link to continue, but the session ends here if you leave.'}</p>
        </TsrModal>
      )}

      {confirm && (
        <TsrModal
          title="Submit your work?"
          onClose={() => setConfirm(false)}
          footer={
            <>
              <TsrButton onClick={() => setConfirm(false)}>Keep working</TsrButton>
              <TsrButton type="primary" data-act="confirm-submit" onClick={submit}>
                Submit
              </TsrButton>
            </>
          }
        >
          <p className="t-p2 text-[var(--tsr-text-body)]">
            {last ? (last.result.error ? 'The last run did not compile. ' : `${last.result.tests.filter((t) => t.pass).length} of ${last.result.tests.length} tests pass, ${TASKS.filter((_t, i) => taskPass(last.result, i)).length} of ${TASKS.length} tickets done. `) : ''}
            This is your answer. After submitting you cannot edit the code.
          </p>
        </TsrModal>
      )}
    </div>
  )
}

// One message in the channel, as Tessera Chat bubbles. Recipient (Ivy): display picture, a header with the name
// and the time, the bubble on the left. Sender (the candidate): header and bubble on the right.
function Msg({ who, t, children }: { who: 'ivy' | 'you'; t: string; children: ReactNode }) {
  if (who === 'you')
    return (
      <div className="mb-3 flex flex-col items-end">
        <span className="mb-1 flex items-baseline gap-2 t-p3">
          <span className="text-[var(--tsr-text-subtle)]">{t}</span>
          <span className="font-medium">You</span>
        </span>
        <TsrBubble from="sender">{children}</TsrBubble>
      </div>
    )
  return (
    <div className="mb-3 flex items-start gap-2">
      <IvyFace size={32} />
      <span className="flex min-w-0 flex-1 flex-col items-start">
        <span className="mb-1 flex items-baseline gap-2 t-p3">
          <span className="font-medium">Ivy</span>
          <span className="text-[var(--tsr-text-subtle)]">{t}</span>
        </span>
        <TsrBubble from="recipient">{children}</TsrBubble>
      </span>
    </div>
  )
}

// The part of the screen Ivy is talking about, drawn over everything so no pane clips it.
function Spotlight({ id }: { id: Spot }) {
  const [box, setBox] = useState<DOMRect | null>(null)
  useEffect(() => {
    if (!id) {
      setBox(null)
      return
    }
    const measure = () => {
      const el = document.querySelector<HTMLElement>(`[data-spot="${id}"]`)
      setBox(el ? el.getBoundingClientRect() : null)
    }
    measure()
    const t = window.setInterval(measure, 250)
    window.addEventListener('resize', measure)
    return () => (window.clearInterval(t), window.removeEventListener('resize', measure))
  }, [id])
  if (!id || !box) return null
  return (
    <div className="spot-ring" style={{ left: box.left - 4, top: box.top - 4, width: box.width + 8, height: box.height + 8 }}>
      <span className="spot-tag">Ivy</span>
    </div>
  )
}

// The wait between the conversation and the workspace: the environment starting, step by step.
function WorkspaceLoading({ ms }: { ms: number }) {
  const steps = ['Starting your environment', 'Allocating compute', 'Installing your tools', 'Loading the project', 'Getting everything ready']
  const [n, setN] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => setN((v) => Math.min(steps.length, v + 1)), Math.max(200, ms / (steps.length + 0.5)))
    return () => window.clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms])
  return (
    <div role="status" aria-live="polite" className="chat-in pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-[var(--tsr-bg-muted)]/90 backdrop-blur-sm">
      <div className="w-[360px] rounded-2xl border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] p-6 shadow-md">
        <h2 className="mb-1 t-h4">Setting up your workspace</h2>
        <p className="mb-4 t-p3 text-[var(--tsr-text-body)]">This usually takes a few seconds.</p>
        <ul className="mb-4 flex flex-col gap-2.5">
          {steps.map((label, i) => (
            <li key={label} className={`flex items-center gap-2.5 t-p2 transition-opacity duration-300 ${i <= n ? 'opacity-100' : 'opacity-40'}`}>
              {i < n ? (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--tsr-success-surface)] text-[var(--tsr-success-strong)]"><Fa name="o-check" size={11} /></span>
              ) : (
                <span className={`flex h-5 w-5 items-center justify-center text-[var(--tsr-text-body)] ${i === n ? 'animate-spin' : ''}`}><Fa name="o-arrow-path" size={13} /></span>
              )}
              {label}
            </li>
          ))}
        </ul>
        <div className="h-1 overflow-hidden rounded-full bg-[var(--tsr-bg-elevated)]">
          <div className="h-full rounded-full bg-[var(--tsr-interactive-primary)]" style={{ width: '100%', transformOrigin: 'left', animation: `warm ${ms}ms linear both` }} />
        </div>
      </div>
    </div>
  )
}

function Done({ run, used, leftEarly, steps, onRejoin }: { run: RunResult | null; used: number; leftEarly: boolean; steps: number; onRejoin: () => void }) {
  const pass = run && !run.error ? run.tests.filter((t) => t.pass).length : 0
  const minutes = `${Math.max(1, Math.round(used / 60))} min`
  // Left in the middle: say so plainly, show how far they got, and let them come back. Reached the end: the thank you.
  const stats = leftEarly
    ? [
        ['Steps done', `${steps} of ${STEPS.length}`],
        ['Tests', run ? `${pass} of ${run.tests.length}` : 'Not run'],
        ['Time used', minutes],
      ]
    : [
        ['Project task', 'Submitted'],
        ['Tests', run ? `${pass} of ${run.tests.length}` : 'Not run'],
        ['Time used', minutes],
      ]
  return (
    <div className="flex min-h-full items-center justify-center bg-[var(--tsr-bg-muted)] p-8">
      <div className="w-full max-w-[520px] rounded-2xl border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] p-10 text-center">
        <span className={`mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full ${leftEarly ? 'bg-[var(--tsr-bg-elevated)] text-[var(--tsr-text-body)]' : 'bg-[var(--tsr-success-surface)] text-[var(--tsr-success-strong)]'}`}>
          <Fa name={leftEarly ? 'o-phone-down' : 'o-check'} size={26} />
        </span>
        <h1 className="mb-1 t-h2">{leftEarly ? 'You left the session' : 'Task complete'}</h1>
        <p className="mb-6 t-p2 text-[var(--tsr-text-body)]">
          {leftEarly ? 'Ivy has stopped, and your camera and microphone are off. What you did so far is saved.' : `Thanks. Everything is saved for the ${COMPANY} team.`}
        </p>
        <dl className="mb-6 grid grid-cols-3 gap-3">
          {stats.map(([k, v]) => (
            <div key={k} className="rounded-lg bg-[var(--tsr-bg-muted)] p-3">
              <dt className="t-p3 text-[var(--tsr-text-body)]">{k}</dt>
              <dd className="t-p2 font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        {leftEarly ? (
          <div className="flex flex-col items-center gap-3">
            <TsrButton type="primary" icon="o-arrow-path" onClick={onRejoin}>Start the session again</TsrButton>
            <p className="t-p3 text-[var(--tsr-text-body)]">Or close this window.</p>
          </div>
        ) : (
          <p className="t-p2 text-[var(--tsr-text-body)]">A member of the {COMPANY} team will be in touch within three working days. You can close this window.</p>
        )}
      </div>
    </div>
  )
}
