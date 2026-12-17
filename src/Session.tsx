import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Fa, TsrButton, TsrIconButton, TsrModal, TsrPillTabs } from './tessera'
import { Workspace, TESTS, PREVIEW, TERMINAL, type Hand } from './Workspace'
import { TestsPane, type Running } from './Tests'
import { counted, taskPass, RUN_MS } from './testrun'
import { KindSwitch } from './KindSwitch'
import { KIND, META, PRESENTER_OPEN, SHELL } from './kind'
import { CompanyMark } from './Brand'
import { SelfVideo } from './SelfVideo'
import { Feedback } from './Feedback'
import { Spoken } from './Ivy'
import { IvyOrb, ORB_TWO_LINES } from './alt/IvyOrb'
import { TwoLines } from './alt/TwoLines'
import { TimeLeft } from './TimeLeft'
import { ChatHeader, ChatInput, ChatLine, ChatNote, ChatTyping, SpokenNote, isQuestion, ivyAnswer } from './Chat'
import { ProjectMap, type MapMark } from './ProjectMap'
import { ProgressTrail } from './ProgressTrail'
import { GuardBell, GuardStrip, PATH_SAY, guardEvent, guardFor, guardTip, type Guard, type GuardKind } from './OffPath'
import { DeviceSettings, useMicLevel, useVoiced } from './Devices'
import { Setup, type SetupControl } from './Setup'
import { SelfCard, SelfView, SessionBar, VideoTile, WORKSPACE_STRIP, useSelfPinned, type CallNotice } from './RealTime'
import { CANDIDATE, COMPANY, DEMO_EDITS, DEMO_FILE, DEMO_PLAY, INVITE, PROJECT_MAP, ROLE, STARTER, STEPS, TASKS, type File, type RunResult, type StepId } from './task'
import { runTests } from './sandbox'
import { elevenReady, isMuted, isPaused, plain, prefetchAll, setBargeIn, setMuted, setPaused, speak, stopSpeaking, wait } from './speech'
import { dictationSupported, useDictation, useVoiceEnd } from './dictation'
import { trailsOff } from './names'
import { endTavus, switchTavusFace, tavusFace } from './tavus'
import { PICK_IVY, askChange, changeAsked, ivyFrom, ivyNow as ivyLook, ivyOf, onChange as onChangeAsked, onIvyLook, setIvyLook, useAgentName, type Change, type IvyId, type IvyOption } from './ivys'
import { IvyPane } from './IvyChoice'
import { playSample, stopSample, useSample } from './sample'
import { CameraCard, CameraView, camUsable, drawnFrom, useCameraAvatars, type CameraActs } from './CameraAvatars'
import { spoken as asSaid } from './natural'
import { TurnStatus, type Turn } from './alt/TurnStatus'
import { AvatarPane, ICEBREAKERS, trackFrom } from './Intro'
import { AVATARS, AvatarArt, PICKED_LINES, avatarFrom, pickedLine, type AvatarId, type AvatarOption } from './YouAvatars'
import { remember, secondsSince, track } from './analytics'
import { LIVE } from './mode'
import { usePasteGuard } from './pasteGuard'
import { VoicePanel } from './VoicePanel'

type Phase = 'hello' | 'coding' | 'wrap' | 'done'
type IvyState = 'speaking' | 'listening' | 'quiet'
// The thread in the Ivy pane: what Ivy said, what the candidate said, and what happened in the workspace.
// `turn`: which of Ivy's turns a line of hers belongs to. A turn ends when she stops to wait for the candidate.
// `voice`: the candidate said it aloud (v273): the thread shows that they did, not the words as heard.
type Line = { who: 'ivy' | 'you' | 'event'; text: string; t: string; tone?: 'ok' | 'warn'; turn?: number; voice?: boolean }
// What the ring sits on: a part of the workspace, or one row of the file tree ('file:README.md', 'dir:src').
type Spot = 'self' | 'call' | 'chat' | 'controls' | 'files' | 'tasks' | 'run' | 'console' | 'preview' | 'editor' | `file:${string}` | `dir:${string}` | null

// The project task is independent work: Ivy does not hint or comment until the candidate submits.
const SILENT = true
// Every fixed line Ivy says, fetched from ElevenLabs ahead of time so nothing waits on the network.
// The opening: Ivy has met the candidate in the set-up; she says what this assessment is and what she is, asks one
// general question, and only then moves to the coding part.
// v251: cues in square brackets are for the voice (ElevenLabs v3), never shown.
const GREET = `[cheerfully] Good, ${CANDIDATE.first}. This is your coding assessment with ${COMPANY}, for the ${ROLE.toLowerCase()} role.`
// She runs the assessment, not the code: the candidate does that. So she says what she does, not "I run it".
const AI_NOTE = 'I will take you through it. You work in a real workspace, and I ask you a few questions along the way.'
const THANKS = `[warmly] Thank you, ${CANDIDATE.first}. Good to have you here.`
 // v254, the intro on the call: the picture, and what the icebreakers set. Cues in brackets are for the voice.
