import { LIVE } from './mode'

// Which version of the Ivy assessment is shown. The coding session is the first; the others are the same
// assessment shell (the landing page, Ivy's set-up, the top bar, Ivy's chat on the right) round another
// workspace (UX-1341, UX-1344): a conversation with Ivy alone, a whiteboard in Excalidraw, and a spreadsheet.
// The presenter picks one from the dropdown in the strip that opens on v; the choice is kept in this browser and
// in the address (`?kind=`), and the page opens again from the start of that version. The application link has
// no presenter and is always the coding session.
export type Kind = 'coding' | 'coding2' | 'coding3' | 'coding4' | 'conversation' | 'whiteboard' | 'spreadsheet'

export type KindMeta = {
  // In the presenter's dropdown.
  label: string
  // What the assessment is called, on the landing page and in Ivy's welcome.
  role: string
  title: string
  minutes: number
  // Ivy's last line of the set-up: when the recording starts.
  ready: (first: string) => string
}

export const KINDS: Record<Kind, KindMeta> = {
  coding: {
    label: 'Coding',
    role: 'Front-end developer',
    title: 'Front-end developer coding assessment',
    minutes: 60,
    ready: (first) => `You are all set, ${first}. Recording starts after I have shown you the workspace.`,
  },
  // The coding session with the chat column as the conversation version's voice panel: Ivy's orb and a two-line
  // caption, no history, typing behind a button (v240).
  coding2: {
    label: 'Coding 2',
    role: 'Front-end developer',
    title: 'Front-end developer coding assessment',
    minutes: 60,
    ready: (first) => `You are all set, ${first}. Recording starts after I have shown you the workspace.`,
  },
  // The coding session in the Secure Browser's shell (v277, from the V8 Secure Browser design, Browser shell): no
  // top bar; a column on the left with Ivy, the time, Submit, Files and Progress, help and the camera; the work in a
  // card in the middle; the chat with Ivy in a column on the right. Nothing collapses.
  coding3: {
    label: 'Coding 3',
    role: 'Front-end developer',
    title: 'Front-end developer coding assessment',
    minutes: 60,
    ready: (first) => `You are all set, ${first}. Recording starts after I have shown you the workspace.`,
  },
  // Coding 3 with Ivy as a Tavus video of another face (v303, Aswin: "heres the face id from tavus - r6aee61efd1c,
  // apply it for ivy in coding 4"). Always the video look.
  coding4: {
    label: 'Coding 4',
    role: 'Front-end developer',
    title: 'Front-end developer coding assessment',
    minutes: 60,
    ready: (first) => `You are all set, ${first}. Recording starts after I have shown you the workspace.`,
  },
  conversation: {
    label: 'Conversation only',
    role: 'Front-end developer',
    title: 'Front-end developer interview',
    minutes: 30,
    ready: (first) => `You are all set, ${first}. Recording starts when the interview begins.`,
  },
  whiteboard: {
    label: 'Whiteboard',
    role: 'Front-end developer',
    title: 'Front-end developer whiteboard round',
    minutes: 45,
    ready: (first) => `You are all set, ${first}. Recording starts after I have shown you the whiteboard.`,
  },
  spreadsheet: {
    label: 'Spreadsheet',
    role: 'Data analyst',
    title: 'Data analyst spreadsheet assessment',
    minutes: 40,
    ready: (first) => `You are all set, ${first}. Recording starts after I have shown you the spreadsheet.`,
  },
}

export const KIND_ORDER: Kind[] = ['coding', 'coding2', 'coding3', 'coding4', 'conversation', 'whiteboard', 'spreadsheet']
const KEY = 'ivy-kind'
const isKind = (v: string | null): v is Kind => !!v && v in KINDS

function readKind(): Kind {
  if (LIVE) return 'coding'
  const asked = new URLSearchParams(window.location.search).get('kind')
  if (isKind(asked)) return asked
  try {
    const kept = window.localStorage.getItem(KEY)
    if (isKind(kept)) return kept
  } catch {
    // Storage refused (a private window): the address decides, else coding.
  }
  return 'coding'
}

export const KIND: Kind = readKind()
export const META = KINDS[KIND]
// The Secure Browser shell (v277): Coding 3, and Coding 4 in it (v303).
export const SHELL = KIND === 'coding3' || KIND === 'coding4'
// The Tavus face Ivy wears, by id, when it is not the stock one (v303: Coding 4's). The server takes only ids it knows.
export const TAVUS_FACE: string | null = KIND === 'coding4' ? 'r6aee61efd1c' : null

// How Ivy is drawn (v254, Mani on 1 Dec: test the ball against an avatar "with some animations"): the orb, or an
// animated avatar of her. One look for the whole session, wherever she shows. The application has the orb.
// v255: 'video', Ivy as a live Tavus video (the realistic level of the three Mani named).
// (v262's 'vrm' and v263's 'portrait' looks were deleted in v265; an old link with either opens the orb.)
export type Look = 'orb' | 'avatar' | 'video'
const LOOK_KEY = 'ivy-look'
function readLook(): Look {
  if (LIVE) return 'orb'
  if (KIND === 'coding4') return 'video'
  const asked = new URLSearchParams(window.location.search).get('look')
  // An old link or kept choice of the drawn avatar now opens the Tavus one (v256).
  if (asked === 'avatar') return 'video'
  if (asked === 'orb' || asked === 'video') return asked
  try {
    const kept = window.localStorage.getItem(LOOK_KEY)
    if (kept === 'avatar') return 'video'
    if (kept === 'orb' || kept === 'video') return kept
  } catch {
    // A private window may refuse storage.
  }
  return 'orb'
}
export const LOOK: Look = readLook()

// The presenter's list of versions (v254: "remove the whiteboard and spreadsheet version from presenter toggle and
// add versions coding with orb, coding with avatar, coding 2 with orb and coding 2 with avatar"). The whiteboard and
// spreadsheet versions are still there behind ?kind=, but not in the list.
export type Version = { kind: Kind; look: Look; label: string }
// v264-v265 ("remove versions with 3d", then "yes delete them"): no 3D versions; their code and files are gone.
export const VERSIONS: Version[] = [
  { kind: 'coding', look: 'orb', label: 'Coding with orb' },
  // v256 ("use tavus avatar", then "replace the drawn avatar"): the avatar is Tavus's live video of Ivy; the drawn
  // face only stands in until her picture arrives. There is no separate video entry any more.
  { kind: 'coding', look: 'video', label: 'Coding with avatar' },
  { kind: 'coding2', look: 'orb', label: 'Coding 2 with orb' },
  { kind: 'coding2', look: 'video', label: 'Coding 2 with avatar' },
  // v277 ("build it in new version and add the version in presenter toggle dropdown"): the Secure Browser shell.
  { kind: 'coding3', look: 'orb', label: 'Coding 3 with orb' },
  { kind: 'coding3', look: 'video', label: 'Coding 3 with avatar' },
  { kind: 'coding4', look: 'video', label: 'Coding 4 with avatar' },
  { kind: 'conversation', look: 'orb', label: 'Conversation only' },
]
export const VERSION_NOW: Version | undefined = VERSIONS.find((v) => v.kind === KIND && (v.look === LOOK || KIND === 'conversation'))

// The presenter's strip stays open across the switch (the page opens again).
const OPEN_KEY = 'ivy-presenter-open'
function presenterWasOpen() {
  try {
    const was = window.sessionStorage.getItem(OPEN_KEY) === '1'
    window.sessionStorage.removeItem(OPEN_KEY)
    return was
  } catch {
    return false
  }
}
export const PRESENTER_OPEN = presenterWasOpen()

// Another version: kept, put in the address, and the page opened again at the start of that version (its
// landing page). Shortcuts in the address (`?at=`, `?demo`) are dropped: they belong to the coding session.
export function switchKind(k: Kind, look: Look = LOOK) {
  try {
    window.localStorage.setItem(KEY, k)
    window.localStorage.setItem(LOOK_KEY, look)
    window.sessionStorage.setItem(OPEN_KEY, '1')
  } catch {
    // The address carries it.
  }
  const url = new URL(window.location.href)
  url.search = ''
  url.searchParams.set('kind', k)
  url.searchParams.set('look', look)
  window.location.assign(url.toString())
}