// v330: her other looks, offered once she has said who she is; why to choose and what it changes, in one line.
const LOOK_OFFER = '[warmly] One thing first: you can choose who takes you through it, or have just a voice. It changes nothing in your assessment. Click one on the right to meet them, then close the panel. Or say keep.'
const LOOK_KEPT = 'Good, I will stay with you.'
// v344: each introduces themselves by their name.
const introOf = (v: IvyOption) => (v.kind === 'voice' ? 'Just my voice from here.' : v.id === 'ivy' ? `[warmly] It's ${v.name} again.` : `[warmly] Hi, I'm ${v.name}.`)
// A press in the pane reaches the listening loop as this, then the look's id; the chat shows it in words.
const IVY_PICK = '__ivy__'
const pickSaid = (id: IvyId) => {
  const v = ivyOf(id)
  return v.kind === 'voice' ? 'Just your voice, please.' : `${v.name}, please.`
}
const PICK_ASK = '[warmly] Before we start, pick an avatar for yourself for this session. They are numbered on the right: say a number, or click one and confirm.'
const PICK_AGAIN = 'I did not catch which one. Say a number, like three, or click one on the right and confirm.'
// v326: with the camera drawing on, she offers it too, and says what happens once they ask for it.
const PICK_ASK_CAM = '[warmly] Before we start, pick an avatar for yourself for this session. Say a number, or click one on the right and confirm. Or say camera, and I will draw you from your camera.'
// v337: the camera's steps, one line each (CameraAvatars.tsx). Saying it and pressing it do the same.
const CAM_READY = 'Let us take your photo. Look into the camera, and say ready when you are, or press Take photo.'
const CAM_AGAIN = 'Let us take another. Say ready when you are.'
const CAM_COUNT = 'Three. Two. One.'
const CAM_REVIEW = 'Here is your photo. Shall I use this one, or take another?'
const CAM_DRAWING = 'Drawing you now, in six styles. It can take about half a minute. They are numbered: say a number, or click one and confirm.'
const CAM_FAILED = 'I could not draw you this time. Shall I try again, or will you pick a character?'
const CAM_MISSED = 'That one did not come out. Pick another.'
const CAM_PRIVACY = 'Your photo goes to OpenAI to draw your avatar. It is not used to assess you.'
const CAM_WHAT = { ready: 'Say ready, or press Take photo. Or say characters to go back.', review: 'Shall I use this photo, or take another?', styles: 'Say a number, or click one and confirm.', failed: 'Say try again, or characters to go back.' }
const PICK_BACK = 'Back to the characters. Say a number, or click one and confirm.'
// What a press on one of the camera's buttons answers with, if she is listening: the step it is at now says the rest.
const CAM_STEP = '__camera__'
const CAMERA_WORDS = /\b(camera|photo|picture|draw|myself)\b/i
const CAM_BACK = /\b(back|characters?|never ?mind|cancel|skip|instead)\b/i
const CAM_RETAKE = /\b(another|again|retake|redo|new photo|no|nope)\b/i
const CAM_YES = /\b(ready|yes|yeah|yep|ok|okay|sure|go|now|use|keep|this|good|fine|perfect|great)\b/i
const CAM_CONFIRM = /\b(confirm|keep|yes|this one|that one|perfect)\b/i
const PHOTO_PICK: AvatarOption = { id: 'photo', name: 'You', words: /$^/ }
const TRACK_FULL = '[cheerfully] Thanks, that helps a lot! From what you have told me, you get the full set: tasks 1 to 3, and task 4 as a stretch if you have time.'
const TRACK_FOCUS = '[warmly] Thanks, that helps! Let us keep it focused: tasks 1 to 3. Task 4 is there only if you have time left.'
const TO_CODING = 'Now to the coding part. It is one small project with three tasks.'
// What Ivy says off script: when the candidate's camera has been off for a while.
const CAMERA_ASK = `${CANDIDATE.first}, your camera is off. Please turn it on so we can continue.`
const CAMERA_THANKS = 'Thank you. Let us continue.'
// The time: Ivy says when ten and when five minutes are left, and what happens when none is. When the time is
// out the work is handed in as it stands, and she says so before her closing questions.
const TEN_LEFT = `Ten minutes left, ${CANDIDATE.first}.`
const FIVE_LEFT = 'Five minutes left. Submit when you are ready. When the time is up, your work is handed in as it stands.'
// Said in place of the five minute line when the candidate only starts working with less than that left.
const NEARLY_UP = 'The time is nearly up. When it is, your work is handed in as it stands.'
// v299 (Aswin: "let ivy celebrate verbally"): Submit is celebrated in her voice, not with a toast.
const WRAP_OPEN = '[excited] Well done, your work is in! Four short questions, then we are done. First: summarise the changes you made and the problem they address.'
// v334: handed in with tasks still open (finishing early, or after asking to stop): no "well done".
const WRAP_OPEN_EARLY = 'Thanks, your work is in as it stands. Four short questions, then we are done. First: summarise the changes you made and the problem they address.'
const WRAP_OPEN_TIMED = `That is time, ${CANDIDATE.first}. Your work is handed in as it stands. Four short questions, then we are done. First: summarise the changes you made and the problem they address.`
// The brief, a part at a time. Ivy scrolls the README to the part, lights it, says one line and waits for the
// candidate to say they have read it. A part that is work to do then goes onto the project map as its group:
// what was read in the middle of the screen becomes the checklist on the right.
const BRIEF: { sections: string[]; say: string; group?: string }[] = [
  { sections: ['top'], say: 'This is the brief: a small React app that lists books, and a few tasks to work on.' },
  { sections: ['getting-started'], say: 'First you get it running: install, start the app, then run the tests. Some tests fail on purpose.', group: 'setup' },
  { sections: ['ground-rules'], say: 'A few ground rules. Think out loud, and take the tasks in order.' },
  { sections: ['task-1'], say: 'Task one is a bug. Searching for dune in lower case finds nothing.', group: 't1' },
  { sections: ['task-2'], say: 'Task two is a bug as well. The star does nothing, and the count never changes.', group: 't2' },
  { sections: ['task-3'], say: 'Task three is a feature: a dropdown that sorts the list.', group: 't3' },
  { sections: ['task-4', 'tests'], say: 'If there is time left, task four and a test of your own. Then you hand in.', group: 'finish' },
]
const BRIEF_OPEN = 'This is your workspace. The README is open in the editor. It is the brief, and we will go through it together.'
// Making the session warm (v298, Aswin: "build 1 to 7"; the seven ideas for a fun, engaging and delightful
// assessment). 5: lower the stress. Said once the assessment starts, and when the candidate has been quiet a while.
const CALM = 'One more thing: asking me for help is fine, and it does not count against you. Go at your own pace.'
const IDLE = 'Take your time. If you are stuck, ask me, or open the help pages. No rush.'
// 4: what the candidate said at the start, back to them, from their first icebreaker answer.
function callbackLine(answers: string[]): string {
  const a = (answers[0] ?? '').toLowerCase()
  const tech = ['react', 'typescript', 'javascript', 'vue', 'angular', 'svelte', 'next'].find((t) => a.includes(t))
  if (tech) return `You said you work with ${tech === 'next' ? 'Next' : tech[0].toUpperCase() + tech.slice(1)} day to day, so this project should feel familiar.`
  return answers.length ? 'You told me what you work with day to day. A lot of it shows up in this project.' : 'This is a small React app; take a look around before you start.'
}
// Coding 3 has the map under the chat (v289).
const BRIEF_MAP = `That part is on your map now, under the ${SHELL ? 'chat' : 'files'}. The map fills as we read, and ticks off as you work.`
// Until Ivy brings the chat in, her words are a subtitle over the workspace. This is the line that brings it in.
// Coding 2 (v240) has no chat history on the right, only Ivy's orb and her line. Coding 3 has the same chat (v279,
// Aswin: "make the chat section as it is coding 2 with avatar").
const VOICE_CHAT = KIND === 'coding2' || SHELL
// Coding 4 (v308): the ending is spoken with Ivy in place of the end card.
const VERBAL_END = KIND === 'coding4'
// Coding 4 (v309, Aswin: "once the code is submitted, let ivy take the whole screen just like how it is in the beginning"):
// the questions after Submit are asked on the full-screen call of the opening, not in the workspace.
const FULL_WRAP = KIND === 'coding4'
// Coding 4, the ending (v334, Mani on 8 Dec: "Ivy onboards you, Ivy should also offboard you"; "a debrief, not a
// form ... nobody wants to click a button to give feedback"; "two questions, ignore the answer"). After the four
// questions on the work, on the same call: two about how it went for them, then what happens next, any questions,
// and goodbye. No feedback page. The answers are kept for the team, not scored.
const WRAP_DONE = `That is all on your work. Your code, the runs and your answers are saved for the ${COMPANY} team.`
const DEBRIEF = [
  { ask: 'Now two questions about you, not the code. How did it go for you? What went well, and what would you do differently with more time?', demo: 'The search fix went quickly. I lost time on the favourites bug before I saw the state was mutated; next time I would read the failing test first.', thanks: '[warmly] Thanks. That is a fair read of it.' },
  { ask: 'And how could we make this session better for the next person? Anything at all.', demo: 'Maybe say up front that the Preview updates on its own. I kept reloading it.', thanks: 'Thank you. I will pass that on.' },
]
const NEXT_STEPS = `Here is what happens next. The ${COMPANY} team reviews your work and my notes, and you will hear back within three working days.`
const ANY_QUESTIONS = 'Any questions for me before you go?'
const PASS_ON = `Good question. I will pass it to the ${COMPANY} team, and they will answer it when they get in touch.`
const GOODBYE = `[warmly] Thanks, ${CANDIDATE.first}, and good luck! You can close this window now.`
// Wanting out in the middle (v334, Mani: "model what happens if they go off the path, how Ivy steps in, how the exit
// happens, the final submission"): said or typed, Ivy steps in once with the choices, and Submit opens with what is
// still to do. Submitting from there is the exit; the closing call follows as for anyone.
const EXIT_WORDS = /\b(quit|give up|giving up|leave (now|the (test|assessment|session))|i (want|need|have) to (go|leave|stop)|can i (go|leave|stop|end)|stop (here|now|the (test|assessment|session))|end (it|this|here|now|the (test|assessment|session))|i'?m (done|finished|out)|exit)\b/i
const EXIT_SAY = `Before you go, ${CANDIDATE.first}: you can take a minute, ask me how something works, or hand in what you have now. Your work is saved either way. I have opened Submit for you, with what is still to do.`
const CHAT_INTRO =
  VOICE_CHAT
    ? 'From here we talk on the right. Answer me out loud, or type under me. I check in after each step.'
    : 'From here we talk in the chat, on the right. Everything said so far is there, and I check in after each step.'
// Two ways through the walkthrough, to compare: the chat opens when Ivy introduces it, after the brief; or her
// words stay large to the end of the walkthrough and the chat opens last. The S key shows a switch between them.
export type Walk = 'chat' | 'big'
// The stops after the brief: the files, the two folders, and the bar at the foot.
const WALK_FILES = 'On the left are the project files. The README is the brief; everything you need is in it.'
const WALK_SRC = 'src holds the app. You will work in App dot jsx, and the tests are in App dot test dot jsx.'
const WALK_HELP = 'help has short pages on how to install, run, preview, test and submit. Press Command K to find the right one.'
// v307 (Aswin: "add progress in walkthrough. ivy currently is not giving walthroguh of the progress trail"): Coding 4's
// stop at the trail, right after the chat comes in (the trail is under it).
const WALK_TRAIL = 'Under the chat is your progress trail. Each circle is a step, and your avatar walks along it as you finish them, turning the trail green. Point at any circle to see what it is.'
const WALK_RUN = 'Run tests is at the end of the tabs, and Submit will be at the top right. Start with npm install in the Terminal.'
// The walkthrough is over, and Ivy says so: the assessment starts with this line, with nothing to press.
const WALK_BEGUN = 'That is the workspace. The assessment begins now. The timer and the recording have started. I will check in after each step.'
const WALKS: { key: Walk; label: string }[] = [
  { key: 'chat', label: 'Chat opens when introduced' },
  { key: 'big', label: 'Large text to the end' },
]
const WALK_KEY = 'ivy-walk'
const firstWalk = (): Walk => {
  const asked = new URLSearchParams(window.location.search).get('walk')
  if (asked === 'chat' || asked === 'big') return asked
  try {
    return window.localStorage.getItem(WALK_KEY) === 'big' ? 'big' : 'chat'
  } catch {
    return 'chat'
  }
}
const LINES = [
  BRIEF_OPEN,
  ...BRIEF.map((b) => b.say),
  BRIEF_MAP,
  WALK_TRAIL,
  ...Object.values(PATH_SAY),
  CAMERA_ASK,
  CAMERA_THANKS,
  TEN_LEFT,
  FIVE_LEFT,
  NEARLY_UP,
  WRAP_OPEN_EARLY,
  WRAP_DONE,
  ...DEBRIEF.flatMap((d) => [d.ask, d.thanks]),
  NEXT_STEPS,
  ANY_QUESTIONS,
  PASS_ON,
  GOODBYE,
  EXIT_SAY,
  WRAP_OPEN_TIMED,
  GREET,
  AI_NOTE,
  LOOK_OFFER,
  LOOK_KEPT,
  PICK_ASK,
  PICK_AGAIN,
  PICK_ASK_CAM,
  PICK_BACK,
  CAM_READY,
  CAM_AGAIN,
  CAM_COUNT,
  CAM_REVIEW,
  CAM_DRAWING,
  ...PICKED_LINES,
  TRACK_FULL,
  TRACK_FOCUS,
  ...ICEBREAKERS.map((q) => q.ask),
  THANKS,
  TO_CODING,
  'Everything for this task is in one file, the README. If you are ever in doubt, open it.',
  'It opens in your workspace now, as the first file.',
  CHAT_INTRO,
  WALK_FILES,
  WALK_SRC,
  WALK_HELP,
  WALK_RUN,
  WALK_BEGUN,
  WRAP_OPEN,
  'Did you use any tool or assistant to get there? What did it produce that you kept, changed or rejected?',
  'How did you verify that the result works?',
  'And what would you improve next, and why?',
  `That is the end of the task. Your code, the runs and your answers are saved for the ${COMPANY} team. They will be in touch within three working days. [warmly] Thanks, ${CANDIDATE.first}, and good luck!`,
]
// The code a run is about: everything the tests can see.
const codeOf = (files: File[]) => files.filter((f) => f.language === 'javascript').map((f) => `${f.name}\n${f.value}`).join('\n')
const clock = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

// The task in Replit's shape: Ivy in the agent pane on the left, the workspace in the middle, files on the
// right. Ivy drives the script; the candidate works and answers. With `demo` on, the candidate's part is
// played too, so the whole session records as a video.
// The presenter's bar stays open when Previous opens the session again.
// Opened from the version dropdown, the strip is open again in the version it opened.
let barOpen = PRESENTER_OPEN
// Whether the played candidate leaves the path on the way (a wrong command, a step too early), so the off-path
// handling can be seen and shown. The presenter's bar has the switch; it too stays as set when Previous reopens.
let offPathOn = true
// The session can open at any step of the flow (see FLOW): the state a candidate would have reached by then
// is put in place. The flow control's Previous uses it, and so do `?at=task` and `?at=wrap`.
const filesAt = (step: number): File[] => {
  // Tasks fixed before this step: task 1 by step 9, task 2 by step 10, all three from step 11 on.
  const fixed = Math.max(0, Math.min(step - 8, TASKS.length))
  let code = STARTER.find((f) => f.name === DEMO_FILE)!.value
  for (const edits of DEMO_EDITS.slice(0, fixed)) for (const e of edits) code = code.replace(e.find, () => e.replace)
  return fixed ? STARTER.map((f) => (f.name === DEMO_FILE ? { ...f, value: code } : f)) : STARTER
}

// `walk` fixes which way the walkthrough goes (for the stories); left out, it is the one last picked with S.
export function Session({ demo, from, t0, onBack, walk: fixedWalk }: { demo: boolean; from?: number; t0?: number; onBack?: (step: number, clock: number) => void; walk?: Walk }) {
  // `?at=task` opens straight into the unlocked workspace, `?at=wrap` at the questions, `?at=9` at step 9 of the
  // flow: for checking parts without playing what comes before.
  const jump = LIVE ? null : new URLSearchParams(window.location.search).get('at')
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
  // The whole of the line Ivy is on, while she is on it: it is on screen from her first word.
  const [saying, setSaying] = useState('')
  const saying_ = useRef('')
  saying_.current = saying
  const [lines, setLines] = useState<Line[]>([])
  const [spot, setSpot] = useState<Spot>(null)
  // At the end, feedback is asked for once, before the closing page: given or skipped.
  const [fed, setFed] = useState(false)
  // Coding 4 (v308): the ending is a conversation with Ivy, not a card; over once she has said goodbye.
  const [endOver, setEndOver] = useState(false)
  // Lines before the spoken ending began (the wrap, a walkthrough) do not show under her on the end screen.
  const [endOn, setEndOn] = useState(false)
  const [wrapOn, setWrapOn] = useState(false)
  // v334: the debrief and goodbye on the wrap call (Coding 4), and that the goodbye has been said there.
  const [debriefOn, setDebriefOn] = useState(false)
  const offboarded = useRef(false)
  const [submitted, setSubmitted] = useState(start >= 12)
  const submittedRef = useRef(false)
  submittedRef.current = submitted
  const [confirm, setConfirm] = useState(false)
  // For the project map: the candidate has had the running app in front of them, and the tasks a test run was made on.
  const [previewSeen, setPreviewSeen] = useState(start >= 8)
  const [ranFor, setRanFor] = useState<Set<number>>(new Set())
  // The steps are one line of progress; the list opens on a click.
  // The chat is not there from the start of the walkthrough: Ivy's words are a subtitle until she brings it in.
  const [chatIn, setChatIn] = useState(start >= 5)
  // Whether the candidate keeps their own picture in the corner, out of the top bar (their choice, by a press).
  const pinned = useSelfPinned()
  const [pickedWalk, setPickedWalk] = useState<Walk>(firstWalk)
  const walk = fixedWalk ?? (LIVE ? 'chat' : pickedWalk)
  const walkRef = useRef(walk)
  walkRef.current = walk
  const [switching, setSwitching] = useState(false)
  const pickWalk = (w: Walk) => {
    setPickedWalk(w)
    try {
      window.localStorage.setItem(WALK_KEY, w)
    } catch {
      // A private window may refuse storage; the choice then lasts for this visit.
    }
  }
  // `?left=640` (the prototype only) opens the session with that many seconds of the assessment's time left, for
  // looking at what Ivy says near the end of it and at what happens when it is out.
  const leftAsked = LIVE ? 0 : Number(new URLSearchParams(window.location.search).get('left')) || 0
  const gone = leftAsked > 0 ? Math.max(0, INVITE.minutes * 60 - leftAsked) * 1000 : 0
  const startedAt = useRef(t0 ?? Date.now() - gone)
  // Below 1100px the files pane goes; the tree is reachable through the tabs.
  const [narrow, setNarrow] = useState(window.innerWidth < 1100)
  // Room for a fourth column beside the files, the work and the chat (v338, the avatar pane).
  const [roomy, setRoomy] = useState(window.innerWidth >= 1600)
  useEffect(() => {
    const on = () => (setNarrow(window.innerWidth < 1100), setRoomy(window.innerWidth >= 1600))
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  // `shown`: what goes into the thread, when it is not the whole answer (its first part is there already).
  const listenResolve = useRef<((text?: string, shown?: string) => void) | null>(null)
  const sayRef = useRef<(text: string) => Promise<void>>(async () => {})
  // Nothing plays until the candidate joins; demo too, one click.
  const [joined, setJoined] = useState(from !== undefined && from >= 1)
  // The microphone is on for the whole session; nothing turns it off (see `hearing`).
  const micOn = true
  // The candidate answers by voice; there is no message box. While Ivy listens and the mic is on, speech to text
  // runs: the words show in the thread as they come, and two seconds of quiet after them sends the answer.
  // Where the browser has no speech to text, the microphone's level tells when they have spoken and stopped.
  const [voice, setVoice] = useState('')
  const voiceTimer = useRef(0)
  const canDictate = dictationSupported()
  // The session is on hold while the camera stays off after Ivy has asked for it: she does not take an answer.
  const [camHold, setCamHold] = useState(false)
  // From a question asked to the end of her answer to it: nothing more can be asked meanwhile (Aswin: "once
  // asked something, don't let the user ask anything until ivy finishes responding"). The chat's input is off
  // for that time, the field and the microphone both, and says that she is answering.
  const [replying, setReplying] = useState(false)
  // The microphone is always on, and the candidate cannot turn it off (Aswin: "lets keep the mic on and not let
  // the user turn if off"): there is no microphone button in the chat's input any more, and nothing closes it.
  // Ivy hears the candidate whenever she can take what they say: any time she is not saying a line herself (so
  // she does not hear her own voice, and is not cut short) and is not in the middle of answering a question
  // (nothing more can be asked then). What is said goes to her as a message, as typing does: an answer when she
  // waits for one, a question any other time. Two seconds of quiet after the words send it. Where the browser
  // gives no words (no speech to text) she can only tell that an answer was given, so there it is on only while
  // she waits for one.
  // `talkRef`: the candidate is in the middle of saying something; her next scripted line waits for them.
  const talkRef = useRef(false)
  const canListen = joined && phase !== 'done' && !saying && !replying
  // How one of her looks sounds, being played (v342): she is speaking, and the microphone waits.
  const sampling = useSample()
  const hearing = !sampling && (ivy === 'listening' || (canDictate && canListen)) && !demo && micOn && !camHold
  // How loud the candidate is, while she hears them: shown in the input, so they can see it is working.
  const voiceLevel = useMicLevel(hearing, '', () => {})
  // Ivy on video (v255): the Tavus call ends with the session (left, or done), a moment after her last line, so it
  // stops costing minutes; closing the page ends it too (tavus.ts).
  useEffect(() => {
    if (phase !== 'done' || (VERBAL_END && !endOver)) return
    const t = window.setTimeout(endTavus, 6000)
    return () => window.clearTimeout(t)
  }, [phase, endOver])
  // The played candidate does not cut Ivy short; a real one can (v248).
  useEffect(() => {
    setBargeIn(!demo)
    return () => setBargeIn(true)
  }, [demo])
  // The candidate is speaking: their orb, beside "Ivy is listening", moves for as long as they do.
  const youSpeak = useVoiced(voiceLevel, hearing)
  // How many times the candidate's words have been taken, and an answer begun but not finished (v248).
  const heardCount = useRef(0)
  const partial = useRef('')
  // The next line of the candidate's comes from their voice (v273).
  const spokenNext = useRef(false)
  // At the end (v308) Ivy asks for questions: a question then is the answer, not something for her to look up.
  const takeQuestion = useRef(false)
  const sendVoice = (text: string) => {
    spokenNext.current = true
    window.clearTimeout(voiceTimer.current)
    setVoice('')
    talkRef.current = false
    heardCount.current++
    // An answer that stops mid-sentence: she asks them to go on, once, and takes the two parts as one answer.
    if (listenResolve.current && text !== 'Answered by voice.' && (takeQuestion.current || !isQuestion(text))) {
      if (trailsOff(text) && !partial.current) {
        partial.current = text
        add('you', text)
        track('Answer Trailed Off', { phase: where.current.phase })
        void sayRef.current('Go on.').then(() => alive.current && listenResolve.current && setIvy('listening'))
        return
      }
      if (partial.current) {
        const whole = `${partial.current} ${text}`
        partial.current = ''
        track('Answered By Voice', { phase: where.current.phase, words: whole.split(/\s+/).length })
        return listenResolve.current(whole, text)
      }
    }
    // Said with Ivy not waiting for anything: it is a question to her.
    if (!listenResolve.current) {
      if (text && text !== 'Answered by voice.') askRef.current(text, 'voice')
      else ((spokenNext.current = false), nudgeRef.current())
      return
    }
    // Said while Ivy waits for an answer. If it asks something instead, she answers it (and points, if it asks
    // where something is) and goes back to waiting, as she does for a typed question.
    if (isQuestion(text) && text !== 'Answered by voice.' && !takeQuestion.current) return askRef.current(text, 'voice')
    track('Answered By Voice', { phase: where.current.phase, words: text.split(/\s+/).length })
    listenResolve.current(text)
  }
  const askRef = useRef<(text: string, how: 'typed' | 'voice') => void>(() => {})
  const nudgeRef = useRef<() => void>(() => {})
  useDictation(hearing && canDictate, (final, interim) => {
    const text = [final, interim].filter(Boolean).join(' ')
    setVoice(text)
    talkRef.current = !!text
    window.clearTimeout(voiceTimer.current)
    if (text) voiceTimer.current = window.setTimeout(() => sendVoice(text), 2000)
  })
  useVoiceEnd(hearing && !canDictate, () => sendVoice('Answered by voice.'))
  useEffect(() => {
    if (!hearing) (window.clearTimeout(voiceTimer.current), setVoice(''), (talkRef.current = false))
  }, [hearing])
  const [offline, setOffline] = useState(false)
  // What the candidate would answer to the question Ivy is waiting on; the flow control sends it.
  const demoAnswerRef = useRef('')
  // The workspace unlocks once Ivy has shown it.
  const [started, setStarted] = useState(start >= 5)
  // The workspace walkthrough shows the whole workspace; the part Ivy is talking about and the parts
  // she has finished are at full strength, the parts still to come are dimmed. The set holds the parts reached so
  // far; null = no walkthrough, everything at full strength.
  const [reveal, setReveal] = useState<Set<string> | null>(start >= 5 ? null : new Set(['editor', 'call', 'self', 'thread']))
  // The walkthrough of the brief: the README part in focus (and whether Ivy is waiting for "Got it"), the groups
  // that have landed on the project map so far (null once the walkthrough is over: all of them), the one that
  // landed last, and the card that carries a group from the README across to the map.
  const [brief, setBrief] = useState<{ sections: string[]; ask: boolean } | null>(null)
  const [mapShown, setMapShown] = useState<string[] | null>(start >= 5 ? null : [])
  const [mapFresh, setMapFresh] = useState<string | null>(null)
  const [fly, setFly] = useState<{ title: string; n: number; from: { x: number; y: number; w: number }; to: { x: number; y: number; w: number }; go: boolean } | null>(null)
  const briefGo = useRef<(() => void) | null>(null)
  // Ivy's own pointer: where it is (the element it sits on, followed as the page moves), and the ring that goes
  // out from it when she presses something. It goes with the part she is talking about, and it is what does the
  // work when she shows the way back onto the path.
  const [ivyAt, setIvyAt] = useState<IvyAt | null>(null)
  // What Ivy is pointing at in answer to "where is it?": a selector, ringed like a part of the walkthrough.
  const [pointSel, setPointSel] = useState<string | null>(null)
  const [ivyClick, setIvyClick] = useState(0)
  const ivyBusy = useRef(false)
  // With nothing to point at, the pointer stays a moment where it was and then goes.
  useEffect(() => {
    if (spot || brief || pointSel || !ivyAt || ivyBusy.current) return
    const t = window.setTimeout(() => !ivyBusy.current && setIvyAt(null), 1200)
    return () => window.clearTimeout(t)
  }, [spot, brief, pointSel, ivyAt])
  // The set-up, for the presenter's bar: how to move through it, and what the moves on either side are called.
  const setupCtl = useRef<SetupControl | null>(null)
  const [setupStep, setSetupStep] = useState<{ next: string; prev: string | null }>({ next: 'Sound check', prev: null })
  // Whether the files pane is on screen: Progress sits in its bottom half, and comes to the chat pane when it is not.
  const [filesOpen, setFilesOpen] = useState(window.innerWidth >= 1100)
  // Progress folded down to its grey line, by a click on that line. It opens by itself when there is something
  // in it the candidate has to see: an off-path notice pointing at a step, or a group landing from the brief.
  const [mapFolded, setMapFolded] = useState(false)
  // fr keeps the part's frame at full strength and dims what is inside it.
  const fr = (part: string) => (reveal ? `part ${reveal.has(part) ? '' : 'part-off'}` : '')
  // The candidate's own camera for the session. It is asked for in Ivy's set-up, with the candidate's say; the
  // session takes it from the moment they are in, with the camera they chose there.
  const [selfStream, setSelfStream] = useState<MediaStream | null>(null)
  const selfStreamRef = useRef<MediaStream | null>(null)
  selfStreamRef.current = selfStream
  const [camId, setCamId] = useState('')
  const [camOn, setCamOn] = useState(true)
  useEffect(() => {
    if (!joined) return
    let st: MediaStream | undefined
    let dead = false
    navigator.mediaDevices
      ?.getUserMedia({ video: { width: { ideal: 1280 }, ...(camId ? { deviceId: { exact: camId } } : {}) }, audio: false })
      .then((m) => (dead ? m.getTracks().forEach((t) => t.stop()) : ((st = m), setSelfStream(m))))
      .catch(() => {})
    return () => ((dead = true), st?.getTracks().forEach((t) => t.stop()))
  }, [camId, joined])
  useEffect(() => {
    selfStream?.getVideoTracks().forEach((t) => (t.enabled = camOn))
  }, [selfStream, camOn])
  const selfView = camOn ? selfStream : null
  // The v bar: mute Ivy, skip the intro, skip the walkthrough. `skip` makes every remaining line of that part return at once.
  const [bar, setBarState] = useState(barOpen)
  const setBar = (f: (v: boolean) => boolean) => setBarState((v) => (barOpen = f(v)))
  const barRef = useRef(false)
  barRef.current = bar
  const [detours, setDetoursState] = useState(offPathOn)
  const setDetours = (v: boolean) => (setDetoursState(v), (offPathOn = v))
  const [muted, setMutedState] = useState(isMuted())
  // Coding 3 (v277): the Secure Browser's shell. A column on the left holds what the top bar held (the time,
  // Submit, the camera, settings) with Ivy, Files and Progress; the work is a card; the chat is a column on the
  // right. Nothing in it collapses. `filesHost` is where the workspace draws its files pane.
  const side = SHELL
  const [filesHost, setFilesHost] = useState<HTMLElement | null>(null)
  // v279 (Aswin: "make the left side pane collapsible"): the column folds to a strip of icons and opens again.
  const [sideOpen, setSideOpen] = useState(true)
  const changeEl = useRef<HTMLElement>(null)
  // v279 (Aswin: "add theme toggle right of settings button"): light or dark, for the whole page.
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const setTheme = (d: boolean) => (document.documentElement.classList.toggle('dark', d), setDark(d), track('Theme Changed', { dark: d }))
  const [paused, setPausedState] = useState(isPaused())
  const pause = (v: boolean) => (setPaused(v), setPausedState(v))
  const skip = useRef<null | 'greet' | 'intro' | 'tour'>(null)
  // Where the opening is: Ivy's greeting, the candidate's turn, or the brief. `heard` is the
  // candidate's answer, held for a moment once it is in (it is in the thread by then).
  // The intro's card on the call (v254): the picture made of the candidate. (The questions' and the track's cards
  // went in v260, the company's in v266; all are said, not shown.)
  // v322 (UX-1356 item 5): their avatar made from their camera, when they chose one of those.
  const [picture, setPicture] = useState<string | null>(null)
  // 4 (v298): the icebreaker answers, kept for Ivy to bring back once the work starts.
  const icebreak = useRef<string[]>([])
  // The avatars on offer while the pane is open (null when it is not), and the one chosen (v267).
  const [choices, setChoices] = useState<AvatarOption[] | null>(null)
  const [chosen, setChosen] = useState<AvatarId | null>(null)
  // v322: the avatars made from the camera (six styles, by OpenAI's image model through /api/avatar).
  const cam = useCameraAvatars(selfView)
  const camRef = useRef(cam)
  camRef.current = cam
  // v337: the drawing tried on, and whether it has been taken on the call (the pane closed, or said; v341).
  const tried = useRef<string | null>(null)
  const camConfirmed = useRef(false)
  // The number on the picture in the count: three, two, one, nearly a second each, so there is time to look up. On the
  // call she says them as it goes; the photo is taken when both are done.
  const [countAt, setCountAt] = useState(3)
  const countTimer = useRef(0)
  const countDown = () =>
    new Promise<void>((done) => {
      const tick = (n: number) => {
        setCountAt(n)
        countTimer.current = window.setTimeout(() => (n > 1 ? tick(n - 1) : done()), 900)
      }
      tick(3)
    })
  const tryDrawing = (pic: string) => ((tried.current = pic), setPicture(pic), setChosen('photo'))
  // On the call: the press is done at once; if she is still talking about the step before, she stops and goes with it.
  const camPress = (label: string, act: () => void) => {
    act()
    track('Avatar Camera', { step: label })
    if (listenResolve.current) listenResolve.current(CAM_STEP, label)
    else (stopSpeaking(), add('you', label))
  }
  const callActs: CameraActs = {
    back: () => camPress('Back to the characters', cam.close),
    shoot: () => camPress('Take photo', cam.count),
    retake: () => camPress('Retake', cam.retake),
    use: () => camPress(cam.state === 'failed' ? 'Try again' : 'Use this photo', cam.use),
    pick: tryDrawing,
  }
  // Confirm under the drawings on the call (v345): the one tried is theirs.
  const confirmDrawing = () => tried.current && camPress('This one', () => (camConfirmed.current = true))
  // None of the drawings came while she waits for a choice: she says so.
  useEffect(() => {
    if (cam.state === 'failed' && cam.step === 'styles') listenResolve.current?.(CAM_STEP, '')
  }, [cam.state, cam.step])
  // Double-click to change (v322, UX-1356 item 4): which picker a double click asked for, if any.
  const change = useSyncExternalStore(onChangeAsked, changeAsked)
  // v330: how Ivy looks now, and whether her looks are on offer in the pane.
  const look = useSyncExternalStore(onIvyLook, ivyLook)
  const agent = useAgentName()
  const [ivyOffer, setIvyOffer] = useState(false)
  // A look pressed while she is still offering: kept until she listens.
  const ivyPressed = useRef<IvyId | null>(null)
  // v333: an avatar card pressed while she is still asking, kept until she listens (it was lost before).
  const avatarPressed = useRef<string | null>(null)
  // The character ringed on the call but not confirmed yet (v345); "this one" takes it, as Confirm does.
  const avatarTried = useRef<AvatarOption | null>(null)
  const tryAvatar = (a: AvatarOption) => {
    avatarTried.current = a
    heardCount.current++
    setChosen(a.id)
  }
  const confirmAvatar = () => {
    const a = avatarTried.current
    if (!a) return
    if (listenResolve.current) listenResolve.current(a.name)
    else {
      // Still asking: she stops there and takes it.
      avatarPressed.current = a.name
      stopSpeaking()
      add('you', a.name)
    }
  }
  const [helloAt, setHelloAt] = useState<'greet' | 'ask' | 'brief'>(start === 2 ? 'ask' : start === 3 ? 'brief' : 'greet')
  const [heard, setHeard] = useState('')
  const lastActivity = useRef(Date.now())
  const filesRef = useRef(files)
  filesRef.current = files
  const alive = useRef(true)
  const threadEnd = useRef<HTMLDivElement>(null)
  // Coding 2's history (v246): the clock in the chat's header shows the live thread in place of the orb, and
  // pressed again the orb is back. Opened, it starts at the newest line.
  const [historyOpen, setHistoryOpen] = useState(false)
  useEffect(() => {
    if (historyOpen) threadEnd.current?.scrollIntoView({ block: 'end' })
  }, [historyOpen])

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
    elevenReady().then((ok) => {
      // Fetched as they will be said (contracted, cues), so the clip is the one used (v251).
      if (ok) void prefetchAll(LINES.map(asSaid))
    })
    return () => ((alive.current = false), stopSpeaking(), setPaused(false))
  }, [])
  useEffect(() => {
    const off = () => setOffline(true)
    const on = () => setOffline(false)
    window.addEventListener('offline', off)
    window.addEventListener('online', on)
    const key = (e: KeyboardEvent) => {
      // The application has none of the presenter's keys: no strip, no walkthrough switch, no made-up outage.
      if (LIVE) return
      if (e.key === 'o' && (e.metaKey || e.ctrlKey)) (e.preventDefault(), setOffline((v) => !v))
      const el = e.target as HTMLElement | null
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable || !!el.closest('.monaco-editor'))
      if (e.key === 'v' && !e.metaKey && !e.ctrlKey && !e.altKey && !typing) (setBar((v) => !v), remember({ presenter: true }), track('Presenter Strip Toggled'))
      if ((e.key === 's' || e.key === 'S') && !e.metaKey && !e.ctrlKey && !e.altKey && !typing) setSwitching((v) => !v)
      if (e.key === 'Escape') setSwitching(false)
      if (e.key === 'n' && !e.metaKey && !e.ctrlKey && !e.altKey && !typing && barRef.current) flowRef.current?.go()
      if (e.key === 'p' && !e.metaKey && !e.ctrlKey && !e.altKey && !typing && barRef.current) backRef.current()
    }
    window.addEventListener('keydown', key)
    return () => (window.removeEventListener('offline', off), window.removeEventListener('online', on), window.removeEventListener('keydown', key))
  }, [])
  // The thread is always at its latest line: when a line comes, as Ivy's line fills, and when the chat pane
  // itself comes on screen (brought in by Ivy, or opened again) with a conversation already behind it. It is
  // done before the pane is drawn, so the pane never shows the top of the thread first. Only the thread is
  // scrolled, never the page round it.
  useLayoutEffect(() => {
    const end = threadEnd.current
    const thread = end?.parentElement
    if (thread) thread.scrollTop = thread.scrollHeight
  }, [lines, caption, voice, chatIn, phase])

  // Ivy's turn in hand: it moves on each time she stops to wait (for an answer, or for a part of the brief to be
  // read), so what she says after the wait starts a new bubble even when nothing was said back in the thread.
  const turnNo = useRef(0)
  // The candidate has asked something and Ivy has not begun to answer: the thread shows her typing dots.
  // `answering`: the line she is on is that answer; her first word takes the dots away.
  const [owed, setOwed] = useState(false)
  const answering = useRef(false)
  useEffect(() => {
    if (owed && answering.current && caption) setOwed(false)
  }, [owed, caption])
  // A line of the candidate's that came from their voice is marked so (`spokenNext`, set as their words are taken).
  const add = (who: Line['who'], text: string, tone?: Line['tone']) => {
    const voice = who === 'you' && spokenNext.current
    if (who === 'you') spokenNext.current = false
    setLines((l) => [...l, { who, text, t: clock(), tone, turn: turnNo.current, ...(voice ? { voice } : {}) }])
  }

  // Ivy says a line: each word is typed as she says it, and the line stays in the thread when done.
  // A line can be cut short by another one starting (the candidate moves on in the walkthrough): the line that
  // was cut still goes into the thread, but only the line now being said may clear what is on screen.
  const sayTurn = useRef(0)
  // Her last whole line, for asking again when the candidate stays quiet (v248).
  const lastSaid = useRef('')
  // How many of her lines are being said at this moment (one, or none; two for an instant when a line is cut by
  // the next). The candidate cannot stop a line of hers (Aswin: "don't let the user stop any response"): there
  // is no Stop in the chat's input, the microphone does not open while she speaks, and a question asked while
  // she speaks waits for the end of her line. It is answered the moment the line ends.
  const lineOn = useRef(0)
  // The line she is saying now, and whether it is in the thread already. A question asked while she says it
  // puts the line in the thread whole there and then, so the question comes under it and not in the middle of
  // it; she says the rest of the line aloud, and the dots under the question show the answer is coming.
  const inFlight = useRef<{ text: string; kept: boolean } | null>(null)
  const sayNow = useCallback(async (said: string): Promise<void> => {
    if (!alive.current || skip.current) return
    // The name as the candidate said it, once heard (v249), and contracted as people speak (v250).
    const voiced = asSaid(said)
    const text = plain(voiced)
    const mine = ++sayTurn.current
    const line = { text, kept: false }
    inFlight.current = line
    lineOn.current++
    setIvy('speaking')
    setCaption('')
    setSaying(text)
    let upto = 0
    const how = await speak(voiced, (u) => ((upto = u), mine === sayTurn.current && !line.kept && setCaption(text.slice(0, u))))
    lineOn.current--
    if (inFlight.current === line) inFlight.current = null
    if (!alive.current) return
    // Cut short by the candidate (v248, Mani on 1 Dec: she pauses when they start talking): the part she said goes
    // into the thread, and she listens. If nothing comes of it within six seconds (a cough, a word to someone
    // else), she says the line again.
    if (how === 'cut' && mine === sayTurn.current && !skip.current) {
      // What she said of it; "…" where she stopped mid-sentence.
      const part = text.slice(0, upto).trim()
      if (!line.kept && part) add('ivy', /[.?!]$/.test(part) ? part : `${part}…`)
      setCaption('')
      setSaying('')
      setIvy('listening')
      track('Ivy Cut Short', { phase: where.current.phase, words: text.slice(0, upto).split(/\s+/).length })
      const before = heardCount.current
      const t0 = Date.now()
      while (alive.current && !skip.current && heardCount.current === before && (talkRef.current || Date.now() - t0 < 6000)) await wait(150)
      // What they said is taken as anything else said is; she goes on once they have finished.
      while (alive.current && talkRef.current) await wait(150)
      if (alive.current && !skip.current && heardCount.current === before) return sayNowRef.current(said)
      setIvy(listenResolve.current ? 'listening' : 'quiet')
      window.setTimeout(() => alive.current && nudgeRef.current(), 0)
      return
    }
    lastSaid.current = text
    if (!skip.current && !line.kept) add('ivy', text)
    if (mine !== sayTurn.current) return
    setCaption('')
    setSaying('')
    // Her line is said: what was asked or signalled while she spoke is taken now.
    window.setTimeout(() => alive.current && nudgeRef.current(), 0)
  }, [])
  const sayNowRef = useRef(sayNow)
  sayNowRef.current = sayNow
  // Between two of her lines Ivy deals with what the candidate has signalled (a camera left off):
  // every scripted line waits for that first. `runAsides` holds the one aside in flight, so nothing talks over it.
  const runAsides = useRef<() => Promise<void>>(async () => {})
  const say = useCallback(
    async (text: string) => {
      if (!alive.current || skip.current) return
      // Ivy does not go on while the camera is off: she holds here, asks for it once it has been off five
      // seconds, and takes up the script when it is back on.
      for (;;) {
        // She does not speak over the candidate: while they talk to her, her next line waits.
        while (talkRef.current && alive.current && !skip.current) await wait(200)
        await runAsides.current()
        if (camOnRef.current || !alive.current || skip.current) break
        await wait(250)
      }
      await sayNow(text)
    },
    [sayNow],
  )
  sayRef.current = say

  // Ivy waits for the candidate. Live: the candidate speaks; the words show in the thread and a pause sends them.
  // Demo: the candidate's answer arrives on its own.
  const listen = useCallback(
    async (demoAnswer: string, demoAfter = 3000): Promise<string | undefined> => {
      if (!alive.current) return
      turnNo.current++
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
      partial.current = ''
      // Silence (v248, Mani: "all the edge cases ... he didn't talk"): with nothing heard for 12 seconds she says she
      // is listening; 15 seconds more, she asks again. Twice at most; anything heard starts the count again.
      const asked = lastSaid.current
      let nudged = 0
      let since = Date.now()
      let seen = heardCount.current
      const quiet = window.setInterval(() => {
        if (!alive.current || !listenResolve.current) return window.clearInterval(quiet)
        if (talkRef.current || saying_.current || heardCount.current !== seen) return void ((since = Date.now()), (seen = heardCount.current))
        if (nudged >= 2 || Date.now() - since < (nudged ? 15000 : 12000)) return
        nudged++
        since = Date.now() + 8000
        track('Silence Nudge', { phase: where.current.phase, n: nudged })
        void sayNowRef.current(nudged === 1 || !asked ? 'Take your time. I am listening.' : `Let me ask again. ${asked}`).then(() => alive.current && listenResolve.current && setIvy('listening'))
      }, 500)
      const said = await new Promise<string | undefined>((resolve) => {
        listenResolve.current = (text, shown = text) => {
          if (shown) add('you', shown)
          listenResolve.current = null
          resolve(text)
        }
      })
      window.clearInterval(quiet)
      setIvy('quiet')
      return said
    },
    [demo],
  )

  // As with a line: a stop that was cut short by the next one must not take the next one's ring away.
  const showTurn = useRef(0)
  const show = useCallback(async (s: Spot, text: string) => {
    const mine = ++showTurn.current
    setSpot(s)
    if (s && !skip.current) setIvyAt({ sel: `[data-spot="${s}"]`, ms: 650 })
    await say(text)
    if (mine === showTurn.current) setSpot(null)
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
  const typeRaw = async (cmd: string) => {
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
  }
  // One played move: nothing else starts while it runs, and the pointer goes when it is over.
  const played = async (move: () => Promise<void>) => {
    if (actingRef.current) return
    setActing(true)
    try {
      await move()
    } finally {
      hurry.current = false
      setActing(false)
      setPtr(null)
    }
  }
  const typeCmd = (cmd: string) => played(() => typeRaw(cmd))
  // The candidate reads the task in the README: the file opens, scrolls to the task, the pointer follows the text.
  const readTask = async (i: number) => {
    await openTab('README.md')
    const h = Array.from(document.querySelectorAll<HTMLElement>('[data-spot="editor"] h3')).find((el) => el.textContent?.startsWith(`Task ${i + 1}`))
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
  // The demo candidate works a task straight to the reference fix.
  const typeTask = useCallback((i: number) => typeEdits(DEMO_EDITS[i]), [typeEdits])

  // A run: the tests really execute at once, the Tests tab shows the steps running together for a moment, and when the run
  // is done the result counts: the steps update, Ivy checks in and the thread notes the outcome.
  const passedSeen = useRef<Set<number>>(new Set())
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
        track('Tests Run', { task: at + 1, passed, total: c.length, compiled: !r.error, tasks_done: TASKS.filter((_t, i) => taskPass(r, i)).length })
        // The first run in which a task passes.
        TASKS.forEach((_t, i) => i <= at && taskPass(r, i) && !passedSeen.current.has(i) && (passedSeen.current.add(i), track('Task Passed', { task: i + 1, seconds_in_workspace: secondsSince(workT0.current) })))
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
  const offPathRef = useRef<(kind: 'needs-run' | 'needs-dev' | 'edit-early') => void>(() => {})
  const sayOpenRef = useRef<() => void>(() => {})
  const askSubmit = useCallback(async () => {
    // Submit is the one way out (v274): with no run yet it runs the tests first, and the dialog then lists the
    // tasks still open, so the candidate can keep working or submit anyway.
    if (pendingRun.current || !lastRef.current || lastRef.current.code !== codeOf(filesRef.current)) await doRun()
    if (!alive.current) return
    setConfirm(true)
    const r = lastRef.current?.result
    track('Submit Opened', { open_tasks: r ? TASKS.filter((_t, i) => !taskPass(r, i)).length : TASKS.length })
    if (r && TASKS.some((_t, i) => !taskPass(r, i))) sayOpenRef.current()
  }, [doRun])
  // The task in hand passes: the next one opens, with the file to work in.
  const proceed = () => {
    if (taskAt >= TASKS.length - 1 || !taskPass(run, taskAt)) return
    setTaskAt(taskAt + 1)
    track('Moved To Next Task', { task: taskAt + 2 })
    add('event', `Moved on to task ${taskAt + 2} · ${TASKS[taskAt + 1].title}`, 'ok')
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
  // The project map's items, from what the sandbox has seen. A task's items count from the moment the candidate
  // is on that task: its tests are locked before, and a run made on an earlier task does not show what fails here.
  useEffect(() => {
    if (devRunning && active.startsWith(PREVIEW)) setPreviewSeen(true)
  }, [devRunning, active])
  useEffect(() => {
    if (last) setRanFor((s) => (s.has(last.taskAt) ? s : new Set(s).add(last.taskAt)))
  }, [last])
  const mapDone: Record<string, boolean> = { install: installed, dev: devRunning, preview: previewSeen, test: !!run, final: TASKS.every((_t, i) => taskPasses(i)) && !!last && !stale, submit: submitted }
  TASKS.forEach((t, i) => {
    mapDone[`${t.id}.see`] = taskAt > i || ranFor.has(i)
    for (const n of t.tests) mapDone[`${t.id}.${n}`] = taskAt >= i && !!run?.tests.find((x) => x.group === t.group && x.name === n)?.pass
    mapDone[`${t.id}.next`] = taskAt > i
  })
  // What will not be done. The Preview, passed over once the tests have run. And once the work is handed in,
  // everything still open: skipped where the candidate was, not needed for a task they never opened and for
  // "move on" where there was no moving on.
  const mapMarks: Record<string, MapMark> = {}
  if (run && !previewSeen) mapMarks.preview = 'skipped'
  if (submitted)
    PROJECT_MAP.forEach((g) => {
      const ti = TASKS.findIndex((t) => t.id === g.id)
      g.items.forEach((it) => {
        if (!mapDone[it.id]) mapMarks[it.id] = ti > taskAt || it.id.endsWith('.next') ? 'na' : 'skipped'
      })
    })
  // Ivy checks in once per finished step, with the next one.
  const NEXT: Partial<Record<StepId, string>> = {
    install: 'Dependencies are in. Now start the app: npm run dev, then look at the Preview tab.',
    dev: 'The app is up. Try searching for dune in lower case: nothing shows, and that is task one. Run the tests next and see what fails.',
    test: 'Some tests fail on purpose; they describe the tasks. Start with task one, the search, in src, App dot jsx.',
    t1: '[excited] Nice work, task one is done! Search works now. Next is task two: the star does nothing and the favorites count never changes.',
    t2: '[excited] Task two done, great job! Favorites work. Task three is a feature: add a Sort dropdown above the list.',
    t3: '[excited] All three tasks pass. That is brilliant! If you have time, task four is in the README, and add a test of your own. Submit, at the top right, when you are ready.',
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
      if (mine !== checkin.current) return
      await say(line)
      setIvy('quiet')
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [installed, devRunning, run, committed, phase, started])

  // --- v298: the seven ideas for a warm session (each can be shown from the presenter's Delight menu) ---
  // Ivy says a line after anything she is saying or about to say (her check-in queue), then goes quiet.
  const cheer = (line: string) => {
    queue.current = queue.current.then(async () => {
      if (!alive.current) return
      await say(line)
      setIvy('quiet')
    })
  }
  // v322 (UX-1356 items 4 and 6), v330: Ivy in another look. When the voice changes too, the call with the old face
  // ends and one with the new face starts (a few seconds); her own face to voice only keeps the call. True once done.
  // v336: the look is shown the moment it is tried (setIvyLook); closing the pane (v341) moves her call to its face, once she
  // has finished the line she is on, so nothing she says is cut. True once the call has the new face.
  const applyIvy = async (id: IvyId): Promise<boolean> => {
    const v = ivyOf(id)
    setIvyLook(id)
    track('Ivy Changed', { ivy: id })
    if (v.face === tavusFace()) return true
    while (lineOn.current > 0) await wait(200)
    return switchTavusFace(v.face)
  }
  // A double click on her: the same looks in a pane on the right (a dialog until v338; Aswin: "open the avatars in the
  // side panel. no need for modal"), and the candidate's own the same way. What is pressed is on at once, and closing
  // the pane is all it takes (v341); for Ivy that is when her call moves to the new face and she says so.
  const photoBefore = useRef<string | null>(null)
  const closeYou = () => {
    window.clearTimeout(countTimer.current)
    camRef.current.close()
    if (picture !== photoBefore.current) track('Avatar Changed', { avatar: 'photo' })
  }
  const paneActs: CameraActs = {
    back: () => (window.clearTimeout(countTimer.current), cam.close()),
    shoot: () => {
      cam.count()
      void countDown().then(() => camRef.current.shoot())
    },
    retake: cam.retake,
    use: cam.use,
    pick: tryDrawing,
  }
  const ivyBefore = useRef<IvyId>('ivy')
  // A press on a look: it is on her at once, and says the same line in its own voice (v342). On the call it answers her
  // offer, so she stops there; in the workspace her line goes on in silence under it. A press starts the wait for an
  // answer again, as a word heard does.
  const tryIvy = (id: IvyId) => {
    setIvyLook(id)
    track('Ivy Tried', { ivy: id })
    heardCount.current++
    if (ivyOffer && saying) stopSpeaking()
    playSample(id)
  }
  const settleIvy = async () => {
    stopSample()
    const id = ivyLook().id
    if (id === ivyBefore.current) return
    // Changed again before she finished her line: only the last one moves her call.
    while (lineOn.current > 0) await wait(200)
    if (ivyLook().id !== id) return
    if ((await applyIvy(id)) && joined) cheer(`${introOf(ivyOf(id))} Let us carry on.`)
  }
  // Her offer on the call, closed: the look that is on is the answer. If she is still offering, she stops there.
  const closeOffer = () => {
    stopSample()
    setIvyOffer(false)
    const id = ivyLook().id
    if (listenResolve.current) listenResolve.current(IVY_PICK + id, pickSaid(id))
    else {
      ivyPressed.current = id
      stopSpeaking()
      add('you', pickSaid(id))
    }
  }
  const closeChange = () => (change === 'you' ? closeYou() : void settleIvy(), askChange(null))
  // A double click on the other one while the pane is open turns it over, and what was picked stands, as when it
  // closes. While Ivy herself is offering the same choice on the call, that pane is already there.
  const filesShown = sideOpen && (roomy || !change)
  const changeWas = useRef<Change>(null)
  useEffect(() => {
    const was = changeWas.current
    changeWas.current = change
    if (was === change) return
    if ((change === 'ivy' && (ivyOffer || !PICK_IVY)) || (change === 'you' && choices)) return askChange(null)
    if (was && change) was === 'you' ? closeYou() : void settleIvy()
    if (change === 'you') photoBefore.current = picture
    if (change === 'ivy') ivyBefore.current = ivyLook().id
    if (change) changeEl.current?.focus({ preventScroll: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [change])
  // Escape closes it, as it did the dialog; not while a dialog is over it.
  useEffect(() => {
    if (!change) return
    const key = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('[role="dialog"]') && closeChange()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  // 2: milestones are celebrated in Ivy's voice (v299, Aswin: "don't need this. let ivy celebrate verbally"): her
  // check-in for a task and her first line after Submit open with it. There is no toast and no chime.
  // 1: Ivy reacts to the work itself: when a test goes green that was red, she names it. Not when a whole task
  // passes on that run (her check-in for the task says it), and once per run.
  const greenBefore = useRef<Set<string>>(new Set())
  useEffect(() => {
    if (!last || last.result.error) return
    const green = new Set(last.result.tests.filter((t) => t.pass).map((t) => t.name))
    const fresh = [...green].filter((n) => !greenBefore.current.has(n))
    const firstRun = greenBefore.current.size === 0
    greenBefore.current = green
    if (firstRun || !fresh.length || phase !== 'coding' || !started || demo) return
    const taskDone = TASKS.some((_t, i) => taskPass(last.result, i) && !spoken.current.has(`t${i + 1}` as StepId))
    if (taskDone) return
    cheer(fresh.length === 1 ? `Nice, "${fresh[0]}" just went green.` : `Nice, ${fresh.length} more tests went green, "${fresh[0]}" among them.`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last])
  // 4 and 5: once the assessment starts, Ivy brings back what the candidate said and tells them help is fine.
  const warmed = useRef(false)
  useEffect(() => {
    if (!started || warmed.current || demo || phase !== 'coding') return
    warmed.current = true
    cheer(callbackLine(icebreak.current))
    cheer(CALM)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, phase])
  // 5: a gentle nudge after three quiet minutes, at most once every six.
  const lastIdle = useRef(0)
  useEffect(() => {
    if (phase !== 'coding' || !started || submitted || demo) return
    const poke = () => (lastActivity.current = Date.now())
    window.addEventListener('keydown', poke)
    window.addEventListener('pointerdown', poke)
    const t = window.setInterval(() => {
      const now = Date.now()
      if (now - lastActivity.current < 180000 || now - lastIdle.current < 360000 || lineOn.current) return
      lastIdle.current = now
      track('Idle Nudge')
      cheer(IDLE)
    }, 15000)
    return () => (window.clearInterval(t), window.removeEventListener('keydown', poke), window.removeEventListener('pointerdown', poke))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, started, submitted, demo])
  // 3: the chosen avatar, drawn small wherever the candidate is (Progress, their messages, the end screen).
  // v322 (UX-1356 item 4): a double click on it, wherever it is, opens the picker to change it.
  const myAvatar = chosen ? (
    <span data-change="you" title="Double-click to change your avatar" onDoubleClick={() => askChange('you')} className="block h-full w-full cursor-pointer">
      <AvatarArt id={chosen} photo={picture} />
    </span>
  ) : undefined
  const myAvatarName = chosen === 'photo' ? 'You' : chosen ? AVATARS.find((a) => a.id === chosen)?.name : undefined
  // The presenter's Delight menu: each of the seven, on demand.
  const [delightOpen, setDelightOpen] = useState(false)
  const DELIGHT: [string, () => void][] = [
    ['1 · Reacts to your work', () => cheer(`Nice, "${last?.result.tests.find((t) => t.pass)?.name ?? 'search ignores case'}" just went green.`)],
    ['2 · Celebrates a task', () => cheer('[excited] Nice work, task one is done! Search works now.')],
    ['3 · Your avatar everywhere', () => setChosen((c) => c ?? (AVATARS.find((a) => a.id !== 'photo')?.id ?? null))],
    ['4 · Remembers your answers', () => cheer(callbackLine(icebreak.current.length ? icebreak.current : [ICEBREAKERS[0].demo]))],
    ['5 · A calm nudge', () => cheer(IDLE)],
    ['6 · A kind ending', () => (stopSpeaking(), setFed(true), setPhase('done'))],
    ['7 · Your choices', () => setSettings(true)],
  ]

  // The script. Each phase is one async run; it stops if the component goes away.
  useEffect(() => {
    if (phase !== 'hello' || !joined) return
    let on = true
    ;(async () => {
      await wait(800)
      if (!on) return
      // The call comes first. The brief is the README and nothing else; Ivy explains it once the workspace is up,
      // where it is open in the editor.
      // First the people part: what this assessment is, who Ivy is, and one general question. The code comes after.
      if (start <= 1) {
        setHelloAt('greet')
        // Said, not shown (v266: "no need for this visual as well"): no card for the company and the session's parts.
        await say(GREET)
        await say(AI_NOTE)
      }
      // Skipped ahead (the presenter's Next): straight to the questions.
      const skipped = () => (skip.current === 'greet' ? ((skip.current = null), true) : false)
      // v330 (Mani, 8 Dec: introduce yourself as Ivy, then say they can choose another; say why): once she has said
      // who she is, Ivy offers her other looks in the pane. A press, or what is said ("the woman", "just your voice",
      // "keep"); anything else keeps her as she is. Asked once.
      if (PICK_IVY && start <= 2 && !skip.current && on) {
        ivyPressed.current = null
        // Her looks were open from a double click: that pane gives way to this one, with what was picked still on.
        const before = changeAsked() === 'ivy' ? ivyBefore.current : ivyLook().id
        if (changeAsked() === 'ivy') askChange(null)
        setIvyOffer(true)
        await say(LOOK_OFFER)
        setHelloAt('ask')
        // The pane closed while she was still offering: taken now. A look can be said as well.
        const said = ivyPressed.current ? IVY_PICK + ivyPressed.current : await listen('Keep this one.', 3400)
        if (!on) return
        setHelloAt('greet')
        setIvyOffer(false)
        stopSample()
        const pick = said?.startsWith(IVY_PICK) ? ivyOf(said.slice(IVY_PICK.length) as IvyId) : ((said && ivyFrom(said)) || ivyLook())
        track('Ivy Look Offered', { picked: pick.id })
        if (pick.id !== before && (await applyIvy(pick.id))) await say(introOf(pick))
        else (setIvyLook(before), await say(LOOK_KEPT))
      }
      if (start <= 2 && !skipped() && on) {
        // The candidate chooses an avatar for themselves (v267, Mani on 1 Dec: "they can even select avatar"):
        // a push pane of cards (since v301 the nine characters only, no drawn picture of them); a card is pressed, or
        // its name or place said. Asked twice at most; then the first is taken.
        const shown = AVATARS
        setChoices(shown)
        setChosen(null)
        avatarPressed.current = null
        avatarTried.current = null
        await say(camUsable(camRef.current.state) ? PICK_ASK_CAM : PICK_ASK)
        let pick: AvatarOption | null = null
        tried.current = null
        // v337: the camera's steps, until a drawing is confirmed (true) or they go back to the characters (false).
        // She says a line as each step comes up, whether it was said or pressed, then takes the answer to it. What is
        // asked here is answered here (`takeQuestion`), so "can you take another" is not looked up as a question.
        const cameraTurn = async (): Promise<boolean> => {
          let told = ''
          let shot = false
          camConfirmed.current = false
          takeQuestion.current = true
          for (;;) {
            await wait(60)
            const c = camRef.current
            if (!on || skip.current || camConfirmed.current) break
            const at = c.step === 'styles' && c.state === 'failed' ? ('failed' as const) : c.step
            if (at === 'closed') break
            if (at === 'count') {
              told = at
              shot = true
              await Promise.all([say(CAM_COUNT), countDown()])
              if (camRef.current.step === 'count') await camRef.current.shoot()
              continue
            }
            if (told !== at) {
              told = at
              setHelloAt('greet')
              await say(at === 'ready' ? (shot ? CAM_AGAIN : CAM_READY) : at === 'review' ? CAM_REVIEW : at === 'styles' ? CAM_DRAWING : CAM_FAILED)
              continue
            }
            setHelloAt('ask')
            const said = await listen(at === 'ready' ? 'I am ready.' : at === 'review' ? 'Use this one.' : at === 'styles' ? 'Number two, please.' : 'Try again.', 3400)
            setHelloAt('greet')
            if (!said || said === CAM_STEP) continue
            const now = camRef.current
            if (isQuestion(said) && /\b(where|stored?|saved?|delete|private|safe|openai|shared?|sees?|happens)\b/i.test(said)) await say(CAM_PRIVACY)
            else if (CAM_BACK.test(said)) now.close()
            else if (at === 'ready') {
              if (/\b(not|wait|no)\b/i.test(said)) continue
              if (CAM_YES.test(said)) now.count()
              else await say(CAM_WHAT.ready)
            } else if (at === 'review') {
              if (CAM_RETAKE.test(said)) now.retake()
              else if (CAM_YES.test(said)) now.use()
              else await say(CAM_WHAT.review)
            } else if (at === 'failed') {
              if (CAM_RETAKE.test(said) || CAM_YES.test(said)) now.use()
              else await say(CAM_WHAT.failed)
            } else if (/\b(retake|(another|new) photo)\b/i.test(said)) now.retake()
            else if (tried.current && CAM_CONFIRM.test(said)) camConfirmed.current = true
            else {
              // Named while still being drawn: she waits for it (up to 45 s). Said aloud, it is taken at once.
              const id = drawnFrom(said)
              for (let w = 0; id && camRef.current.pics[id] === undefined && camRef.current.state === 'making' && w < 90 && on && !skip.current; w++) await wait(500)
              const pic = id ? camRef.current.pics[id] : null
              if (pic) (tryDrawing(pic), (camConfirmed.current = true))
              else await say(id ? CAM_MISSED : CAM_WHAT.styles)
            }
          }
          takeQuestion.current = false
          return camConfirmed.current && !!tried.current
        }
        for (let i = 0; i < 2 && !pick && on && !skip.current; i++) {
          setHelloAt('ask')
          const held: string | null = avatarPressed.current
          avatarPressed.current = null
          await wait(60)
          // The camera card pressed while she was asking: straight to its steps.
          const said: string | null | undefined = camRef.current.step !== 'closed' ? CAM_STEP : (held ?? (await listen('Number two, please.', 3400)))
          if (!on) return
          // v326: "camera" said, or its card pressed.
          if (said === CAM_STEP || (camUsable(camRef.current.state) && said && CAMERA_WORDS.test(said) && !avatarFrom(said, shown))) {
            if (said !== CAM_STEP) camRef.current.open()
            if (await cameraTurn()) pick = PHOTO_PICK
            else if (on && !skip.current) {
              tried.current = null
              setPicture(null)
              setChosen(null)
              avatarTried.current = null
              setHelloAt('greet')
              await say(PICK_BACK)
              i--
            }
            continue
          }
          // "This one" is the card that is ringed, not number one.
          const named = said ? avatarFrom(said.replace(/\b(this|that) one\b/gi, ''), shown) : null
          pick = named ?? (said && CAM_CONFIRM.test(said) ? avatarTried.current : null)
          setHelloAt('greet')
          if (!pick && i === 0) await say(PICK_AGAIN)
        }
        if (!pick && tried.current) pick = PHOTO_PICK
        pick ??= avatarTried.current ?? shown[0]
        setChosen(pick.id)
        track('Avatar Chosen', { avatar: pick.id })
        await wait(400)
        setChoices(null)
        camRef.current.close()
        await say(pickedLine(pick.id))
      }
      skipped()
      if (start <= 2 && on) {
        // Three icebreakers; the answers set the track (Mani: "use that input to dynamically change your
        // questions"). Asked in conversation only (v260: "remove this visual and keep it conversational"): no list
        // of the questions and no CV card, only her line, with Ivy at full size.
        const answers: string[] = []
        for (let i = 0; i < ICEBREAKERS.length && on; i++) {
          await say(ICEBREAKERS[i].ask)
          if (skipped()) (add('ivy', ICEBREAKERS[i].ask), setCaption(''))
          if (!on) return
          setHelloAt('ask')
          const answer = await listen(ICEBREAKERS[i].demo, 4200)
          if (!on) return
          if (answer) {
            answers.push(answer)
            setHeard(answer)
            await wait(demo || answer === ICEBREAKERS[i].demo ? 1800 : 900)
            setHeard('')
          }
          setHelloAt('greet')
        }
        icebreak.current = answers
        const tr = trackFrom(answers)
        // Said, not shown (v260: "remove this similarly"): no card for the track.
        track('Track Set', { track: tr, answers: answers.length })
        await say(tr === 'full' ? TRACK_FULL : TRACK_FOCUS)
        skipped()
      }
      setHelloAt('brief')
      await say(THANKS)
      await say(TO_CODING)
      // From the call straight into the workspace: the set-up screen goes, and the workspace is there with the
      // README open in the editor and everything else still blurred.
      if (on) setPhase('coding')
    })()
    return () => {
      on = false
    }
  }, [phase, joined, say, listen])

  // Ivy waits for the candidate to say they have read the part in focus: the button under it, or any spoken word.
  // The played candidate reads for a moment.
  const readIt = async () => {
    if (skip.current || !alive.current) return
    if (demo) return void (turnNo.current++, await wait(1400))
    setBrief((b) => b && { ...b, ask: true })
    turnNo.current++
    setIvy('listening')
    await new Promise<void>((resolve) => {
      const done = () => ((listenResolve.current = null), (briefGo.current = null), resolve())
      listenResolve.current = (text) => (text && add('you', text), done())
      briefGo.current = done
    })
    if (alive.current) (setIvy('quiet'), setBrief((b) => b && { ...b, ask: false }))
  }
  // A part of the brief goes onto the map: a card with the group's name leaves the README where its heading is
  // and travels to the place under the map's last line; there it becomes the group, open, with its items.
  const land = async (id: string) => {
    const g = PROJECT_MAP.find((x) => x.id === id)
    if (!g) return
    const put = () => (setMapShown((m) => (m && !m.includes(id) ? [...m, id] : m)), setMapFresh(id))
    const head = document.querySelector<HTMLElement>('[data-section][data-focus] h2, [data-section][data-focus] h3')?.getBoundingClientRect()
    const list = document.querySelector<HTMLElement>('[data-map] ol')
    const end = (list?.lastElementChild ?? list)?.getBoundingClientRect()
    const box = list?.getBoundingClientRect()
    const to = end && box ? { x: box.left, y: list?.lastElementChild ? end.bottom : box.top, w: box.width } : null
    if (skip.current || !head || !to) return put()
    setFly({ title: g.title, n: PROJECT_MAP.indexOf(g) + 1, from: { x: head.left - 12, y: head.top - 4, w: Math.min(360, head.width + 24) }, to, go: false })
    await wait(40)
    setFly((f) => f && { ...f, go: true })
    await wait(320)
    put()
    setFly(null)
    await wait(500)
  }
  // The walkthrough, a stop at a time. It is a list of stops (the workspace, each part of the brief, the chat,
  // the files, the two folders, the bar at the foot) and the number of the one Ivy is at. She goes on to the
  // next by herself when she has said a stop (a part of the brief waits to be read first). The presenter's Next
  // moves it on a stop (the candidate's Previous and Next widget went in v216). Whatever
  // the stop, the screen is put as that stop needs it (what is clear and what is still blurred, the part of the
  // brief in focus, what is on the map, whether the chat is in), so going back shows what was shown then.
  // After the last stop (said to its end, or passed with Next) the assessment starts by itself: Ivy announces
  // that it begins now, and the timer and the recording start with her line. There is no button for it (Aswin:
  // "no need for start assessment button. Let ivy announce the assessment begins now").
  type WalkStop = { key: string; kind: 'open' | 'brief' | 'chat' | 'spot'; brief?: number; spot?: Spot; say: string }
  const walkStops: WalkStop[] = (() => {
    const chat: WalkStop = { key: 'chat', kind: 'chat', say: CHAT_INTRO }
    const tour: WalkStop[] = [
      { key: 'files', kind: 'spot', spot: 'file:README.md', say: WALK_FILES },
      { key: 'src', kind: 'spot', spot: 'dir:src', say: WALK_SRC },
      { key: 'help', kind: 'spot', spot: 'dir:help', say: WALK_HELP },
      { key: 'run', kind: 'spot', spot: 'run', say: WALK_RUN },
    ]
    // Coding 4 (v307): the trail is shown and explained just after the chat, whichever way the walk goes.
    const trail: WalkStop[] = KIND === 'coding4' ? [{ key: 'progress', kind: 'spot', spot: 'tasks', say: WALK_TRAIL }] : []
    return [{ key: 'open', kind: 'open', say: BRIEF_OPEN }, ...BRIEF.map((x, i): WalkStop => ({ key: 'brief:' + i, kind: 'brief', brief: i, say: x.say })), ...(walk === 'chat' ? [chat, ...trail, ...tour] : [...tour, chat, ...trail])]
  })()
  const [walkAt, setWalkAt] = useState(0)
  const [walkRun, setWalkRun] = useState(0)
  const walkBegun = useRef(false)
  const mapTold = useRef(false)
  // The walkthrough is on: the workspace is up, the candidate is in, and the assessment has not been started.
  const walking = phase === 'coding' && !started && joined && start < 5
  const walkDone = walkAt >= walkStops.length
  const putWalk = (i: number) => {
    const at = (key: string) => walkStops.findIndex((x) => x.key === key)
    const done = i >= walkStops.length
    const stop = walkStops[i]
    const parts = new Set(['editor', 'call', 'self', 'thread'])
    if (i >= 1) parts.add('steps')
    if (i >= at('files')) parts.add('files')
    if (i >= at('run')) (parts.add('actions'), parts.add('tabs'))
    setReveal(done ? null : parts)
    setBrief(stop?.kind === 'brief' ? { sections: BRIEF[stop.brief!].sections, ask: false } : null)
    // On the map: the parts of the brief already read. After the brief the whole map is there.
    setMapShown(done || i > at('brief:' + (BRIEF.length - 1)) ? null : BRIEF.slice(0, stop?.kind === 'brief' ? stop.brief! : 0).flatMap((x) => (x.group ? [x.group] : [])))
    setMapFresh(null)
    const chat = done || i >= at('chat')
    setChatIn(chat)
    // While she goes through the files, Progress folds down to its one line so the whole tree is on screen.
    setMapFolded(!done && i >= at('files') && stop?.kind === 'spot')
    setSpot(null)
    setIvyAt(null)
    setPointSel(null)
  }
  // The assessment starts: the time and the recording begin, the workspace is the candidate's, and Ivy says so.
  const begin = () => {
    if (started) return
    stopSpeaking()
    listenResolve.current = null
    briefGo.current = null
    putWalk(walkStops.length)
    setCaption('')
    setIvy('quiet')
    startedAt.current = Date.now() - gone
    setStarted(true)
    track('Walkthrough Finished', { seconds: secondsSince(workT0.current), skipped: !walkDone, at_stop: Math.min(walkAt + 1, walkStops.length), walk: walkRef.current })
    lastActivity.current = Date.now()
    window.setTimeout(() => {
      if (!alive.current) return
      const said = sayNow(WALK_BEGUN)
      const mine = sayTurn.current
      // With the announcement said she is quiet, and takes anything that was signalled while she spoke. (She
      // used to stay "speaking" here, so a question asked next waited for her next scripted line.)
      void said.then(() => alive.current && mine === sayTurn.current && !asideRun.current && (setIvy('quiet'), nudgeRef.current()))
    }, 60)
  }
  // To another stop: she stops what she is saying, and stops waiting for the part in hand to be read.
  const walkTo = (to: number, how: 'next' | 'back') => {
    stopSpeaking()
    listenResolve.current = null
    briefGo.current = null
    setIvy('quiet')
    setCaption('')
    track('Walkthrough Moved', { how, from: walkAt + 1, of: walkStops.length })
    setWalkAt(Math.max(0, Math.min(walkStops.length, to)))
    setWalkRun((n) => n + 1)
  }
  // Forward: a part of the brief that is waiting to be read is taken as read (it goes onto the map, as it does
  // when "Got it" is pressed); anything else is cut short.
  const walkNext = () => (briefGo.current ? briefGo.current() : walkTo(walkAt + 1, 'next'))
  useEffect(() => {
    if (!walking) return
    if (skip.current === 'intro') skip.current = null
    let on = true
    const i = walkAt
    ;(async () => {
      putWalk(i)
      if (!walkBegun.current) {
        walkBegun.current = true
        setActive('README.md')
        // Let the workspace arrive and the tiles land before Ivy starts.
        await wait(900)
        if (!on) return
      }
      if (i >= walkStops.length) {
        // The end: the assessment starts, and she announces it.
        begin()
        return
      }
      const stop = walkStops[i]
      if (stop.kind === 'open') await show('editor', stop.say)
      else if (stop.kind === 'brief') {
        const part = BRIEF[stop.brief!]
        setIvyAt({ sel: '[data-section][data-focus]', ms: 650, corner: true })
        await say(part.say)
        if (!on) return
        await readIt()
        if (!on) return
        track('Brief Part Confirmed', { part: part.sections[0] })
        if (part.group) {
          await land(part.group)
          if (!on) return
          // The first time something lands, Ivy says where it went.
          // Not in Coding 4 (v307): its trail is under the chat, which is not in yet; the trail's own stop says it.
          if (!mapTold.current && KIND !== 'coding4') ((mapTold.current = true), await say(BRIEF_MAP))
        }
      } else if (stop.kind === 'chat') {
        // The chat comes in when she introduces it: after the brief, or at the very end (see WALKS).
        track('Chat Introduced', { walk: walkRef.current })
        await wait(350)
        if (!on) return
        await show('chat', stop.say)
      } else await show(stop.spot!, stop.say)
      if (on) setWalkAt(i + 1)
    })()
    return () => {
      on = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walking, walkAt, walkRun])

  // The played session, once the assessment has been started: the candidate works from scratch, waiting for Ivy
  // between steps.
  const demoRan = useRef(false)
  useEffect(() => {
    if (!demo || !started || phase !== 'coding' || start >= 5 || demoRan.current) return
    demoRan.current = true
    let on = true
    ;(async () => {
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
        await typeTask(i)
        await wait(800)
        if (!on) return
        await doRun()
        await wait(1500)
        await quiet()
        if (!on) return
        if (i < TASKS.length - 1) {
          setTaskAt(i + 1)
          add('event', `Moved on to task ${i + 2} · ${TASKS[i + 1].title}`, 'ok')
        }
      }
      add('you', 'All three tasks green. Submitting.')
      await wait(1200)
      if (on) await askSubmit()
      await wait(1600)
      if (on) submit()
    })()
    return () => {
      on = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, started, phase])

  useEffect(() => {
    if (phase !== 'wrap' || !joined) return
    let on = true
    ;(async () => {
      await wait(800)
      if (!on) return
      setWrapOn(true)
      const handed = lastRef.current?.result
      await say(timedOut.current ? WRAP_OPEN_TIMED : !handed || TASKS.some((_t, i) => !taskPass(handed, i)) ? WRAP_OPEN_EARLY : WRAP_OPEN)
      await listen('Three changes in src/App.jsx. Search now lower cases and trims the query and checks the author as well as the title. Favorites return a new array instead of mutating state, and a second click removes the book. And there is a Sort select that orders a copy of the visible books by title, year or rating.', 5600)
      if (!on) return
      await say('Did you use any tool or assistant to get there? What did it produce that you kept, changed or rejected?')
      await listen('No assistant on this one. I read App.jsx against the failing tests, saw the case sensitive includes and the push on state, and wrote the fixes by hand.', 4200)
      if (!on) return
      await say('How did you verify that the result works?')
      await listen('I ran the tests after each task, all twelve pass, and checked the Preview: dune finds Dune, the star fills and the count moves, and each sort option reorders the list while a search is on.', 4800)
      if (!on) return
      await say('And what would you improve next, and why?')
      await listen('Task four: the fetch has no error path, so a failed request leaves Loading on screen for good. I would add an error state with a retry, and key the list by book id instead of index so the read checkbox stays with its book when the order changes.', 4600)
      if (!on) return
      if (VERBAL_END) {
        // v334: the debrief and the goodbye, here on the call.
        await say(WRAP_DONE)
        if (!on) return
        setDebriefOn(true)
        for (let i = 0; i < DEBRIEF.length && on; i++) {
          await say(DEBRIEF[i].ask)
          if (!on) return
          const a = await listen(DEBRIEF[i].demo, 4400)
          if (!on) return
          track('Debrief Answered', { question: i + 1, words: a ? a.split(/\s+/).length : 0 })
          await say(a ? DEBRIEF[i].thanks : 'That is fine.')
        }
        if (!on) return
        await say(NEXT_STEPS)
        if (!on) return
        await say(ANY_QUESTIONS)
        takeQuestion.current = true
        const q = (await listen('No, that is all. Thank you!', 3000))?.trim() ?? ''
        takeQuestion.current = false
        if (!on) return
        const none = !q || /^(no|nope|nothing|none|not really|that'?s (all|it)|i'?m good|all good)\b/i.test(q)
        if (!none) await say(PASS_ON)
        if (!on) return
        await say(GOODBYE)
        if (!on) return
        track('Session Completed', { submitted: true, debrief: true })
        offboarded.current = true
        setEndOn(true)
        setEndOver(true)
        setFed(true)
        setPhase('done')
        return
      }
      await say(VERBAL_END ? `That is the end of the task. Your code, the runs and your answers are saved for the ${COMPANY} team. One quick form, and then we wrap up.` : `That is the end of the task. Your code, the runs and your answers are saved for the ${COMPANY} team. They will be in touch within three working days. [warmly] Thanks, ${CANDIDATE.first}, and good luck!`)
      if (on) setPhase('done')
    })()
    return () => {
      on = false
    }
  }, [phase, joined, say, listen])

  // The ending in Coding 4 (v308, Aswin: "i want this to be verbal conversation with ivy", of the end card with
  // What went well and What happens next): after the feedback form Ivy talks it through. What went well, from what
  // the candidate did; how it felt, and she answers that; what happens next; any questions, which she passes on;
  // goodbye. Then only "You can close this window now" stays under her.
  useEffect(() => {
    if (!VERBAL_END || phase !== 'done' || !fed || offboarded.current) return
    let on = true
    ;(async () => {
      await wait(700)
      if (!on) return
      const ran = run && !run.error ? run : null
      const pass = ran ? ran.tests.filter((t) => t.pass).length : 0
      const solved = ran ? TASKS.filter((_t, i) => taskPass(ran, i)).length : 0
      const mins = Math.max(1, Math.round(elapsed / 60))
      const well = solved ? `You solved ${solved} of ${TASKS.length} tasks${ran ? `, and ${pass} of ${ran.tests.length} tests pass` : ''}.` : ran ? `${pass} of ${ran.tests.length} tests pass.` : 'You set the project up and found your way around it.'
      setEndOn(true)
      await say(`[warmly] Well done, ${CANDIDATE.first}! ${well} And you kept at it for ${mins} minute${mins === 1 ? '' : 's'}.`)
      if (!on) return
      await say('Before you go, how did that feel?')
      const felt = await listen('Good, thanks. Task two took me the longest, but it was fun.', 3600)
      if (!on) return
      await say(felt ? '[warmly] Thanks for telling me. That helps the team see how you work.' : 'That is fine.')
      if (!on) return
      await say(`Here is what happens next. The ${COMPANY} team reviews your work and my notes, and you will hear back within three working days.`)
      if (!on) return
      await say('Any questions for me before you go?')
      takeQuestion.current = true
      const q = (await listen('No, that is all. Thank you!', 3000))?.trim() ?? ''
      takeQuestion.current = false
      if (!on) return
      const none = !q || /^(no|nope|nothing|none|not really|that'?s (all|it)|i'?m good|all good)\b/i.test(q)
      if (!none) await say(`Good question. I will pass it to the ${COMPANY} team, and they will answer it when they get in touch.`)
      if (!on) return
      await say(`[warmly] Thanks, ${CANDIDATE.first}, and good luck! You can close this window now.`)
      if (on) setEndOver(true)
    })()
    return () => {
      on = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, fed])

  // v334: closing the tab while at work, before Submit, asks first (the browser's own "Leave site?"). The way out is
  // Submit; this only catches the window being closed by mistake.
  useEffect(() => {
    if (demo || phase !== 'coding' || !started || submitted) return
    const warn = (e: BeforeUnloadEvent) => (track('Leave Warned'), e.preventDefault())
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [demo, phase, started, submitted])

  // A tick so the elapsed clock moves.
  const [, force] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => force((n) => n + 1), 1000)
    return () => window.clearInterval(id)
  }, [])

  // Nothing happening for a while: Ivy offers one hint. Off for the project task.
  const hinted = useRef(false)
  useEffect(() => {
    if (phase !== 'coding' || !started || demo || SILENT) return
    const id = window.setInterval(() => {
      if (ivy === 'quiet' && !hinted.current && Date.now() - lastActivity.current > 45000) {
        hinted.current = true
        say('Want a hint? Look at how the search compares the title with what you typed.')
      }
    }, 2000)
    return () => window.clearInterval(id)
  }, [phase, started, demo, ivy, say])

  // Whether the work went in because the time ran out, not because the candidate handed it in.
  const timedOut = useRef(false)
  const submit = (timeUp = false) => {
    const r = lastRef.current?.result
    timedOut.current = timeUp
    track('Work Submitted', { timed_out: timeUp, tests_passed: r && !r.error ? r.tests.filter((t) => t.pass).length : 0, tests_total: r?.tests.length ?? 0, tasks_done: r ? TASKS.filter((_t, i) => taskPass(r, i)).length : 0, seconds_in_workspace: secondsSince(workT0.current) })
    setConfirm(false)
    setSubmitted(true)
    add('event', timeUp ? 'Time is up · your work is handed in as it stands, and the code is read only now' : 'Submitted your work · the code is read only now', timeUp ? 'warn' : 'ok')
    setPhase('wrap')
  }
  // A camera left off for more than five seconds: Ivy asks for it to be turned on, at once if she is not
  // speaking, else right after the line she is on.
  const camAsk = useRef(false)
  const camThanks = useRef(false)
  const camHoldRef = useRef(camHold)
  camHoldRef.current = camHold
  const camOnRef = useRef(camOn)
  camOnRef.current = camOn
  const asideRun = useRef<Promise<void> | null>(null)
  // Off the path: what is on screen for it, the lines Ivy still has to say, and which kinds she has said already.
  const [guard, setGuard] = useState<Guard | null>(null)
  // The notice closed by the candidate while its step is still missing: off screen, not gone.
  const [guardShut, setGuardShut] = useState(false)
  useEffect(() => {
    if (guard || mapFresh) setMapFolded(false)
  }, [guard, mapFresh])
  const pathSay = useRef<(string | { say: string; at: string[] })[]>([])
  const pathSaid = useRef<Set<string>>(new Set())
  const misses = useRef(0)
  const editWarned = useRef(false)
  const where = useRef({ phase, started })
  where.current = { phase, started }
  const [settings, setSettings] = useState(false)
  const doAsides = async () => {
    if (camAsk.current && !camOnRef.current) {
      camAsk.current = false
      setCamHold(true)
      await sayNow(CAMERA_ASK)
    }
    if (camThanks.current && camOnRef.current) {
      camThanks.current = false
      await sayNow(CAMERA_THANKS)
    }
    // Off the path: she says what is missing.
    while (pathSay.current.length && alive.current) {
      const next = pathSay.current.shift()!
      answering.current = true
      if (typeof next === 'string') await sayNow(next)
      else {
        // Where something is: her pointer goes to it and it is ringed for as long as she says where.
        const sel = next.at.find((x) => {
          const r = document.querySelector(x)?.getBoundingClientRect()
          return !!r && r.width > 0 && r.height > 0
        })
        if (sel) (setPointSel(sel), setIvyAt({ sel, ms: 650, edge: true }))
        await sayNow(next.say)
        // The ring stays a moment after she has said where, unless another question is waiting.
        if (sel) (pathSay.current.length || (await wait(600)), setPointSel(null))
      }
    }
    answering.current = false
    // Ivy may be waiting on a scripted answer (from before the aside, or from a line the aside cut short): she
    // goes back to listening after it.
    if (alive.current) (setOwed(false), setReplying(false), setIvy(listenResolve.current ? 'listening' : 'quiet'))
  }
  runAsides.current = () => {
    const pending = (camAsk.current && !camOnRef.current) || (camThanks.current && camOnRef.current) || pathSay.current.length > 0
    if (!pending && !asideRun.current) return Promise.resolve()
    return (asideRun.current ??= doAsides().finally(() => (asideRun.current = null)))
  }
  // A signal that arrives while Ivy says a line waits for the end of the line; otherwise she takes it now. (It
  // goes by the line itself, not by her state: after some lines her state stays "speaking" until the next.)
  const nudge = () => {
    if (lineOn.current === 0 && !talkRef.current && joined && where.current.phase !== 'done') void runAsides.current()
  }
  nudgeRef.current = nudge
  // Text copied somewhere else cannot be pasted into the code or the terminal (copy and paste inside the workspace
  // work). When one is stopped: a line at the foot of the workspace says so for a few seconds, the thread keeps a
  // note, and Ivy says it the first time.
  const [pasteStop, setPasteStop] = useState(0)
  const pasteSaid = useRef(false)
  usePasteGuard(joined && (phase === 'coding' || phase === 'wrap'), (place, chars) => {
    setPasteStop((n) => n + 1)
    track('Paste Blocked', { where: place, chars })
    add('event', `Paste stopped · text copied outside the workspace, into the ${place === 'terminal' ? 'terminal' : 'code'}`, 'warn')
    if (!pasteSaid.current && !demo) {
      pasteSaid.current = true
      pathSay.current.push('You can copy and paste inside the workspace. Text copied from somewhere else cannot be pasted in.')
      nudge()
    }
  })
  useEffect(() => {
    if (!pasteStop) return
    const t = window.setTimeout(() => setPasteStop(0), 4500)
    return () => window.clearTimeout(t)
  }, [pasteStop])

  // Reported as they happen: the call starting, the workspace coming up, each set-up step of the project done
  // (with how long after the workspace opened), and the camera, the microphone and the chat turned off and on.
  const workT0 = useRef(Date.now())
  useEffect(() => {
    if (joined && phase === 'hello') track('Call Started')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joined])
  useEffect(() => {
    if (phase !== 'coding' || !joined) return
    workT0.current = Date.now()
    remember({ walk: walkRef.current })
    track('Workspace Opened', { walk: walkRef.current })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, joined])
  const stepSeen = useRef({ install: installed, dev: devRunning, preview: previewSeen })
  useEffect(() => {
    const now = { install: installed, dev: devRunning, preview: previewSeen }
    ;(Object.keys(now) as (keyof typeof now)[]).forEach((k) => now[k] && !stepSeen.current[k] && track('Step Completed', { step: k, seconds_in_workspace: secondsSince(workT0.current) }))
    stepSeen.current = now
  }, [installed, devRunning, previewSeen])
  const toggles = useRef({ camOn, micOn })
  useEffect(() => {
    const was = toggles.current
    toggles.current = { camOn, micOn }
    if (!joined) return
    if (was.camOn !== camOn) track(camOn ? 'Camera Turned On' : 'Camera Turned Off', { phase })
    if (was.micOn !== micOn) track(micOn ? 'Microphone Unmuted' : 'Microphone Muted', { phase })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camOn, micOn])

  // The candidate left the path. Every time: the strip, the step lit in Progress, a note in the thread. Ivy says
  // it the first time for each kind. A mistyped command is only a slip: the terminal shows the closest command,
  // and the rest follows if the next command is wrong as well.
  const offPath = (kind: GuardKind) => {
    if (where.current.phase !== 'coding' || !where.current.started || submitted) return
    lastActivity.current = Date.now()
    const next = STEPS.find((st) => !done[st.id]) ?? STEPS[STEPS.length - 1]
    if (kind === 'unknown' && ++misses.current < 2) return
    const g = guardFor(kind, next.id)
    setGuard(g)
    setGuardShut(false)
    track('Off Path', { kind, level: g.level, sent_back_to: g.step })
    add('event', guardEvent(g), 'warn')
    if (!pathSaid.current.has(kind) && !demo) {
      pathSaid.current.add(kind)
      pathSay.current.push(PATH_SAY[kind])
      nudge()
    }
  }
  // The strip's action takes the candidate back: the command for the missing step is put on the terminal's
  // prompt for them to run, or the tests run.
  // Ivy's pointer goes to something and presses it: the ring is drawn first, and what the press does comes after.
  const ivyPress = async (sel: string) => {
    if (!document.querySelector(sel)) return false
    setIvyAt({ sel, ms: 650 })
    await wait(780)
    setIvyClick((n) => n + 1)
    await wait(420)
    return alive.current
  }
  // Show me: Ivy opens the terminal and types the command, a key at a time, and stops there. Running it is the
  // candidate's: she says to press Enter, and the prompt has the focus.
  const ivyShow = async (cmd: string) => {
    if (ivyBusy.current) return
    ivyBusy.current = true
    try {
      await ivyPress(`[data-act="tab:${TERMINAL}"]`)
      setActive(TERMINAL)
      hand.current?.typeCmd('')
      await wait(350)
      setIvyAt({ sel: `[id="term-${TERMINAL}"]`, ms: 500 })
      await wait(620)
      setIvyClick((n) => n + 1)
      for (let n = 1; n <= cmd.length && alive.current; n++) {
        hand.current?.typeCmd(cmd.slice(0, n))
        await wait(60 + Math.random() * 50)
      }
      document.getElementById(`term-${TERMINAL}`)?.focus()
      pathSay.current.push('Press Enter to run it.')
      nudge()
      await wait(1600)
    } finally {
      ivyBusy.current = false
      setIvyAt(null)
    }
  }
  // The same for Run tests: her pointer goes to the button and presses it, and then the tests run.
  const ivyRun = async () => {
    if (ivyBusy.current) return
    ivyBusy.current = true
    try {
      await ivyPress('[data-act="run"]')
    } finally {
      ivyBusy.current = false
      setIvyAt(null)
    }
  }
  const backOnPath = (g: Guard) => {
    track('Way Back Pressed', { kind: g.kind, action: g.action?.cmd ? 'Show me' : 'Run tests' })
    if (g.action?.cmd) void ivyShow(g.action.cmd)
    else if (!installed) offPath('needs-install')
    else if (!devRunning) offPath('needs-dev')
    else void ivyRun().then(() => void (alive.current && doRun()))
  }
  // Typed in the chat. While Ivy waits for an answer it is the answer, unless it asks something: then she
  // answers and goes back to waiting. Any other time she answers when she is free: now, or after the line she
  // is on. A how-to question opens its help page as well.
  const sendTyped = (text: string) => {
    spokenNext.current = false
    lastActivity.current = Date.now()
    if (listenResolve.current && !isQuestion(text)) return (track('Answered By Typing', { phase: where.current.phase, words: text.split(/\s+/).length }), listenResolve.current(text))
    ask(text, 'typed')
  }
  const ask = (text: string, how: 'typed' | 'voice') => {
    // v334: wanting out, while at work. Ivy steps in once with the choices and opens Submit; after that the words
    // just open Submit again.
    if (where.current.phase === 'coding' && where.current.started && !submittedRef.current && EXIT_WORDS.test(text)) {
      add('you', text)
      track('Exit Asked', { how, again: pathSaid.current.has('exit') })
      if (!pathSaid.current.has('exit')) {
        pathSaid.current.add('exit')
        pathSaid.current.add('submit-open')
        add('event', 'Off the path · Noted: asked to stop before submitting', 'warn')
        pathSay.current.push(EXIT_SAY)
        nudge()
      }
      void askSubmit()
      return
    }
    const line = inFlight.current
    if (line && !line.kept && !skip.current && where.current.phase !== 'hello') ((line.kept = true), add('ivy', line.text), setCaption(''))
    add('you', text)
    const a = ivyAnswer(text)
    // What was asked is not sent, only what kind of answer it got and whether a help page opened for it.
    track(how === 'voice' ? 'Question Asked By Voice' : 'Question Typed', { phase: where.current.phase, words: text.split(/\s+/).length, help_page: a.open ?? null, pointed_at: a.point?.[0] ?? null, while_ivy_waited: !!listenResolve.current })
    if (a.open && where.current.phase === 'coding' && where.current.started) setActive(a.open)
    // Where something is: she points at it while she says it (in the workspace; there is nothing to point at before).
    pathSay.current.push(a.point && where.current.phase !== 'hello' ? { say: a.say, at: a.point } : a.say)
    setOwed(true)
    setReplying(true)
    // A question typed while words were being heard: those words are dropped, so her answer is not held up.
    if (talkRef.current) ((talkRef.current = false), window.clearTimeout(voiceTimer.current), setVoice(''))
    // Asked something, she answers at once (Aswin: "respond quickly when asked anything"); asked while she is
    // saying a line, she answers the moment the line ends (she is not cut short).
    nudge()
  }
  askRef.current = ask
  offPathRef.current = offPath
  // Submit with tasks open: allowed. The dialog lists them, and Ivy says it the first time.
  sayOpenRef.current = () => {
    if (pathSaid.current.has('submit-open') || demo) return
    pathSaid.current.add('submit-open')
    add('event', 'Off the path · Noted: Submit opened with tasks still open', 'warn')
    pathSay.current.push(PATH_SAY['submit-open'])
    nudge()
  }
  // Back on the path: the strip goes when the step it was waiting for is done.
  useEffect(() => {
    misses.current = 0
  }, [doneCount])
  useEffect(() => {
    if (!guard) return
    if (done[guard.step] || submitted) (setGuard(null), (misses.current = 0))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guard, installed, devRunning, run, submitted])
  useEffect(() => {
    if (ivy !== 'speaking') nudge()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ivy])
  useEffect(() => {
    if (camOn || !joined || phase === 'done') {
      camAsk.current = false
      // Back on after Ivy asked: the hold lifts, and she says so before going on.
      if (camHoldRef.current) {
        setCamHold(false)
        camThanks.current = camOn
        if (camOn) nudge()
      }
      return
    }
    const t = window.setTimeout(() => ((camAsk.current = true), nudge()), 5000)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camOn, joined, phase])
  // Counted from the end of the walkthrough: the set-up, the opening call and the walkthrough are not in it.
  const elapsed = joined && started ? Math.round((Date.now() - startedAt.current) / 1000) : 0
  // The assessment's time. While the candidate is working, Ivy says when ten minutes are left and when five are:
  // at once if she is not speaking, else after the line she is on, and the chat opens for it if it was closed,
  // so the line is seen as well as heard. When the time is out the work is handed in as it stands (an open
  // Submit dialog goes), and she moves to her closing questions. Not for the played candidate.
  const timeLeft = INVITE.minutes * 60 - elapsed
  const timeSaid = useRef({ ten: false, five: false, up: false })
  useEffect(() => {
    if (!joined || phase !== 'coding' || !started || demo) return
    const said = timeSaid.current
    if (timeLeft <= 0) {
      if (said.up) return
      said.up = true
      track('Time Ran Out', { seconds_in_workspace: secondsSince(workT0.current) })
      stopSpeaking()
      pathSay.current = []
      return submit(true)
    }
    const mark = timeLeft <= 300 ? 'five' : timeLeft <= 600 ? 'ten' : null
    if (!mark || said[mark]) return
    said[mark] = true
    // She says a number only while it is true. The candidate may come to the work late (a long walkthrough): past
    // nine and a half minutes the ten minute line is dropped, and under four and a half the five minute line
    // gives way to one that does not name a number.
    if (mark === 'five') said.ten = true
    if (mark === 'ten' && timeLeft < 570) return
    const line = mark === 'ten' ? TEN_LEFT : timeLeft < 270 ? NEARLY_UP : FIVE_LEFT
    track('Time Warning Said', { minutes_left: mark === 'five' ? 5 : 10, seconds_left: timeLeft })
    pathSay.current.push(line)
    nudge()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, joined, phase, started, demo])

  // The presenter's way through the whole session, in the bar that opens on v: one Next button that does the
  // step in front of it, from Join to the end screen. It uses the same commands, edits and answers as the demo.
  const FLOW = ['Join', 'Greeting', 'About you', 'Brief', 'Walkthrough', 'Install', 'Start the app', 'Run the tests', 'Task 1', 'Task 2', 'Task 3', 'Submit', 'Questions', 'End']
  // A task as a candidate works it, every move on screen: proceed, read the task, try the fault in the
  // Preview, change the code, run the tests, read what failed, fix it, run again, and try it in the Preview.
  const playTask = async (i: number) => {
    if (actingRef.current) return
    setActing(true)
    try {
      const p = DEMO_PLAY[i]
      if (taskAtRef.current < i) {
        await openTab(TESTS)
        await press(find('[data-act="proceed"]'))
        setTaskAt(i)
        add('event', `Moved on to task ${i + 1} · ${TASKS[i].title}`, 'ok')
        await pace(900)
      }
      if (detours && i === 1) await submitTooSoon()
      if (!alive.current) return
      await readTask(i)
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
  const fixTask = (i: number) => void playTask(i)
  // Off the path, played. With the switch on in the presenter's bar, the candidate goes wrong on the way to each of
  // the first steps, so what the app does about it is on screen: the hint in the terminal, the strip, the step lit
  // in Progress, the note in the thread and Ivy's line. Then they take the strip's own way back.
  // Time for Ivy to say her line about it (Speed up cuts it short).
  const hearIvy = async () => {
    await pace(900)
    const t0 = Date.now()
    while (alive.current && !hurry.current && ivyRef.current === 'speaking' && Date.now() - t0 < 12000) await wait(200)
    await pace(700)
  }
  // The strip's action, pressed: Show me puts the command on the prompt, and the candidate runs it.
  const takeTheWayBack = async (cmd?: string) => {
    await press(find('[data-act="back-on-path"]'))
    setPtr(null)
    if (!cmd) return void (await ivyRun())
    await ivyShow(cmd)
    await hearIvy()
    hand.current?.typeCmd('')
    script.current?.(cmd)
  }
  // Install: a slip (the terminal's hint is enough), then a second one (now the strip and Ivy), then Show me.
  const playInstall = () =>
    !detours
      ? typeCmd('npm install')
      : played(async () => {
          await typeRaw('npm instal')
          await pace(2400)
          await typeRaw('npm run install')
          await hearIvy()
          await takeTheWayBack('npm install')
        })
  // Start the app: Run tests pressed a step too early. It is stopped, and says which step is missing.
  const playDev = () =>
    !detours
      ? typeCmd('npm run dev')
      : played(async () => {
          await press(find('[data-act="run"]'))
          offPathRef.current('needs-dev')
          await hearIvy()
          await takeTheWayBack('npm run dev')
        })
  // Run the tests: Submit pressed before any run. It is stopped; the strip's action runs the tests.
  const playFirstRun = () =>
    !detours
      ? playRun()
      : played(async () => {
          await press(find('[data-act="submit"]'))
          offPathRef.current('needs-run')
          await hearIvy()
          await takeTheWayBack()
          hurry.current = false
          await doRunRef.current()
        })
  // Task 2: Submit pressed with tasks still open. It is allowed; the dialog lists them and the candidate
  // goes back to work.
  const submitTooSoon = async () => {
    await press(find('[data-act="submit"]'))
    await askSubmit()
    await hearIvy()
    await pace(1200)
    await press(find('[data-act="keep-working"]'))
    setConfirm(false)
    await pace(700)
  }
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
    // In the set-up the bar steps through its checks: Next makes the move a candidate would, one at a time.
    if (!joined) return { at: 0, next: setupStep.next, go: () => setupCtl.current?.next() }
    if (phase === 'hello') {
      if (helloAt === 'greet') return { at: 1, next: 'The question', go: () => ((skip.current = 'greet'), stopSpeaking(), pause(false), setCaption('')) }
      if (helloAt === 'ask') return ivy === 'listening' ? { at: 2, next: 'Answer', go: () => listenResolve.current?.(demoAnswerRef.current) } : heard ? { at: 2, next: 'Candidate has answered', go: () => {}, busy: true } : { at: 2, next: 'The question', go: () => ((skip.current = 'greet'), stopSpeaking(), pause(false), setCaption('')) }
      return { at: 3, next: 'Walkthrough', go: () => ((skip.current = 'intro'), stopSpeaking(), pause(false), setCaption('')) }
    }
    // The walkthrough a stop at a time (v216: its own Previous and Next widget is gone, so this Next steps it).
    if (phase === 'coding' && !started) return { at: 4, next: 'Next stop', go: () => (pause(false), walkNext()) }
    if (phase === 'coding') {
      if (running) return { at: !run ? 7 : 8 + Math.min(taskAt, 2), next: 'Finish the run', go: () => (stopSpeaking(), finishRun.current?.()) }
      if (acting) return { at: !installed ? 5 : !devRunning ? 6 : !run ? 7 : 8 + Math.min(taskAt, 2), next: 'Speed up', go: () => ((hurry.current = true), undefined) }
      if (confirm) return { at: 11, next: 'Confirm submit', go: () => submit() }
      // With the off-path switch on, each of these goes wrong first and comes back by the strip.
      if (!installed) return { at: 5, next: detours ? 'Install, after two wrong commands' : 'Install', go: () => void playInstall() }
      if (!devRunning) return { at: 6, next: detours ? 'Start the app, after Run tests too early' : 'Start the app', go: () => void playDev() }
      if (!run) return { at: 7, next: detours ? 'Run the tests, after Submit too early' : 'Run the tests', go: () => void playFirstRun() }
      const i = TASKS.findIndex((_t, k) => !taskPass(run, k))
      if (i >= 0) return { at: 8 + i, next: detours && i === 1 ? 'Fix task 2, after Submit with tasks open' : `Fix task ${i + 1}`, go: () => (stopSpeaking(), fixTask(i)) }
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
  // Previous: one step back in the session, or, in the set-up, one check back.
  const inSetup = !joined && !seeding
  const canBack = inSetup ? !!setupStep.prev : backTo >= 0
  const back = () => (inSetup ? setupCtl.current?.back() : backTo >= 0 && onBack?.(backTo, startedAt.current))
  const backRef = useRef(back)
  backRef.current = back
  // Press v: the presenter's strip, to mute Ivy, pause her, and step back and forth through the whole session.
  // Press v again to hide it. It is the presenter's, not the candidate's, so it is not laid over the app: it
  // is a dark strip of its own under it, and the app is that much shorter while it is up.
  const barEl = bar && (
        <div data-presenter className="presenter relative z-[60] flex h-11 shrink-0 items-center justify-center gap-1 px-3">
          <span className="absolute left-4 flex items-center gap-3">
            <span className="glass-text t-p3 opacity-60">Presenter</span>
            {/* Which version of the assessment: coding, conversation only, whiteboard, spreadsheet. */}
            <KindSwitch />
          </span>
          <button type="button" onClick={() => (setMuted(!muted), setMutedState(!muted))} title={muted ? 'Unmute the voice' : 'Mute the voice'} aria-label={muted ? 'Unmute the voice' : 'Mute the voice'} aria-pressed={muted} className={`glass-btn ${muted ? 'is-on' : ''}`}>
            <Fa name={muted ? 'o-speaker-x-mark' : 'o-speaker-wave'} size={16} />
          </button>
          <button type="button" onClick={() => pause(!paused)} title={paused ? 'Resume' : 'Pause'} aria-label={paused ? 'Resume' : 'Pause'} aria-pressed={paused} className={`glass-btn ${paused ? 'is-on' : ''}`}>
            <Fa name={paused ? 'o-play' : 'o-pause'} size={16} />
          </button>
          {/* Off the path: whether the played candidate goes wrong on the way, to show what the app does about it. */}
          <button type="button" data-off-path={detours ? 'on' : 'off'} onClick={() => setDetours(!detours)} title={detours ? 'Off-path moments: on. The played candidate goes wrong first' : 'Off-path moments: off. The played candidate stays on the path'} aria-label="Off-path moments" aria-pressed={detours} className={`glass-btn ${detours ? 'is-on' : ''}`}>
            <Fa name="o-arrows-right-left" size={16} />
          </button>
          <span className="glass-rule" />
          {/* v298: the seven ways the session is made warm, each shown on demand. */}
          <span className="relative flex">
            <button type="button" data-act="delight" onClick={() => setDelightOpen((v) => !v)} title="Delight: show each of the seven" aria-label="Delight" aria-expanded={delightOpen} className={`glass-btn ${delightOpen ? 'is-on' : ''}`}>
              <Fa name="o-sparkles" size={16} />
            </button>
            {delightOpen && (
              <span data-delight-menu role="menu" className="absolute bottom-full left-1/2 mb-2 flex w-64 -translate-x-1/2 flex-col rounded-lg border border-white/10 bg-[#18181b] p-1 shadow-xl">
                {DELIGHT.map(([label, go]) => (
                  <button key={label} type="button" role="menuitem" data-delight={label[0]} onClick={() => (setDelightOpen(false), track('Delight Shown', { which: label[0] }), go())} className="t-p3 rounded-md px-3 py-2 text-left text-white/90 hover:bg-white/10">
                    {label}
                  </button>
                ))}
              </span>
            )}
          </span>
          {/* v279 (Aswin: "add a button in the toggle to skip to the editor"): straight to the workspace after the
              walkthrough, at its first step (Install), with the set-up and the tour behind. */}
          <button type="button" data-act="skip-to-editor" onClick={() => onBack?.(FLOW.indexOf('Install'), startedAt.current)} disabled={phase === 'coding' && started} title="Skip to the editor" aria-label="Skip to the editor" className="glass-btn">
            <Fa name="o-code-bracket" size={16} />
          </button>
          <button type="button" onClick={back} disabled={!canBack} title={!canBack ? 'First step' : inSetup ? `Previous: ${setupStep.prev} (p)` : backTo === at ? `Start ${FLOW[at]} again (p)` : `Previous: ${FLOW[backTo]} (p)`} aria-label="Previous step" className="glass-btn">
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
  // Coding 4's ending (v308): Ivy, large, and her line, as on the set-up; under it whose turn it is, and at the
  // end that the window can be closed.
  const endCall = (
    <div data-end-call={endOver ? 'over' : 'talk'} className="flex min-h-full flex-col items-center justify-center gap-[clamp(1rem,3vh,2rem)] px-6 py-10 text-center">
      <h1 className="t-h1 text-[var(--tsr-text-primary)]">Thanks, {CANDIDATE.first}</h1>
      <IvyOrb turn={ivy === 'listening' ? 'you' : endOver ? 'done' : 'ivy'} speaking={ivy === 'speaking' && !paused} size={240} />
      <TwoLines data-end-line lh={45} className="t-n1 w-full max-w-[900px] text-[var(--tsr-text-tertiary)]">
        {!endOn ? '' : ivy === 'speaking' && saying ? <Spoken text={saying} upto={caption.length} /> : caption || lines.filter((l) => l.who === 'ivy').pop()?.text || ''}
      </TwoLines>
      <p data-end-status className="t-p2 h-5 text-[var(--tsr-text-body)]">{endOver ? '' : ivy === 'listening' ? 'Listening to you' : ivy === 'speaking' ? `${agent} is speaking` : ''}</p>
    </div>
  )
  // The opening call is held on the set-up's screen: it stays up until Ivy turns to the code.
  const onCall = joined && (phase === 'hello' || (FULL_WRAP && phase === 'wrap'))
  // The pane a double click opens (v338), the last column of the page, pushing the rest over. On the call it is the
  // pane the call has; beside the workspace a card, as the columns there are, and where the window has no room for a
  // fourth column the files give way until it closes: Ivy, the candidate on the trail, the time and Submit stay.
  const card = joined && side && phase !== 'hello' && phase !== 'done' && !onCall
  const changePane = change && (
    <aside
      ref={changeEl}
      tabIndex={-1}
      data-push-pane
      data-change-pane={change}
      className={`intro-in relative z-10 flex shrink-0 flex-col bg-[var(--tsr-bg-surface)] outline-none ${card ? 'my-2 mr-2 w-[320px] overflow-hidden rounded-[10px] border' : 'w-[400px] border-l max-[900px]:w-[320px]'} border-[var(--tsr-border-subtle)]`}
    >
      {change === 'ivy' ? (
        <IvyPane chosen={look.id} onPick={tryIvy} onClose={closeChange} />
      ) : (
        <AvatarPane
          options={AVATARS}
          chosen={chosen}
          onPick={(a) => (setChosen(a.id), track('Avatar Changed', { avatar: a.id }))}
          camera={camUsable(cam.state) ? <CameraCard cam={cam} onOpen={cam.open} /> : undefined}
          view={cam.step !== 'closed' ? <CameraView cam={cam} at={countAt} chosen={chosen === 'photo' ? picture : null} acts={paneActs} onClose={closeChange} /> : undefined}
          onClose={closeChange}
        />
      )}
    </aside>
  )
  // After every hook: the end screen replaces the workspace.
  if (phase === 'done')
    return (
      <div className="flex h-full flex-col">
        {/* The assessment's top bar stays to the end; the time is over, so it has the logo alone. */}
        <SessionBar className="bg-[var(--tsr-bg-surface)]" />
        <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1 overflow-auto">{fed ? (VERBAL_END ? endCall : <Done run={run} used={elapsed} avatar={myAvatar} avatarName={myAvatarName} />) : <Feedback onDone={(given) => (given ? track('Feedback Sent', { rating: given.rating + 1, issues: given.issues, comment: given.text.trim().slice(0, 1000) || null }) : track('Feedback Skipped'), track('Session Completed', { submitted }), setFed(true))} />}</div>
        {changePane}
        </div>
        {barEl}
      </div>
    )
  // Tasks that do not pass in the last run: Submit is allowed with some open, and says which.
  const openTasks = last ? TASKS.filter((_t, i) => !taskPass(last.result, i)) : []
  // Progress: the project map, as one piece that goes wherever it is shown. During the walkthrough of the brief
  // it starts empty and fills a group at a time.
  const progress = (
    <div data-spot="tasks" className={`flex min-h-0 flex-col ${mapFolded ? '' : 'flex-1'} ${fr('steps')}`}>
      {/* Coding 4 (v304): the trail the avatar walks, in place of the bar and the list. */}
      {KIND === 'coding4' ? (
        <ProgressTrail avatar={myAvatar} initials={CANDIDATE.initials} name={CANDIDATE.name} waiting={!started} map={mapShown ? PROJECT_MAP.filter((g) => mapShown.includes(g.id)) : PROJECT_MAP} done={mapDone} marks={mapMarks} wanted={guard?.step} wantedTip={guard ? guardTip(guard) : undefined} />
      ) : (
        <ProjectMap badge={myAvatar} map={mapShown ? PROJECT_MAP.filter((g) => mapShown.includes(g.id)) : PROJECT_MAP} done={mapDone} marks={mapMarks} wanted={guard?.step} wantedTip={guard ? guardTip(guard) : undefined} fresh={mapShown ? mapFresh : null} folded={mapFolded} onFold={setMapFolded} />
      )}
    </div>
  )
  const locked = phase !== 'coding' || submitted || !started
  const canRun = phase === 'coding' && started

  // The timer, in the middle of the top bar: the timer of the existing candidate experience, here counting up from
  // zero. It is not in the bar until the walkthrough of the workspace is over; it comes and starts then. That the session is recorded is a red mark on the candidate's own picture.
  const sessionSeconds = INVITE.minutes * 60
  const recording = started ? <TimeLeft used={elapsed} total={sessionSeconds} /> : null
  // Submit, at the right of the top bar, in Leave's place (v274, Mani on 3 Dec: "there's no need to have a leave
  // button ... submit is when they leave"). It is the one way out: it runs the tests when the code changed, and its
  // dialog says which tasks are still open, so finishing early is "Submit anyway". The call's controls,
  // microphone, camera and settings, are beside the candidate's own picture before it.
  // It is in the bar once the assessment has started (Ivy has announced it, at the end of the walkthrough).
  const submitButton = started && (
    <span data-spot="submit" className="leave-in flex rounded-lg">
      <TsrButton type="primary" data-act="submit" icon="o-check" onClick={askSubmit} disabled={submitted || !!running} title={submitted ? 'Submitted' : 'Asks you to confirm'}>
        {submitted ? 'Submitted' : last && stale ? 'Run and submit' : 'Submit'}
      </TsrButton>
    </span>
  )
  // There is no microphone button among them: the microphone is in the chat's input, and it is open only when
  // it is pressed there or when Ivy waits for an answer.
  const callControls = (
    <>
      <TsrIconButton icon={camOn ? 'o-video-camera' : 'o-video-camera-slash'} title={camOn ? 'Turn the camera off' : 'Turn the camera on'} selected={!camOn} onClick={() => setCamOn((v) => !v)} />
      <TsrIconButton icon="o-cog-6-tooth" title="Settings" onClick={() => (track('Settings Opened'), setSettings(true))} />
    </>
  )
  // In the top bar, beside the small picture, only Settings: the camera button is on the tile in the corner, not
  // in the bar (Aswin: "no need to show camera icon in collapsed view").
  const barControls = <TsrIconButton icon="o-cog-6-tooth" title="Settings" onClick={() => (track('Settings Opened'), setSettings(true))} />
  // What the top bar says, beside the candidate's picture, about that picture and the sound: a camera that is off (and, once Ivy has asked
  // for it, that the session waits on it), a microphone that is muted while she waits for an answer.
  const callNotice: CallNotice | null = camHold ? { tone: 'error', icon: 'o-video-camera-slash', text: 'Turn your camera on to continue' } : !camOn ? { tone: 'warning', icon: 'o-video-camera-slash', text: 'Your camera is off' } : ivy === 'listening' && !micOn && !demo ? { tone: 'warning', icon: 'o-microphone-slash', text: 'You are muted' } : null
  // The candidate's own picture and its controls, for the top bar: small, large under the bar while it is
  // pointed at, and out of the bar into the corner when pressed.
  // Once Ivy has brought the chat in it stays open to the end: the candidate cannot close it (Aswin: "don't let
  // the chat close"). There is no button for it in the workspace any more.
  const chatUp = chatIn
  // The thread as turns: a run of lines from one side is one turn, with the time of its last line. A note of
  // the workspace stands by itself and ends a run. `openTurn` is Ivy's turn the line she is saying goes into
  // (the last thing in the thread, if it is hers).
  const turns: { who: Line['who']; texts: string[]; voiced: boolean[]; t: string; tone?: Line['tone']; turn?: number }[] = []
  for (const l of lines) {
    const last = turns[turns.length - 1]
    if (l.who !== 'event' && last && last.who === l.who && last.turn === l.turn) (last.texts.push(l.text), last.voiced.push(!!l.voice), (last.t = l.t))
    else turns.push({ who: l.who, texts: [l.text], voiced: [!!l.voice], t: l.t, tone: l.tone, turn: l.turn })
  }
  const openTurn = caption && turns[turns.length - 1]?.who === 'ivy' && turns[turns.length - 1].turn === turnNo.current ? turns.length - 1 : -1
  // The strip is in the top bar, before Leave, for the whole session (it was in the chat in v162 to v164).
  const selfBar = (
    <SelfView
      // Recording starts when the walkthrough of the workspace is over, with the timer: the mark is there from then.
      recording={started}
      notice={callNotice}
      controls={barControls}
      thumb={
        <VideoTile on={!!selfView} avatar={<Fa name="o-video-camera-slash" size={16} className="text-[var(--tsr-text-body)]" />} data-spot="self" className="h-9 w-16 rounded-md!">
          <SelfVideo stream={selfView} />
        </VideoTile>
      }
      preview={
        <VideoTile on={!!selfView} name={CANDIDATE.name} mic={micOn ? 'on' : 'off'} initials={CANDIDATE.initials} avatarPx={64} className="aspect-[284/172] w-full">
          <SelfVideo stream={selfView} />
        </VideoTile>
      }
    />
  )
  // Coding 3's chat as a card of its own (v289), with Progress in another under it; elsewhere the chat is the
  // column itself. A call, not a component, so the chat is not mounted again on every render.
  const chatCard = (node: ReactNode) => (side ? <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[10px] border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">{node}</div> : node)
  // Coding 2's chat history, the clock: in its chat's header, or (Coding 3) in the chat's input, at the left end of
  // its row across from Send (v286; it was right of Send in v284).
  const historyButton = (
    <span data-act="chat-history" data-open={historyOpen || undefined} className="flex">
      <TsrIconButton icon="o-clock" title={historyOpen ? 'Close history' : 'Chat history'} selected={historyOpen} onClick={() => (track(historyOpen ? 'Chat History Closed' : 'Chat History Opened'), setHistoryOpen((v) => !v))} />
    </span>
  )
  // Coding 3's column (v277), top to bottom: who the assessment is from; Files with Progress under it (the
  // workspace's own pane, drawn here); help and the candidate's camera at the foot, as in the Secure Browser's
  // column. Ivy is in the chat on the right (v279), and the time and Submit are at the top of that chat, beside her
  // (v284; Mani on 3 Dec: Submit "right next to Ivy ... timer").
  const sideColumn = (
    <aside data-side-column="open" className="flex w-[300px] shrink-0 flex-col gap-1 p-2 max-[1200px]:w-[272px]">
      {/* As tall as the work's tab strip and the chat's header beside it (53, v285), and 1 lower for their border, so
          the three line up. */}
      <div className="mt-px flex h-[53px] shrink-0 items-center gap-2 px-1">
        <CompanyMark size={28} />
        <span className="flex min-w-0 flex-col">
          <span className="t-l1 truncate text-[var(--tsr-text-primary)]">{COMPANY}</span>
          <span className="t-p3 truncate text-[var(--tsr-text-tertiary)]">{META.title}</span>
        </span>
        <span data-act="side-toggle" className="ml-auto flex">
          <TsrIconButton icon="o-sidebar" title="Collapse the panel" onClick={() => (track('Side Panel Collapsed'), setSideOpen(false))} />
        </span>
      </div>
      <div ref={setFilesHost} data-side-files className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[10px] border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]" />
      <div className="shrink-0 border-t border-[var(--tsr-border-subtle)] pt-1">
        <button type="button" data-act="help-centre" onClick={() => (track('Help Centre Opened'), setActive('help/index.md'))} className="t-focus-gray flex h-8 w-full items-center gap-2 rounded-md px-2 t-p2 text-[var(--tsr-text-body)] hover:bg-[var(--tsr-bg-muted)]">
          <Fa name="o-question-mark-circle" size={16} /> Help centre
          <Fa name="o-chevron-right" size={12} className="ml-auto" />
        </button>
        <div className="flex h-10 items-center px-1">
          {/* Settings only, at the right end of the row (v278, Aswin: "remove the camera control and move setting
              button to the right"); the camera has no button here. */}
          <SelfView
            up
            className="w-full"
            pinnable={false}
            recording={started}
            notice={callNotice}
            label={<span className="t-p2 ml-1 mr-auto truncate text-[var(--tsr-text-body)]">{camOn ? 'Your camera is on' : 'Your camera is off'}</span>}
            controls={
              <>
                {barControls}
                <span data-act="theme" className="flex">
                  <TsrIconButton icon={dark ? 'o-sun' : 'o-moon'} title={dark ? 'Light theme' : 'Dark theme'} onClick={() => setTheme(!dark)} />
                </span>
              </>
            }
            thumb={
              <VideoTile on={!!selfView} avatar={<Fa name="o-video-camera-slash" size={14} className="text-[var(--tsr-text-body)]" />} data-spot="self" className="h-7 w-12 rounded-md!">
                <SelfVideo stream={selfView} />
              </VideoTile>
            }
            preview={
              <VideoTile on={!!selfView} name={CANDIDATE.name} mic={micOn ? 'on' : 'off'} initials={CANDIDATE.initials} avatarPx={64} className="aspect-[284/172] w-full">
                <SelfVideo stream={selfView} />
              </VideoTile>
            }
          />
        </div>
      </div>
    </aside>
  )
  // Folded (v279): a strip of icons, as the Secure Browser's collapsed column. The toggle opens it again; the time
  // and Submit stay; Files opens the column; help and the camera keep their place at the foot.
  // The workspace's own buttons (panel, files, help) only while the workspace is up: not on the opening call, nor on
  // the call after Submit (v310, Aswin: "remove files from the side strip after the coding test").
  const atWork = phase !== 'hello' && !onCall
  const openFiles = () => (setSideOpen(true), change && !roomy && closeChange())
  const sideStrip = (
    <aside data-side-column="collapsed" className="flex w-11 shrink-0 flex-col items-center gap-2 py-2">
      {atWork && (
        <span data-act="side-toggle" className="flex">
          <TsrIconButton icon="o-sidebar" title="Open the panel" onClick={() => (track('Side Panel Opened'), openFiles())} />
        </span>
      )}
      <CompanyMark size={24} />
      {atWork && (
        <>
          <span className="h-px w-5 bg-[var(--tsr-border-primary)]" />
          <TsrIconButton icon="o-document-duplicate" title="Files and progress" onClick={openFiles} />
        </>
      )}
      <span className="flex-1" />
      {atWork && <TsrIconButton icon="o-question-mark-circle" title="Help centre" onClick={() => (track('Help Centre Opened'), setActive('help/index.md'))} />}
      <TsrIconButton icon={dark ? 'o-sun' : 'o-moon'} title={dark ? 'Light theme' : 'Dark theme'} onClick={() => setTheme(!dark)} />
      {/* Settings, out of the call's top right corner (v294, Aswin: "video and setting are in top right corner just
          move it to side nav"). */}
      <span data-act="strip-settings" className="flex">
        <TsrIconButton icon="o-cog-6-tooth" title="Settings" onClick={() => (track('Settings Opened'), setSettings(true))} />
      </span>
      {/* The candidate's own picture at the foot, square here and wide in the open column (v281); pointed at, it opens
          larger above (v280). On the call it comes once the candidate has joined (v294); the set-up's own camera check
          shows the picture before that. */}
      {joined && <SelfView
        up
        pinnable={false}
        recording={started}
        thumb={
          <VideoTile on={!!selfView} avatar={<Fa name="o-video-camera-slash" size={14} className="text-[var(--tsr-text-body)]" />} data-spot="self" className="h-8 w-8 rounded-md!">
            <SelfVideo stream={selfView} />
          </VideoTile>
        }
        preview={
          <VideoTile on={!!selfView} name={CANDIDATE.name} mic={micOn ? 'on' : 'off'} initials={CANDIDATE.initials} avatarPx={64} className="aspect-[284/172] w-full">
            <SelfVideo stream={selfView} />
          </VideoTile>
        }
      />}
    </aside>
  )
  // The thread: Coding's chat, and Coding 2's history when its clock is pressed (v246), one and the same.
  // The thread, on the pane's own surface: what Ivy says as plain text across it, what the candidate says in a
  // bubble at the right, 32 between turns. Workspace events as one-line notes between them. The foot keeps room
  // for the time under the last turn.
  // Whose turn it is, in words beside the orb (v248): speaking, waiting on the candidate, or hearing them.
// The intro's card on the call, under Ivy's line (v254).
    const turnNow: Turn = (saying && !paused) || sampling ? 'ivy' : replying || owed ? null : voice || youSpeak ? 'hearing' : ivy === 'listening' ? 'you' : null
  const threadEl = (
    <div data-thread data-spot="chat" className="min-h-0 flex-1 overflow-auto bg-[var(--tsr-bg-surface)] px-4 pb-8 pt-4">
      {turns.map((turn, i) =>
        turn.who === 'event' ? (
          <ChatNote key={i} tone={turn.tone === 'ok' ? 'ok' : 'warn'} t={turn.t} after={turns[i - 1]?.who === 'event'}>
            {turn.texts[0]}
          </ChatNote>
        ) : (
          // A turn: all its lines together. The line Ivy is on goes into her turn if it is the last
          // thing in the thread; it is there whole from her first word and fills with her voice.
          // The time is under the last turn of a run from one side.
          <ChatLine key={i} who={turn.who} follows={turns[i - 1]?.who === turn.who} t={turns[i + 1]?.who === turn.who ? undefined : turn.t} speaking={i === openTurn} avatar={turn.who === 'you' ? myAvatar : undefined}>
            {/* Said aloud: one note for a run of spoken lines, not the words as they were heard (v273). */}
            {turn.texts.map((text, k) => (turn.voiced[k] ? turn.voiced[k - 1] ? null : <SpokenNote key={k} text={text} /> : <p key={k}>{text}</p>))}
            {i === openTurn && (
              <p data-saying>
                <Spoken text={saying || caption} upto={caption.length} />
              </p>
            )}
          </ChatLine>
        ),
      )}
      {/* Her line as she says it, when it starts a turn of hers. On the call her words are on her own
          screen, in large type, and reach the thread when said. */}
      {caption && openTurn < 0 && (
        <ChatLine who="ivy" speaking follows={turns[turns.length - 1]?.who === 'ivy'}>
          <p data-saying>
            <Spoken text={saying || caption} upto={caption.length} />
          </p>
        </ChatLine>
      )}
      {/* She has been asked something and has not begun to answer. */}
      {owed && !caption && !voice && <ChatTyping />}
      <div ref={threadEnd} />
    </div>
  )

  return (
    <div className="flex h-full flex-col">
    <div className={`flex min-h-0 flex-1 text-[var(--tsr-text-primary)] ${side ? 'shell-bg' : 'bg-[var(--tsr-bg-surface)]'}`}>
      {/* The side nav is there from the first hello (v294, Aswin: "maintain this side nav in the conversation flow as
          well"): folded on the call, open or folded in the workspace. */}
      {side && (phase === 'hello' || onCall ? sideStrip : filesShown ? sideColumn : sideStrip)}

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        {/* The session's top bar, over the workspace: the recording timer, the name of the assessment, Leave.
            It is the bar the opening call has, in the same place, so it does not change when the workspace
            comes up. During the call it is on the call's own screen, which lies over this one. */}
        {phase !== 'hello' && !side && <SessionBar inert={!joined} className="bg-[var(--tsr-bg-surface)]" timer={recording} media={selfBar} actions={submitButton} />}
        {offline && (
          <div className="flex h-8 shrink-0 items-center justify-center gap-2 bg-[var(--tsr-warning-surface)] t-p3 text-[var(--tsr-warning-strong)]">
            <Fa name="o-signal-slash" size={13} /> Connection lost. Your work is saved up to a moment ago; reconnecting. You will carry on from where you were.
          </div>
        )}
        {/* One row for the whole session: the stage (the call) or the workspace on the left, the channel on the right.
            The channel is there from the first hello, so Ivy's words and the candidate's answers are in one thread throughout. */}
        <div className="relative flex min-h-0 flex-1" inert={!joined || onCall}>
          {phase === 'hello' ? <div className="min-w-0 flex-1" /> : (
          <div className={`layout-in flex min-w-0 flex-1 ${side ? 'my-2 overflow-hidden rounded-[10px] border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]' : ''}`}>
          <Workspace
            files={files}
            active={active}
            setActive={setActive}
            onEdit={(name, value) => {
              lastActivity.current = Date.now()
              // Code changed before the tests have been run once: allowed, and said once.
              if (!run && !running && !editWarned.current && files.some((f) => f.name === name && !f.readOnly && f.language === 'javascript' && f.value !== value)) ((editWarned.current = true), offPath('edit-early'))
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
            running={!!running}
            locked={locked}
            canRun={canRun}
            showFiles={side ? filesShown : !narrow && (roomy || !change)}
            filesHost={side ? filesHost : undefined}
            installed={installed}
            devRunning={devRunning}
            onAction={(k) => (k === 'install' ? setInstalled(true) : k === 'dev' ? setDevRunning(true) : setCommitted(true))}
            script={script}
            hand={hand}
            reveal={reveal}
            // While Ivy's words are a subtitle, "Got it" is under her line there, not under the part of the README.
            brief={brief && { sections: brief.sections, onConfirm: brief.ask && chatIn ? () => briefGo.current?.() : undefined }}
            progress={side ? undefined : progress}
            progressFolded={mapFolded}
            onFilesPane={setFilesOpen}
            onOffPath={(slip) => offPath(slip.kind)}
            guard={guard && !guardShut && <GuardStrip guard={guard} onAction={() => backOnPath(guard)} onClose={() => setGuardShut(true)} />}
            guardBell={guard && <GuardBell guard={guard} shut={guardShut} onOpen={() => setGuardShut(false)} />}
          />
          </div>
          )}
          {/* On the right: the channel with Ivy: header, the thread, Progress, the call's two tiles, the controls. */}
          {/* The chat is not there until Ivy brings it in: before that the workspace has the whole width. The
              column is also there, without the chat, while the candidate keeps their picture in the corner:
              the picture is a tile at its foot, and the workspace gives it the room, so it covers nothing. */}
          {(chatUp || pinned) && phase !== 'hello' && (
            <aside data-chat={chatUp ? 'in' : 'out'} data-shell-chat={side ? '' : undefined} className={side ? `m-2 flex w-[320px] shrink-0 flex-col gap-2 max-[1200px]:w-[280px] ${chatUp ? 'chat-pane-in' : ''}` : `flex w-[328px] shrink-0 flex-col border-l max-[1000px]:w-[300px] ${chatUp ? 'chat-pane-in border-[var(--tsr-border-subtle)]' : 'border-transparent'}`}>
              {/* Coding 3 (v289, Aswin: "move the progress to below chat component"): the chat is a card, and Progress a
                  card of its own under it, open or folded, the files having the left column to themselves. */}
              {chatCard(
                <>
              {chatUp ? (
                <>
              {/* The Chat Header: the spark and her name. It is the chat with Ivy and
                  nothing else (Progress is on the left, Leave is in the bar at the top). */}
              <ChatHeader
                title={agent}
                height={WORKSPACE_STRIP}
                className={fr('call')}
                actions={
                  // Coding 3 (v284, Aswin: "replace chat history button with submit button and add timer to its
                  // left"): the time and Submit at the top of the chat; the history clock is after Send.
                  side ? (
                    started && (
                      <span data-chat-go className="flex items-center gap-3 pr-1">
                        <TimeLeft used={elapsed} total={sessionSeconds} compact />
                        {submitButton}
                      </span>
                    )
                  ) : (
                    VOICE_CHAT && historyButton
                  )
                }
              />

              {/* The project map lives under the files, in the bottom half of that pane. Only when the files pane is
                  not on screen (hidden, or a narrow window) does it come here, on top of the thread. */}
              {/* Not in Coding 3: folding its column folds Progress away with the files (v288, Aswin: "don't move the
                  progress in chat when left side panel is collapsed"). */}
              {!filesOpen && !side && <div className="flex max-h-[46%] shrink-0 flex-col border-b border-[var(--tsr-border-subtle)]">{progress}</div>}

              {/* Coding 2 (v240): the conversation version's voice panel in place of the thread and the composer. */}
              {VOICE_CHAT ? (
                <VoicePanel
                  history={historyOpen ? threadEl : undefined}
                  // Orange while she speaks or is about to answer; blue the moment she is done, as the candidate's
                  // microphone (v243: "the orb is not pulsating or turning blue for candidate to respond").
                  turn={(saying && !paused) || sampling || replying || owed ? 'ivy' : 'you'}
                  speaking={(!!saying && !paused) || !!sampling}
                  line={saying || caption ? <Spoken text={saying || caption} upto={caption.length} /> : lines.filter((l) => l.who === 'ivy').pop()?.text ?? ''}
                  onSend={sendTyped}
                  placeholder={replying ? 'Answering' : ivy === 'listening' ? 'Say it, or type your answer' : canDictate && !demo ? 'Talk, or type' : 'Ask anything'}
                  waiting={replying}
                  hearing={hearing}
                  status={<TurnStatus turn={turnNow} />}
                  before={side ? historyButton : undefined}
                  tight={side}
                  orbSize={side ? 140 : undefined}
                />
              ) : (
                <>
              {threadEl}

              {/* The composer, at the foot of the pane under a hairline: what the candidate types goes to Ivy, as an
                  answer when she is waiting for one, as a question any other time. Nothing in it stops her: while she
                  says a line the microphone is off, and what is typed then is answered when the line ends. */}
              <div data-chat-foot className="shrink-0 border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">
                <ChatInput
                  onSend={sendTyped}
                  placeholder={replying ? 'Answering' : ivy === 'listening' ? 'Say it, or type your answer' : canDictate && !demo ? 'Talk, or type' : 'Ask anything'}
                  waiting={replying}
                  speaking={(!!saying && !paused) || !!sampling}
                  hearing={hearing}
                  // That she hears the candidate is the orb in the input's corner, blue and moving with their voice
                  // (v236). Beside it, whose turn it is in words (v248, Mani: "show some statuses").
                  status={<TurnStatus turn={turnNow} />}
                />
              </div>

                </>
              )}
                </>
              ) : (
                <div className="min-h-0 flex-1" />
              )}
              {/* The candidate's own picture, kept in the corner with its controls: pressed out of the top bar, and
                  put back by the button at the end of its controls or by the mark it left in the bar. */}
              {pinned && (
                <div className="shrink-0">
                  <SelfCard controls={callControls} notice={callNotice} recording={started}>
                    <VideoTile on={!!selfView} name={CANDIDATE.name} mic={micOn ? 'on' : 'off'} initials={CANDIDATE.initials} avatarPx={64} data-spot="self" className="aspect-[284/172] w-full">
                      <SelfVideo stream={selfView} />
                    </VideoTile>
                  </SelfCard>
                </div>
              )}
                </>,
              )}
              {side && progress && <div data-side-progress className="flex max-h-[45%] min-h-0 shrink-0 flex-col overflow-hidden rounded-[10px] border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">{progress}</div>}
            </aside>
          )}
          {/* Before the chat is in, Ivy's words are a subtitle across the foot of the workspace, in the same large
              type as on her own screen: the line she is on whole from her first word, the word she is on marked.
              Under it, what she is waiting for, or the candidate's words as she hears them. */}
          {/* Not while the set-up is still up: a link that jumps ahead (`?at=`) starts in the workspace's phase with
              the set-up over it, and her band, with her mark and no words yet, lay over the set-up's Continue. */}
          {phase === 'coding' && !chatIn && joined && (
            // It sits at the foot, and goes to the top for the one stop that is about the foot (the bar with Run
            // tests and Submit), so it never covers what she is pointing at.
            <div data-subtitle={paused ? 'quiet' : ivy} data-subtitle-at={spot === 'run' ? 'top' : 'bottom'} className={`subtitle pointer-events-none absolute left-0 z-[45] ${pinned ? 'right-[328px] max-[1000px]:right-[300px]' : 'right-0'} ${spot === 'run' ? 'is-top top-0' : 'bottom-0'}`}>
              {/* At the foot, her line keeps clear of the walkthrough's widget in the left corner: on a window too
                  narrow for both, the line starts to the right of it. */}
              <div className={`mx-auto flex max-w-[880px] items-start gap-4 px-10 ${spot === 'run' ? 'pb-24 pt-7' : 'pb-7 pt-24'}`} style={walking && spot !== 'run' ? { paddingLeft: 'max(2.5rem, calc(230px - (100vw - 880px) / 2))' } : undefined}>
                {/* Ivy beside her line (v235: "use the 32px orb here"), as the set-up's and the room's: orange while
                    she speaks, blue while she listens. As tall as two lines of her line since v261. */}
                <span className="flex shrink-0">
                  <IvyOrb turn={ivy === 'listening' && !paused ? 'you' : 'ivy'} speaking={ivy === 'speaking' && !paused} size={ORB_TWO_LINES} />
                </span>
                <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
                  <p data-subtitle-line className="setup-line text-[var(--tsr-text-primary)]">
                    {saying ? <Spoken text={saying} upto={caption.length} /> : lines.filter((l) => l.who === 'ivy').pop()?.text}
                  </p>
                  {/* What the candidate can answer: the part of the brief is read. Their words are not shown (v273). */}
                  {brief?.ask && (
                    <span className="pointer-events-auto flex">
                      <TsrButton type="primary" icon="o-check" data-act="got-it" onClick={() => briefGo.current?.()}>
                        Got it
                      </TsrButton>
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
                  </div>
        {/* Set-up, guided by Ivy: sound, microphone and camera, one at a time (consent is given on the landing page). Her first button is the
            gesture browsers need before sound. */}
        {(!joined || onCall) && (
          <Setup
            // The orb look of the conversation version's set-up, for every version (v230).
            orb
            auto={demo}
            control={setupCtl}
            onStep={setSetupStep}
            // Opened past the set-up with the candidate already in (Previous in the flow control, a story): the
            // screen comes up as the set-up leaves it, all three checks done and the camera on. A link that
            // jumps ahead (`?at=`) still starts with the set-up itself.
            start={joined && (start >= 1 || phase !== 'hello') ? { step: 'ready', mic: 'heard', cam: 'on' } : undefined}
            // Before the call starts the corner already has the controls.
            dock={{ controls: callControls, barControls, camOn, micOn, shell: side }}
            call={
              onCall
                ? {
                    line: phase === 'wrap' && !wrapOn ? '' : caption || lines.filter((l) => l.who === 'ivy').pop()?.text || '',
                    full: saying,
                    ivy: paused ? 'quiet' : sampling ? 'speaking' : ivy,
                    you: youSpeak && !paused,
                    voice: voice || heard,
                    state: ivy === 'listening' && !voice && !heard ? (camHold ? 'camera' : micOn ? 'listening' : 'muted') : null,
                    stream: selfStream,
                    title: phase === 'wrap' ? (debriefOn ? 'How it went' : 'About your work') : chosen ? 'Getting to know you' : undefined,
                    pane: change ? undefined : phase === 'hello' && ivyOffer ? <IvyPane offer chosen={look.id} onPick={tryIvy} onClose={closeOffer} /> : phase === 'hello' && choices ? <AvatarPane options={choices} chosen={chosen} onPick={tryAvatar} onConfirm={confirmAvatar} camera={camUsable(cam.state) ? <CameraCard cam={cam} onOpen={() => camPress('Draw me from my camera', cam.open)} /> : undefined} view={cam.step !== 'closed' ? <CameraView cam={cam} at={countAt} chosen={chosen === 'photo' ? picture : null} acts={callActs} onConfirm={confirmDrawing} /> : undefined} /> : undefined,
                    camOn,
                    micOn,
                    timer: recording,
                    answer: sendTyped,
                    controls: callControls,
                    barControls,
                  }
                : undefined
            }
            onDone={(id, talk) => {
              if (id) setCamId(id)
              // The conversation of the set-up goes on in the session's chat: the same lines, at the head of the thread.
              setLines((l) => [...talk, ...l])
              setJoined(true)
            }}
          />
        )}
      </div>
      {changePane}

      <Spotlight sel={spot ? `[data-spot="${spot}"]` : pointSel} />
      <IvyPointer at={ivyAt} click={ivyClick} />
      {/* A paste that was stopped: said at the foot of the workspace, over the bar, for a few seconds. */}
      {pasteStop > 0 && (
        <div key={pasteStop} role="status" data-paste-stopped className="tsr-tip pointer-events-none fixed bottom-16 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-2 rounded-lg bg-[var(--tsr-bg-tooltip)] px-3 py-2 t-l1 text-[var(--tsr-text-on-primary)] shadow-lg">
          <Fa name="o-exclamation-circle" size={16} className="shrink-0" />
          Pasting from outside the workspace is off. Copy and paste inside it work.
        </div>
      )}
      {/* The S switch: which way the walkthrough goes. */}
      {switching && !fixedWalk && (
        <div role="dialog" aria-label="Walkthrough" data-walk-switch className="fade-in fixed bottom-16 left-1/2 z-[70] -translate-x-1/2 rounded-xl border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] p-1 shadow-xl">
          <TsrPillTabs label="Walkthrough" tabs={WALKS} value={walk} onChange={pickWalk} />
        </div>
      )}
      {/* A part of the brief on its way to the project map: the group's line, carried from the README to the map. */}
      {fly && (
        <div
          data-fly
          aria-hidden
          className="map-fly pointer-events-none fixed left-0 top-0 z-50 flex h-8 items-center gap-2 rounded-lg border border-[var(--tsr-border-accent-subtle)] bg-[var(--tsr-bg-surface)] px-3 t-p3 shadow-md"
          style={{ width: fly.go ? fly.to.w : fly.from.w, transform: `translate(${fly.go ? fly.to.x : fly.from.x}px, ${fly.go ? fly.to.y : fly.from.y}px)` }}
        >
          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--tsr-interactive-primary)] t-p4 text-[var(--tsr-text-on-primary)]">{fly.n}</span>
          <span className="min-w-0 truncate font-medium">{fly.title}</span>
        </div>
      )}

      {/* The played candidate's pointer, with their name on it, and a ring where they click. */}
      {ptr && (
        <div className="ptr" style={{ transform: `translate(${ptr.x}px, ${ptr.y}px)`, ['--ptr-ms' as string]: `${ptr.ms}ms` }} aria-hidden>
          {ptrClick > 0 && <span key={ptrClick} className="ptr-click absolute -left-3 -top-3 h-6 w-6 rounded-full border-2 border-[var(--tsr-interactive-primary)]" />}
          <svg width="18" height="22" viewBox="0 0 18 22" className="drop-shadow-sm">
            <path d="M1 1v17l4.6-4.2 3 7 2.9-1.3-3-6.8H15L1 1z" fill="var(--tsr-interactive-primary)" stroke="var(--tsr-bg-surface)" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
          <span className="absolute left-4 top-5 whitespace-nowrap rounded bg-[var(--tsr-interactive-primary)] px-1.5 t-p4 font-medium text-[var(--tsr-text-on-primary)]">{CANDIDATE.first}</span>
        </div>
      )}

      {settings && (
        <TsrModal title="Settings" onClose={() => setSettings(false)} width={340}>
          <div className="flex flex-col gap-6 pb-1">
            <DeviceSettings stream={selfStream} micOn={micOn} camId={camId} onCamId={setCamId} />
            {/* 7 (v298): the candidate's own choices. Ivy's voice on or off (her words still show), and the theme. */}
            <div data-choices className="flex flex-col gap-3 border-t border-[var(--tsr-border-subtle)] pt-4">
              <label className="flex cursor-pointer items-center justify-between gap-3 t-p2 text-[var(--tsr-text-primary)]">
                Spoken voice
                <button type="button" role="switch" aria-checked={!muted} data-act="choice-voice" onClick={() => (setMuted(!muted), setMutedState(!muted), track(muted ? 'Voice On' : 'Voice Off'))} className={`t-focus relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150 ${!muted ? 'bg-[var(--tsr-interactive-primary)]' : 'bg-[var(--tsr-border-primary)]'}`}>
                  <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-[var(--tsr-bg-surface)] shadow-sm transition-transform duration-150 ${!muted ? 'translate-x-5' : ''}`} />
                </button>
              </label>
              <div className="flex items-center justify-between gap-3 t-p2 text-[var(--tsr-text-primary)]">
                Theme
                <span role="radiogroup" className="flex rounded-lg bg-[var(--tsr-bg-muted)] p-0.5">
                  {(['Light', 'Dark'] as const).map((m) => (
                    <button key={m} type="button" role="radio" aria-checked={(m === 'Dark') === dark} data-act={`choice-${m.toLowerCase()}`} onClick={() => setTheme(m === 'Dark')} className={`t-l2 h-7 rounded-md px-3 transition-colors duration-150 ${(m === 'Dark') === dark ? 'bg-[var(--tsr-bg-surface)] text-[var(--tsr-text-primary)] shadow-sm' : 'text-[var(--tsr-text-body)]'}`}>
                      {m}
                    </button>
                  ))}
                </span>
              </div>
            </div>
          </div>
        </TsrModal>
      )}

      {confirm && (
        <TsrModal
          title={openTasks.length ? 'Submit with tasks still open?' : 'Submit your work?'}
          onClose={() => setConfirm(false)}
          footer={
            // With tasks open, going back to work is the main action; submitting stays possible.
            openTasks.length ? (
              <>
                <TsrButton data-act="confirm-submit" onClick={() => submit()}>
                  Submit anyway
                </TsrButton>
                <TsrButton type="primary" data-act="keep-working" onClick={() => setConfirm(false)}>
                  Keep working
                </TsrButton>
              </>
            ) : (
              <>
                <TsrButton onClick={() => setConfirm(false)}>Keep working</TsrButton>
                <TsrButton type="primary" data-act="confirm-submit" onClick={() => submit()}>
                  Submit
                </TsrButton>
              </>
            )
          }
        >
          {openTasks.length > 0 && (
            <ul data-open-tasks className="mb-3 flex flex-col gap-1.5">
              {openTasks.map((t) => (
                <li key={t.id} className="flex items-center gap-2 t-p2">
                  <Fa name="o-exclamation-circle" size={16} className="shrink-0 text-[var(--tsr-warning-strong)]" />
                  Task {TASKS.indexOf(t) + 1} · {t.title}
                </li>
              ))}
            </ul>
          )}
          <p className="t-p2 text-[var(--tsr-text-body)]">
            {last ? (last.result.error ? 'The last run did not compile. ' : `${counted(last.result, last.taskAt).filter((t) => t.pass).length} of ${counted(last.result, last.taskAt).length} tests pass, ${TASKS.filter((_t, i) => taskPass(last.result, i)).length} of ${TASKS.length} tasks done. `) : ''}
            This is your answer. After submitting you cannot edit the code.
          </p>
        </TsrModal>
      )}
    </div>
    {barEl}
    </div>
  )
}

// The part of the screen Ivy is talking about, drawn over everything so no pane clips it.
// The list an element scrolls in (the project files, the brief, the chat), if it is in one.
function scrollerOf(el: HTMLElement) {
  for (let p = el.parentElement; p; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) return p
  return null
}
// Something Ivy points at is brought into the open first. A file at the foot of the project files would be half
// under Progress, with the ring over both; so its list scrolls until the file is in the middle of what can be
// seen of the list. Something already in the clear is left where it is, and a whole pane is not something to
// scroll. (The walkthrough's Previous and Next widget went in v216; the presenter's Next moves it on.)
function reveal(el: HTMLElement) {
  const sc = scrollerOf(el)
  if (!sc) return
  const r = el.getBoundingClientRect()
  const s = sc.getBoundingClientRect()
  if (r.height >= s.height) return
  const foot = s.bottom
  const CLEAR = 24
  if (r.top >= s.top + CLEAR && r.bottom <= foot - CLEAR) return
  sc.scrollBy({ top: r.top + r.height / 2 - (s.top + foot) / 2, behavior: 'smooth' })
}

type RingBox = { left: number; top: number; right: number; bottom: number }
export function Spotlight({ sel }: { sel: string | null }) {
  const [box, setBox] = useState<RingBox | null>(null)
  const id = sel
  useEffect(() => {
    if (!id) {
      setBox(null)
      return
    }
    let shown = false
    const measure = () => {
      const el = document.querySelector<HTMLElement>(id)
      if (!el) return setBox(null)
      if (!shown) ((shown = true), reveal(el))
      const r = el.getBoundingClientRect()
      // Only what can be seen of it is ringed: the ring does not run on over whatever is under its list.
      const s = scrollerOf(el)?.getBoundingClientRect()
      const b = s ? { left: r.left, right: r.right, top: Math.max(r.top, s.top), bottom: Math.min(r.bottom, s.bottom) } : { left: r.left, right: r.right, top: r.top, bottom: r.bottom }
      setBox(b.bottom - b.top < 8 ? null : b)
    }
    measure()
    const t = window.setInterval(measure, 250)
    window.addEventListener('resize', measure)
    // The ring keeps to its part while the list under it scrolls.
    document.addEventListener('scroll', measure, true)
    return () => (window.clearInterval(t), window.removeEventListener('resize', measure), document.removeEventListener('scroll', measure, true))
  }, [id])
  if (!id || !box) return null
  // The ring sits 4px outside the part and is itself 4px thick. A part that touches an edge of the window (the
  // editor at the top, the files at the left) would push it off screen, so the ring stays inside the window.
  const EDGE = 4
  const left = Math.max(EDGE, box.left - 4)
  // Nor does it go over the session's top bar: a part right under the bar gets its ring just inside its own top.
  // A part that is in the bar itself (the timer, the candidate's picture, Leave) is ringed where it is.
  const bar = document.querySelector('[data-session-bar]')?.getBoundingClientRect().bottom ?? 0
  const top = box.bottom <= bar ? Math.max(EDGE / 2, box.top - 4) : Math.max(bar + EDGE, box.top - 4)
  const right = Math.min(window.innerWidth - EDGE, box.right + 4)
  const bottom = Math.min(window.innerHeight - EDGE, box.bottom + 4)
  // The ring has no name on it: Ivy's pointer is on the part, and that carries her name.
  return <div className="spot-ring" data-spot-ring={id} style={{ left, top, width: right - left, height: bottom - top }} />
}

// Ivy's pointer. It sits on an element and follows it as the page moves under it (a README that scrolls, a pane
// that opens). On something small it is on its centre; on something large, in the upper middle; on a part of the
// brief (`corner`), in its top right corner, where there are no words to cover. It stays inside the window.
export type IvyAt = { sel: string; ms: number; corner?: boolean; edge?: boolean }
export function IvyPointer({ at, click }: { at: IvyAt | null; click: number }) {
  const name = useAgentName()
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const sel = at?.sel
  const corner = !!at?.corner
  const edge = !!at?.edge
  // Near the foot of the window her name goes over the pointer, not under it, so it stays on screen.
  const [up, setUp] = useState(false)
  useEffect(() => {
    if (!sel) return setPos(null)
    const measure = () => {
      const el = document.querySelector<HTMLElement>(sel)
      if (!el) return
      const r = el.getBoundingClientRect()
      const big = r.width > 260 && r.height > 180
      // Pointing at one small thing (a tab, a button) in answer to "where is it?": the tip is on its right end,
      // so the words on it stay readable.
      const tip = edge && !big
      const x = corner ? r.right - 76 : big ? r.left + r.width * 0.42 : tip ? r.right - 12 : r.left + Math.min(r.width / 2, 160)
      const y = corner ? Math.max(r.top + 10, 56) : big ? r.top + Math.min(r.height * 0.3, 140) : tip ? r.top + Math.min(r.height / 2, 14) : r.top + r.height / 2
      setUp(y > window.innerHeight - 90)
      setPos({ x: Math.max(4, Math.min(window.innerWidth - 64, x)), y: Math.max(4, Math.min(window.innerHeight - 40, y)) })
    }
    measure()
    const t = window.setInterval(measure, 250)
    window.addEventListener('resize', measure)
    document.addEventListener('scroll', measure, true)
    return () => (window.clearInterval(t), window.removeEventListener('resize', measure), document.removeEventListener('scroll', measure, true))
  }, [sel, corner, edge])
  if (!at || !pos) return null
  return (
    <div className="ivy-ptr" data-ivy-ptr={at.sel} style={{ transform: `translate(${pos.x}px, ${pos.y}px)`, ['--ptr-ms' as string]: `${at.ms}ms` }} aria-hidden>
      {click > 0 && <span key={click} data-ivy-click className="ivy-ptr-click" />}
      <svg width="26" height="32" viewBox="0 0 18 22" className="drop-shadow-md">
        <path d="M1 1v17l4.6-4.2 3 7 2.9-1.3-3-6.8H15L1 1z" fill="var(--tsr-ai-purple)" stroke="var(--tsr-bg-surface)" strokeWidth="1.25" strokeLinejoin="round" />
      </svg>
      <span className={`ivy-ptr-tag ${up ? 'is-up' : ''}`}>{name}</span>
    </div>
  )
}

// 6 (v298): a kind ending. What went well, from what the candidate did; what happens next; and Ivy says it, once.
export function Done({ run, used, avatar, avatarName }: { run: RunResult | null; used: number; avatar?: ReactNode; avatarName?: string }) {
  const pass = run && !run.error ? run.tests.filter((t) => t.pass).length : 0
  const solved = run && !run.error ? TASKS.filter((_t, i) => taskPass(run, i)) : []
  const mins = Math.max(1, Math.round(used / 60))
  const well = [
    ...solved.map((t) => `Solved ${t.title.toLowerCase()}`),
    run ? (run.error ? 'You ran the tests and read what they said' : `${pass} of ${run.tests.length} tests pass`) : 'You set the project up and found your way around it',
    `You kept at it for ${mins} minute${mins === 1 ? '' : 's'}`,
  ]
  useEffect(() => {
    const line = `Well done, ${CANDIDATE.first}. ${solved.length ? `You solved ${solved.length} of ${TASKS.length} tasks. ` : ''}The ${COMPANY} team will be in touch within three working days. Thank you for your time.`
    void speak(line)
    return () => stopSpeaking()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className="flex min-h-full items-center justify-center bg-[var(--tsr-bg-muted)] p-8">
      <div data-done className="w-full max-w-[520px] rounded-2xl border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] p-10">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="relative mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--tsr-success-surface)] text-[var(--tsr-success-strong)]">
            {avatar ? <span className="h-14 w-14 overflow-hidden rounded-full">{avatar}</span> : <Fa name="o-check" size={26} />}
            {avatar && (
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--tsr-bg-surface)] bg-[var(--tsr-success-strong)] text-[var(--tsr-text-on-primary)]">
                <Fa name="o-check" size={12} />
              </span>
            )}
          </span>
          <h1 className="mb-1 t-h2">Well done, {CANDIDATE.first}</h1>
          <p className="t-p2 text-[var(--tsr-text-body)]">{avatarName ? `${avatarName} and you finished the session. ` : ''}Everything is saved for the {COMPANY} team.</p>
        </div>
        <h2 className="mb-2 t-l1 text-[var(--tsr-text-primary)]">What went well</h2>
        <ul data-done-well className="mb-6 flex flex-col gap-2">
          {well.map((w) => (
            <li key={w} className="flex items-start gap-2 t-p2 text-[var(--tsr-text-secondary)]">
              <Fa name="o-check" size={14} className="mt-[3px] shrink-0 text-[var(--tsr-success-strong)]" />
              {w}
            </li>
          ))}
        </ul>
        <h2 className="mb-2 t-l1 text-[var(--tsr-text-primary)]">What happens next</h2>
        <ol data-done-next className="flex flex-col gap-2 t-p2 text-[var(--tsr-text-secondary)]">
          <li>1. The {COMPANY} team reviews your work and the notes from this session.</li>
          <li>2. You hear back within three working days.</li>
          <li>3. You can close this window now.</li>
        </ol>
      </div>
    </div>
  )
}
