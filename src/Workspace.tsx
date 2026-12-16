import { createPortal } from 'react-dom'
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as RKeyboardEvent, type ReactNode } from 'react'
import type { BoardElements } from './alt/Board'
import Editor, { DiffEditor, type OnMount } from '@monaco-editor/react'
import { Fa, TsrButton, TsrPillTabs, type FaName } from './tessera'
import { CompanyMark } from './Brand'
import { Preview, rememberIfItBuilds } from './Preview'
import { CANDIDATE, COMPANY, STARTER, langOf, type File, type RunResult } from './task'
import { compile } from './sandbox'
import { Markdown, OpenFile, ProjectFiles } from './Markdown'
import { ago, changes as gitChanges, diffLines, diffStat, makeCommit, snapshotOf, unified, type Commit } from './git'

// One entry in the history of the code: who changed what, and when.
type Hist = { id: number; who: 'ivy' | 'you'; kind: 'setup' | 'edit' | 'create' | 'delete' | 'rename' | 'commit'; name: string; to?: string; before?: string; after?: string; note?: string; at: number }

// Tabs that are not files. Terminals are numbered; a diff tab shows one file against HEAD; a new tab is the
// launcher page, as in Replit.
export const PREVIEW = 'preview'
export const TERMINAL = 'terminal:1'
// The read-only test console: Run tests opens it, and Session supplies what it shows.
export const TESTS = 'tests'
// The whiteboard as a tab of the workspace (v253, Mani on 1 Dec: "whiteboard is also a tab ... it's all the same
// editor, same stack"): Excalidraw, opened from the brief, the new tab page, or the tab strip.
export const WHITEBOARD = 'whiteboard'
// The code editor's loader puts an AMD `define` on the page; one of Excalidraw's libraries (es6-promise-pool) then
// registers itself with it instead of exporting, and the board throws "is not a constructor". It is taken off the
// page while the board's code loads, and put back.
const Board = lazy(async () => {
  const w = window as unknown as { define?: unknown }
  const amd = w.define
  w.define = undefined
  try {
    return await import('./alt/Board')
  } finally {
    w.define = amd
  }
})
const PROBLEMS = 'problems'
const isTerminal = (t: string) => t.startsWith('terminal:')
const isDiff = (t: string) => t.startsWith('diff:')
const isNew = (t: string) => t.startsWith('new:')
// A tool tab can be open more than once: the second Preview is 'preview#2'. `kindOf` is the tool, `nthOf` which copy.
const kindOf = (t: string) => t.split('#')[0]
const nthOf = (t: string) => Number(t.split('#')[1] ?? 1)

type Pane = 'files' | 'search' | 'outline' | 'changes'
type Editor_ = Parameters<OnMount>[0]
type Monaco_ = Parameters<OnMount>[1]
type Menu = { x: number; y: number; file?: File; folder?: string }
type Creating = { kind: 'file' | 'folder'; parent: string }

type Props = {
  files: File[]
  active: string
  setActive: (name: string) => void
  onEdit: (name: string, value: string) => void
  onFiles: (update: (fs: File[]) => File[]) => void
  onEvent?: (text: string, tone: 'ok' | 'warn') => void
  run: RunResult | null
  onRun: () => unknown
  // The Tests tab's content; the workspace only gives it a tab.
  testsPane: ReactNode
  // Run tests is at the right end of the tab strip; Submit is in the session's top bar, over the workspace, where
  // Leave was (v274, Mani on 3 Dec: one way out, and no bar along the bottom wasting space).
  running: boolean
  locked: boolean
  canRun: boolean
  showFiles: boolean
  // From scratch: nothing is installed and the app is not running until the candidate does it.
  installed: boolean
  devRunning: boolean
  onAction: (kind: 'install' | 'dev' | 'commit') => void
  // The demo drives the terminal through this.
  script?: { current: ((cmd: string) => void) | null }
  // The played candidate's hands: where they are in the editor, and what they type in the terminal.
  hand?: { current: Hand | null }
  // The walkthrough starts empty: a part is on screen only once Ivy has brought it in. null means everything.
  reveal?: Set<string> | null
  // Who is writing the code right now, for the history: the candidate unless the session says Ivy.
  author?: 'ivy' | 'you'
  // The candidate did something that is not the next thing on the path; the session decides what to show and say.
  onOffPath?: (slip: Slip) => void
  // What the session shows for it: a strip across the top of the open pane. `guardBell` is its place in the
  // status row, for bringing a closed strip back.
  guard?: ReactNode
  guardBell?: ReactNode
  // The walkthrough of the brief: the README sections in focus, and how the candidate says they have read them.
  brief?: { sections: string[]; onConfirm?: () => void } | null
  // Progress: the project map. It takes the bottom half of the files pane, under whichever of its views is open.
  // `onFilesPane` says whether that pane is on screen, so the session can show the map elsewhere when it is not.
  progress?: ReactNode
  // Progress folded down to its one grey line: the files then take the rest of the pane.
  progressFolded?: boolean
  onFilesPane?: (open: boolean) => void
  // Coding 3 (v277): the files pane, with Progress under it, is drawn in this element (the column on the left of
  // the Secure Browser shell) instead of beside the editor, and it cannot be hidden there.
  filesHost?: HTMLElement | null
}

// A step off the path. `unknown` is a command the project does not have (with the closest one that it does, if
// any); the `needs-` kinds are an action that wants an earlier step done first.
export type Slip = { kind: 'unknown' | 'needs-install' | 'needs-dev'; from: 'terminal' | 'run'; cmd?: string; suggest?: string }

// The commands a candidate is likely to mean, for "did you mean" after a typing slip.
const KNOWN = ['npm install', 'npm run dev', 'npm test', 'npm run test:run', 'npm start', 'git status', 'git diff', 'git add .', 'git log', 'git commit -m', 'ls', 'cat', 'pwd', 'clear', 'help']
// Letters to change to get from one text to the other.
const distance = (a: string, b: string) => {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = keep
    }
  }
  return row[b.length]
}
const closest = (cmd: string): string | undefined => {
  const best = KNOWN.map((k) => ({ k, d: distance(cmd.toLowerCase(), k) })).sort((x, y) => x.d - y.d)[0]
  return best && best.d > 0 && best.d <= Math.max(2, Math.floor(best.k.length / 3)) ? best.k : undefined
}

// What the flow control uses to show the candidate at work without taking the keyboard focus: `mark` shows a
// caret at `to` in a file, with the text from `from` to `to` selected, scrolls it into view and returns where
// that is on screen; `typeCmd` puts text on the prompt of Terminal 1.
export type Hand = { mark: (name: string, from: number, to: number) => { x: number; y: number } | null; clear: () => void; typeCmd: (text: string) => void }

const STARTER_NAMES = new Set(STARTER.map((f) => f.name))
const STARTER_VALUE = new Map(STARTER.map((f) => [f.name, f.value]))
// Who wrote each line of a file as it stands: the lines that came with the project are Ivy's, the lines that are
// new or changed since are the candidate's. One entry per line, in order.
const authors = (name: string, value: string): ('ivy' | 'you')[] => {
  const given = STARTER_VALUE.get(name)
  if (given === undefined) return value.split('\n').map(() => 'you')
  return diffLines(given, value).filter((l) => l.kind !== '-').map((l) => (l.kind === '+' ? 'you' : 'ivy'))
}
const KIND = (name: string): { icon: FaName; color: string; tag: string } =>
  name.endsWith('.md') ? { icon: 'o-document-text', color: 'var(--tsr-blue-text)', tag: 'MD' } : name.endsWith('.json') ? { icon: 'o-code-bracket', color: 'var(--tsr-amber-text)', tag: '{}' } : /\.test\.jsx?$/.test(name) ? { icon: 'o-check-circle', color: 'var(--tsr-red-text)', tag: 'TEST' } : name.endsWith('.jsx') ? { icon: 'o-code-bracket', color: 'var(--tsr-purple-text)', tag: 'JSX' } : name.endsWith('.html') ? { icon: 'o-code-bracket', color: 'var(--tsr-amber-text)', tag: '<>' } : name.endsWith('.test.js') ? { icon: 'o-check-circle', color: 'var(--tsr-red-text)', tag: 'JS' } : name.endsWith('.css') ? { icon: 'o-code-bracket', color: 'var(--tsr-purple-text)', tag: 'CSS' } : { icon: 'o-code-bracket', color: 'var(--tsr-yellow-text)', tag: 'JS' }
const base = (name: string) => name.split('/').pop() ?? name
const label = (t: string, files: File[]) => (t === WHITEBOARD ? 'Whiteboard' : kindOf(t) === PREVIEW ? `Preview${nthOf(t) > 1 ? ` ${nthOf(t)}` : ''}` : t === TESTS ? 'Tests' : kindOf(t) === PROBLEMS ? `Problems${nthOf(t) > 1 ? ` ${nthOf(t)}` : ''}` : isTerminal(t) ? `Terminal ${t.split(':')[1]}` : isDiff(t) ? `${base(t.slice(5))} (changes)` : isNew(t) ? 'New tab' : files.some((f) => f.name === t) ? base(t) : t)
const size = (s: string) => {
  const b = new TextEncoder().encode(s).length
  return b < 1024 ? `${b} B` : `${(b / 1024).toFixed(1)} KB`
}
const PROMPT = { user: 'node', path: '/workspace', branch: 'develop' }
const TUNNEL = 'https://5173-ivy-task.tunnel.crucible.dev'
const VALID_NAME = /^[A-Za-z0-9_.-]+\.(js|jsx|md|json|css|txt)$/
// Monaco takes literal colours, so the theme is read from the Tessera tokens when the editor mounts.
// A production build shortens colours (#ffffff becomes #fff) and the editor only takes six digits, so every token
// is brought to #rrggbb here, whatever form it comes in.
const six = (c: string) => {
  const v = c.trim()
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(v)
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toLowerCase()
  if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase()
  if (/^#[0-9a-f]{8}$/i.test(v)) return v.slice(0, 7).toLowerCase()
  // Anything else (rgb(), a colour name): let the browser resolve it.
  const probe = document.createElement('span')
  probe.style.color = v
  document.body.appendChild(probe)
  const m = /rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/.exec(getComputedStyle(probe).color)
  probe.remove()
  return m ? `#${[m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, '0')).join('')}` : '#000000'
}
const tok = (name: string) => six(getComputedStyle(document.documentElement).getPropertyValue(name))
const hex = (name: string) => tok(name).replace('#', '')
const monacoTheme = () => ({
  base: (document.documentElement.matches('.dark, [data-theme="dark"]') ? 'vs-dark' : 'vs') as 'vs' | 'vs-dark',
  inherit: true,
  rules: [
    { token: 'comment', foreground: hex('--tsr-text-subtle') },
    { token: 'keyword', foreground: hex('--tsr-interactive-primary') },
    { token: 'string', foreground: hex('--tsr-success-strong') },
    { token: 'number', foreground: hex('--tsr-warning-strong') },
    { token: 'keyword.md', foreground: hex('--tsr-warning-strong'), fontStyle: 'bold' },
    { token: 'string.md', foreground: hex('--tsr-interactive-primary') },
  ],
  colors: {
    'editor.background': tok('--tsr-bg-surface'),
    'editor.lineHighlightBackground': tok('--tsr-bg-muted'),
    'editorLineNumber.foreground': tok('--tsr-text-subtle'),
    'editorLineNumber.activeForeground': tok('--tsr-text-primary'),
    'editor.selectionBackground': tok('--tsr-bg-accent-elevated'),
    'editorIndentGuide.background1': tok('--tsr-bg-elevated'),
    'scrollbarSlider.background': tok('--tsr-border-primary'),
  },
})
const MONO = "'Roboto Mono', ui-monospace, Menlo, Consolas, monospace"

// Symbols in a file for the outline and the breadcrumb: headings in markdown, functions and consts in JavaScript.
const symbols = (f: File): { line: number; name: string; depth: number }[] => {
  const out: { line: number; name: string; depth: number }[] = []
  f.value.split('\n').forEach((l, i) => {
    if (f.language === 'markdown') {
      const m = /^(#{1,3})\s+(.+)/.exec(l)
      if (m) out.push({ line: i + 1, name: m[2], depth: m[1].length - 1 })
    } else {
      const m = /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)|^\s*(?:export\s+)?(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=/.exec(l)
      if (m) out.push({ line: i + 1, name: m[1] ?? m[2], depth: l.startsWith(' ') ? 1 : 0 })
    }
  })
  return out
}

// Parse errors in the candidate's JavaScript and JSX, found by compiling each file the way the sandbox does.
const problemsOf = (files: File[]): { name: string; message: string }[] => {
  const out: { name: string; message: string }[] = []
  for (const f of files) {
    if (f.language !== 'javascript') continue
    try {
      compile(f.name, f.value)
    } catch (e) {
      out.push({ name: f.name, message: (e instanceof Error ? e.message : String(e)).replace(`${f.name}: `, '') })
    }
  }
  return out
}

// The exercise in the shape of Crucible's sandbox, working end to end: tabs, split view, a new tab launcher,
// files with folders, create, rename and delete, search, outline, problems, git with staging, commits and diffs,
// numbered terminals with a shell, and the preview with reload, phone width and a window of its own.
export function Workspace({ files, active, setActive, onEdit, onFiles, onEvent, run, onRun, testsPane, running, locked, canRun, showFiles, installed, devRunning, onAction, script, hand, reveal: parts, author = 'you', onOffPath, guard, guardBell, brief, progress, progressFolded = false, onFilesPane, filesHost }: Props) {
  const has = (part: string) => !parts || parts.has(part)
  // Walkthrough focus: fr keeps the part's frame and blurs what is inside it; rv blurs the whole element. Parts:
  // 'editor' (the open file, sharp from the start), 'tabs' (the other tabs and the tab tools), 'files', 'actions'.
  const fr = (part: string) => (parts ? `part ${parts.has(part) ? '' : 'part-off'}` : '')
  const rv = (part: string) => `part-rv ${has(part) ? '' : 'part-rv-off'}`
  const [tabs, setTabs] = useState<string[]>([TERMINAL, 'README.md', 'src/App.jsx', PREVIEW, TESTS, WHITEBOARD])
  // What is drawn on the whiteboard tab, kept here so it survives the tab being closed (v253).
  const boardEls = useRef<BoardElements | undefined>(undefined)
  const [side, setSide] = useState<string | null>(null)
  const [pane, setPane] = useState<Pane>('files')
  const [sidebar, setSidebar] = useState(true)
  useEffect(() => {
    onFilesPane?.(sidebar && showFiles)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sidebar, showFiles])
  const [folders, setFolders] = useState<string[]>([])
  // The help folder starts closed: it is there when needed and keeps the project's own files in view.
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set(['help']))
  const [creating, setCreating] = useState<Creating | null>(null)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [menu, setMenu] = useState<Menu | null>(null)
  const [quick, setQuick] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [wrap, setWrap] = useState(false)
  const [pos, setPos] = useState({ line: 1, col: 1 })
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const [flash, setFlash] = useState(false)
  // Markdown files open rendered; the ones in this set show their source.
  const [mdSource, setMdSource] = useState<Set<string>>(new Set())
  const [previewKey, setPreviewKey] = useState(0)
  // What follows the preview address: the README asks the candidate to try ?fail=1.
  const [previewDraft, setPreviewDraft] = useState('')
  const [previewSearch, setPreviewSearch] = useState('')
  const [phone, setPhone] = useState(false)
  const [newCount, setNewCount] = useState(0)
  const [more, setMore] = useState(false)
  // The symbol list in an editor's breadcrumb: which tab has it open.
  const [symOpen, setSymOpen] = useState<string | null>(null)
  // Git
  const [commits, setCommits] = useState<Commit[]>(() => [makeCommit('Initial Bookshelf assessment starter', snapshotOf(STARTER))])
  const [staged, setStaged] = useState<Set<string>>(new Set())
  const [commitMsg, setCommitMsg] = useState('')
  // History: every change to the code, in order, with who made it. The project as it came is Ivy's; what is typed
  // in the editor is the candidate's unless the session says Ivy is the one writing. Keystrokes in one file within
  // five seconds of each other count as one edit.
  const [history, setHistory] = useState<Hist[]>(() => [{ id: 0, who: 'ivy', kind: 'setup', name: '', note: `${STARTER.length} files`, at: Date.now() }])
  const [changesView, setChangesView] = useState<'changes' | 'history'>('changes')
  const histPrev = useRef<Map<string, string>>(new Map(files.map((f) => [f.name, f.value])))
  const histId = useRef(1)
  const authorRef = useRef(author)
  authorRef.current = author
  useEffect(() => {
    const prev = histPrev.current
    const now = new Map(files.map((f) => [f.name, f.value]))
    histPrev.current = now
    const added = [...now.keys()].filter((n) => !prev.has(n))
    const removed = [...prev.keys()].filter((n) => !now.has(n))
    const edited = [...now.keys()].filter((n) => prev.has(n) && prev.get(n) !== now.get(n))
    if (!added.length && !removed.length && !edited.length) return
    const who = authorRef.current
    const at = Date.now()
    const fresh: Hist[] = []
    if (added.length === 1 && removed.length === 1 && prev.get(removed[0]) === now.get(added[0])) fresh.push({ id: histId.current++, who, at, kind: 'rename', name: removed[0], to: added[0] })
    else {
      for (const n of added) fresh.push({ id: histId.current++, who, at, kind: 'create', name: n })
      for (const n of removed) fresh.push({ id: histId.current++, who, at, kind: 'delete', name: n })
    }
    const edits = edited.map((n) => ({ id: histId.current++, who, at, kind: 'edit' as const, name: n, before: prev.get(n), after: now.get(n) }))
    setHistory((h) => {
      let out = [...h, ...fresh]
      for (const e of edits) {
        const last = out[out.length - 1]
        if (last && last.kind === 'edit' && last.name === e.name && last.who === who && at - last.at < 5000) out = [...out.slice(0, -1), { ...last, after: e.after, at }]
        else out = [...out, e]
      }
      return out
    })
  }, [files])
  // Terminals
  const [terms, setTerms] = useState<Record<string, { lines: string[]; history: string[] }>>({ [TERMINAL]: { lines: [], history: [] } })
  const [cmd, setCmd] = useState('')
  const [histAt, setHistAt] = useState(-1)
  const termEnd = useRef<HTMLDivElement>(null)
  const editors = useRef<Map<string, Editor_>>(new Map())
  const [mounted, setMounted] = useState(0)
  // The decoration ids per open file, so each pass replaces the last.
  const authorMarks = useRef<Map<string, string[]>>(new Map())
  const monacoRef = useRef<Monaco_ | null>(null)
  const pending = useRef<{ name: string; line: number } | null>(null)
  const filesRef = useRef(files)
  filesRef.current = files

  const head = commits[commits.length - 1].files
  const changes = useMemo(() => gitChanges(head, files, staged), [head, files, staged])
  const problems = useMemo(() => problemsOf(files), [files])
  const fails = run?.tests.filter((t) => !t.pass).length ?? 0
  const promptLine = `${PROMPT.user} → ${PROMPT.path} (${PROMPT.branch}) $`
  const recent = tabs.filter((t) => files.some((f) => f.name === t)).slice(-5).reverse()
  const activeFile = files.find((f) => f.name === active)

  // Tabs
  const open = useCallback(
    (name: string, replaceNew?: string) => {
      setTabs((t) => {
        if (t.includes(name)) return replaceNew ? t.filter((x) => x !== replaceNew) : t
        if (replaceNew && t.includes(replaceNew)) return t.map((x) => (x === replaceNew ? name : x))
        return [...t, name]
      })
      setActive(name)
    },
    [setActive],
  )
  const close = useCallback(
    (name: string) => {
      setTabs((t) => {
        const next = t.filter((x) => x !== name)
        if (name === active) setActive(next[Math.max(0, t.indexOf(name) - 1)] ?? next[0] ?? 'README.md')
        return next
      })
      if (isTerminal(name)) setTerms((ts) => (Object.keys(ts).length > 1 ? Object.fromEntries(Object.entries(ts).filter(([k]) => k !== name)) : ts))
    },
    [active, setActive],
  )
  // The tab strip: which ends have tabs out of sight, and the open tab kept in view.
  const tabStrip = useRef<HTMLDivElement>(null)
  const [tabMore, setTabMore] = useState({ left: false, right: false })
  const measureTabs = useCallback(() => {
    const el = tabStrip.current
    if (!el) return
    const left = el.scrollLeft > 4
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
    setTabMore((m) => (m.left === left && m.right === right ? m : { left, right }))
  }, [])
  useEffect(() => {
    const el = tabStrip.current
    if (!el) return
    el.querySelector<HTMLElement>(`[data-act="tab:${CSS.escape(active)}"]`)?.parentElement?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
    measureTabs()
    const ro = new ResizeObserver(measureTabs)
    ro.observe(el)
    return () => ro.disconnect()
  }, [tabs, active, measureTabs])
  const newTab = () => {
    const id = `new:${newCount + 1}`
    setNewCount((n) => n + 1)
    setQuery('')
    open(id)
  }
  // From the new tab page a tool always opens in a tab of its own: if one is open already, a second copy opens
  // beside it instead of jumping to the first.
  const openNew = (kind: string, replaceNew?: string) => {
    const copies = tabs.filter((t) => kindOf(t) === kind)
    if (!copies.length) return open(kind, replaceNew)
    open(`${kind}#${Math.max(...copies.map(nthOf)) + 1}`, replaceNew)
  }
  const newTerminal = (replaceNew?: string) => {
    const n = Math.max(0, ...Object.keys(terms).map((k) => Number(k.split(':')[1]))) + 1
    const id = `terminal:${n}`
    setTerms((ts) => ({ ...ts, [id]: { lines: [], history: [] } }))
    open(id, replaceNew)
  }
  const reveal = (ed: Editor_, line: number) => {
    pending.current = null
    ed.revealLineInCenter(line)
    ed.setPosition({ lineNumber: line, column: 1 })
    ed.focus()
  }
  // The line is applied by the editor showing the file: at once if it shows it already, else when it mounts with it
  // or moves to it (onMount, onDidChangeModel; v253: the brief's Open landed on line 1).
  const goTo = useCallback(
    (name: string, line: number) => {
      pending.current = { name, line }
      open(name)
      const ed = editors.current.get(name)
      if (ed?.getDomNode()?.isConnected && ed.getModel()?.uri.path.replace(/^\//, '') === name) reveal(ed, line)
    },
    [open],
  )
  // A link in a brief (v253): a tool tab ("tab:whiteboard"), a file at a line ("src/App.jsx#L12"), or a file.
  const openLink = (to: string) => {
    if (to.startsWith('tab:')) {
      const tool = to.slice(4)
      return open(tool === 'whiteboard' ? WHITEBOARD : tool === 'preview' ? PREVIEW : tool === 'tests' ? TESTS : tool === 'terminal' ? TERMINAL : tool)
    }
    const at = /^(.+)#L(\d+)$/.exec(to)
    if (at) return goTo(at[1], Number(at[2]))
    open(to)
  }
  const onMount: OnMount = (ed, m) => {
    monacoRef.current = m
    const name = ed.getModel()?.uri.path.replace(/^\//, '') ?? ''
    editors.current.set(name, ed)
    setMounted((n) => n + 1)
    ed.onDidChangeCursorPosition((e) => setPos({ line: e.position.lineNumber, col: e.position.column }))
    if (pending.current?.name === name) reveal(ed, pending.current.line)
    // One editor shows several files in turn; when it moves to another file it puts back that file's last view, so
    // a pending line is applied once the move is done (v253).
    ed.onDidChangeModel(() => {
      const now = ed.getModel()?.uri.path.replace(/^\//, '') ?? ''
      editors.current.set(now, ed)
      const p = pending.current
      if (p?.name === now) window.requestAnimationFrame(() => reveal(ed, p.line))
    })
  }
  // The editor follows the Tessera mode: when light or dark is switched, the theme is rebuilt from the tokens.
  useEffect(() => {
    const mo = new MutationObserver(() => {
      const m = monacoRef.current
      if (!m) return
      m.editor.defineTheme('tessera', monacoTheme())
      m.editor.setTheme('tessera')
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] })
    return () => mo.disconnect()
  }, [])
  // Parse errors as markers on the model.
  useEffect(() => {
    const m = monacoRef.current
    if (!m) return
    for (const model of m.editor.getModels()) {
      const name = model.uri.path.replace(/^\//, '')
      m.editor.setModelMarkers(model, 'ivy', problems.filter((p) => p.name === name).map((p) => ({ severity: 8, message: p.message, startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: 1 })))
    }
  }, [problems])
  // Autosave note.
  useEffect(() => {
    if (files !== STARTER) setSavedAt(Date.now())
  }, [files])
  // Keyboard: quick open, terminal, search, close tab, save flash.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (!mod) {
        if (e.key === 'Escape') (setQuick(null), setMenu(null), setMore(false))
        return
      }
      if ((e.key === 'p' && !e.shiftKey) || e.key === 'k') (e.preventDefault(), e.stopPropagation(), setQuick(''))
      if (e.key === '`') (e.preventDefault(), open(TERMINAL))
      if (e.key === 'F' || (e.key === 'f' && e.shiftKey)) (e.preventDefault(), setSidebar(true), setPane('search'))
      if (e.key === 'w') (e.preventDefault(), close(active))
      if (e.key === 's') (e.preventDefault(), setFlash(true), window.setTimeout(() => setFlash(false), 900))
    }
    // In the capture phase, so the editor's own Command K chord does not take the key first.
    window.addEventListener('keydown', on, true)
    return () => window.removeEventListener('keydown', on, true)
  }, [active, open, close])
  useEffect(() => {
    termEnd.current?.scrollIntoView({ block: 'end' })
  }, [terms, active])
  // The Preview keeps the last version that built; it is told about every one, also while its tab is closed.
  useEffect(() => {
    const t = window.setTimeout(() => rememberIfItBuilds(files), 400)
    return () => window.clearTimeout(t)
  }, [files])

  // Colour by author in the editor: a purple bar in the gutter for the lines that came with the project (Ivy's),
  // a blue bar and a pale blue line for the ones the candidate wrote or changed.
  useEffect(() => {
    const t = window.setTimeout(() => {
      for (const model of monacoRef.current?.editor.getModels() ?? []) {
        const name = model.uri.path.replace(/^\//, '')
        const f = filesRef.current.find((x) => x.name === name)
        if (!f || f.language === 'markdown') continue
        const marks = authors(name, model.getValue()).map((who, i) => ({
          range: { startLineNumber: i + 1, startColumn: 1, endLineNumber: i + 1, endColumn: 1 },
          options: who === 'you' ? { isWholeLine: true, className: 'by-you-line', linesDecorationsClassName: 'by-you-bar' } : { isWholeLine: true, linesDecorationsClassName: 'by-ivy-bar' },
        }))
        authorMarks.current.set(name, model.deltaDecorations(authorMarks.current.get(name) ?? [], marks))
      }
    }, 60)
    return () => window.clearTimeout(t)
  }, [files, active, side, mounted])

  // Blame, as an IDE shows it: beside the line the cursor is on, who wrote it and when. Lines that came with the
  // project are Ivy's, from the moment it was set up; the candidate's carry the time of the edit that wrote them.
  const blameMarks = useRef<Map<string, string[]>>(new Map())
  useEffect(() => {
    // One editor swaps files in and out, so the file's model is looked up by its path, not through the editor.
    let model
    for (const m of monacoRef.current?.editor.getModels() ?? []) if (m.uri.path.replace(/^\//, '') === active) model = m
    const f = filesRef.current.find((x) => x.name === active)
    if (!model || !f || f.language === 'markdown') return
    const line = Math.min(pos.line, model.getLineCount())
    const who = authors(active, model.getValue())[line - 1] ?? 'you'
    let at = history[0].at
    if (who === 'you') {
      const text = model.getLineContent(line)
      let wrote: number | undefined
      let lastEdit: number | undefined
      for (const e of history) {
        if (e.name !== active && e.to !== active) continue
        lastEdit = e.at
        if (e.kind === 'edit' && diffLines(e.before ?? '', e.after ?? '').some((l) => l.kind === '+' && l.text === text)) wrote = e.at
      }
      at = wrote ?? lastEdit ?? Date.now()
    }
    const col = model.getLineMaxColumn(line)
    const marks = [{ range: { startLineNumber: line, startColumn: col, endLineNumber: line, endColumn: col }, options: { showIfCollapsed: true, after: { content: `${who === 'ivy' ? COMPANY : CANDIDATE.name}, ${ago(at)}`, inlineClassName: 'blame-inline' } } }]
    blameMarks.current.set(active, model.deltaDecorations(blameMarks.current.get(active) ?? [], marks))
  }, [pos, active, files, history, mounted])

  // A run shows in the Tests tab, not in the terminal: whenever that tab becomes the active one it is given a tab.
  // The same goes for a file opened from outside, such as a help page Ivy opens.
  useEffect(() => {
    if (active === TESTS || filesRef.current.some((f) => f.name === active)) setTabs((t) => (t.includes(active) ? t : [...t, active]))
  }, [active])

  // Files: folders, create, rename, delete.
  const allFolders = useMemo(() => {
    const s = new Set(folders)
    for (const f of files) {
      const parts = f.name.split('/')
      for (let i = 1; i < parts.length; i++) s.add(parts.slice(0, i).join('/'))
    }
    return Array.from(s).sort()
  }, [files, folders])
  const commitCreate = () => {
    if (!creating) return
    const name = draft.trim()
    const full = creating.parent ? `${creating.parent}/${name}` : name
    if (creating.kind === 'folder') {
      if (/^[A-Za-z0-9_.-]+$/.test(name) && !allFolders.includes(full)) setFolders((f) => [...f, full])
    } else if (VALID_NAME.test(name) && !files.some((f) => f.name === full)) {
      onFiles((fs) => [...fs, { name: full, language: langOf(full), value: '' }])
      open(full)
    }
    setCreating(null)
    setDraft('')
  }
  const commitRename = () => {
    const from = renaming
    if (!from) return
    const name = draft.trim()
    const dir = from.includes('/') ? from.slice(0, from.lastIndexOf('/') + 1) : ''
    const to = dir + name
    if (VALID_NAME.test(name) && (to === from || !files.some((f) => f.name === to)) && to !== from) {
      onFiles((fs) => fs.map((f) => (f.name === from ? { ...f, name: to, language: langOf(to) } : f)))
      setTabs((t) => t.map((x) => (x === from ? to : x)))
      if (active === from) setActive(to)
    }
    setRenaming(null)
    setDraft('')
  }
  const remove = (name: string) => {
    onFiles((fs) => fs.filter((f) => f.name !== name))
    close(name)
    onEvent?.(`Deleted ${name}`, 'warn')
  }
  const removeFolder = (folder: string) => {
    if (files.some((f) => f.name.startsWith(folder + '/'))) return
    setFolders((f) => f.filter((x) => x !== folder))
  }
  const uncollapse = (d: string) =>
    setCollapsed((s) => {
      const n = new Set(s)
      n.delete(d)
      return n
    })

  // Git actions.
  const stage = (name: string, on: boolean) =>
    setStaged((s) => {
      const n = new Set(s)
      if (on) n.add(name)
      else n.delete(name)
      return n
    })
  const stageAll = (on: boolean) => setStaged(on ? new Set(changes.map((c) => c.name)) : new Set())
  const commit = (message: string, all = false): string => {
    const names = all ? changes.map((c) => c.name) : changes.filter((c) => c.staged).map((c) => c.name)
    if (!message.trim()) return 'Aborting commit due to empty commit message.'
    if (!names.length) return 'nothing to commit (use "git add" to stage changes)'
    const next = { ...head }
    const stat = { add: 0, del: 0 }
    for (const n of names) {
      const f = filesRef.current.find((x) => x.name === n)
      const s = diffStat(head[n] ?? '', f?.value ?? '')
      stat.add += s.add
      stat.del += s.del
      if (f) next[n] = f.value
      else delete next[n]
    }
    const c = makeCommit(message.trim(), next, commits[commits.length - 1].id)
    setCommits((cs) => [...cs, c])
    setHistory((h) => [...h, { id: histId.current++, who: authorRef.current, at: Date.now(), kind: 'commit', name: c.id, note: message.trim() }])
    setStaged(new Set())
    setCommitMsg('')
    onEvent?.(`Committed "${message.trim()}" · ${names.length} file${names.length === 1 ? '' : 's'}`, 'ok')
    onAction('commit')
    return `[${PROMPT.branch} ${c.id}] ${message.trim()}\n ${names.length} file${names.length === 1 ? '' : 's'} changed, ${stat.add} insertion${stat.add === 1 ? '' : 's'}(+), ${stat.del} deletion${stat.del === 1 ? '' : 's'}(-)`
  }

  // The shell.
  const runCmd = (id: string, raw: string) => {
    const c = raw.trim()
    if (!c) return
    const print = (...lines: string[]) => setTerms((ts) => ({ ...ts, [id]: { lines: [...ts[id].lines, `${promptLine} ${c}`, ...lines, ''], history: [...ts[id].history, c] } }))
    const [bin, ...args] = c.split(/\s+/)
    const fs = filesRef.current
    if (c === 'clear') return setTerms((ts) => ({ ...ts, [id]: { ...ts[id], lines: [] } }))
    if (/^npm (ci|i|install)$/.test(c)) {
      print('⠋ installing...')
      window.setTimeout(() => {
        setTerms((ts) => ({ ...ts, [id]: { ...ts[id], lines: [...ts[id].lines.filter((l) => l !== '⠋ installing...'), '', 'added 182 packages, and audited 183 packages in 3s', '', '41 packages are looking for funding', '  run `npm fund` for details', '', 'found 0 vulnerabilities', ''] } }))
        onAction('install')
      }, 1800)
      return
    }
    if (/^(npm (test|t|run test|run test:run)|npx vitest( run)?)$/.test(c)) {
      if (!installed) return (onOffPath?.({ kind: 'needs-install', from: 'terminal', cmd: c }), print('sh: vitest: command not found', 'hint: install the dependencies first: npm install'))
      if (!canRun) return print('The session is over; the code is read only.')
      if (!devRunning) return (onOffPath?.({ kind: 'needs-dev', from: 'terminal', cmd: c }), print('hint: start the app first: npm run dev. The tests come after you have seen it run.'))
      print(`> bookshelf@0.0.0 ${c.includes(':run') ? 'test:run' : 'test'}`, `> vitest${c.includes('run') && !c.endsWith('run test') ? ' run' : ''}`, '', 'Running in the Tests tab. The output there is read only.')
      return void onRun()
    }
    if (c === 'npm run dev' || c === 'npm start') {
      if (!installed) return (onOffPath?.({ kind: 'needs-install', from: 'terminal', cmd: c }), print('sh: vite: command not found', 'hint: install the dependencies first: npm install'))
      onAction('dev')
      open(PREVIEW)
      return print('', '> bookshelf@0.0.0 dev', '> vite', '', '  VITE v5.4.0  ready in 212 ms', '', '  ➜  Local:   http://localhost:5173/', `  ➜  Tunnel:  ${TUNNEL}`)
    }
    if (bin === 'ls') {
      const dir = args[0]?.replace(/\/$/, '') ?? ''
      const names = new Set<string>()
      for (const f of fs) if (!dir || f.name.startsWith(dir + '/')) names.add((dir ? f.name.slice(dir.length + 1) : f.name).split('/')[0])
      for (const d of allFolders) if (dir ? d.startsWith(dir + '/') : !d.includes('/')) names.add((dir ? d.slice(dir.length + 1) : d).split('/')[0])
      if (installed && !dir) names.add('node_modules')
      return names.size ? print(Array.from(names).sort().join('\t')) : print(`ls: cannot access '${dir}': No such file or directory`)
    }
    if (bin === 'pwd') return print('/workspace')
    if (bin === 'echo') return print(args.join(' '))
    if (bin === 'node' && args[0] === '-v') return print('v22.11.0')
    if (bin === 'npm' && args[0] === '-v') return print('10.9.0')
    if (bin === 'cat') {
      const f = fs.find((x) => x.name === args[0])
      return f ? print(...f.value.split('\n')) : print(`cat: ${args[0] ?? ''}: No such file or directory`)
    }
    if (bin === 'touch' && args[0]) {
      if (!fs.some((f) => f.name === args[0]) && VALID_NAME.test(base(args[0]))) onFiles((f) => [...f, { name: args[0], language: langOf(args[0]), value: '' }])
      return print()
    }
    if (bin === 'mkdir' && args[0]) return (setFolders((f) => (f.includes(args[0]) ? f : [...f, args[0]])), print())
    if (bin === 'rm' && args[0]) {
      const target = args[args.length - 1]
      const f = fs.find((x) => x.name === target)
      if (!f) return print(`rm: ${target}: No such file or directory`)
      if (f.readOnly || STARTER_NAMES.has(f.name)) return print(`rm: ${f.name}: Permission denied (starter file)`)
      remove(f.name)
      return print()
    }
    if (bin === 'git') {
      const sub = args[0]
      if (sub === 'status') {
        const st = changes.filter((x) => x.staged)
        const un = changes.filter((x) => !x.staged)
        return print(
          `On branch ${PROMPT.branch}`,
          ...(st.length ? ['Changes to be committed:', ...st.map((x) => `\t${x.kind}:   ${x.name}`), ''] : []),
          ...(un.length ? ['Changes not staged for commit:', ...un.map((x) => `\t${x.kind}:   ${x.name}`), ''] : []),
          ...(changes.length ? [] : ['nothing to commit, working tree clean']),
        )
      }
      if (sub === 'diff') {
        if (args[1] === '--stat') {
          const rows = changes.map((x) => {
            const s = diffStat(head[x.name] ?? '', fs.find((f) => f.name === x.name)?.value ?? '')
            return ` ${x.name.padEnd(24)} | ${s.add + s.del} ${'+'.repeat(s.add)}${'-'.repeat(s.del)}`
          })
          return print(...rows, ` ${changes.length} file${changes.length === 1 ? '' : 's'} changed`)
        }
        const only = args[1]
        return print(...changes.filter((x) => !only || x.name === only).flatMap((x) => unified(x.name, head[x.name] ?? '', fs.find((f) => f.name === x.name)?.value ?? '')))
      }
      if (sub === 'add') {
        if (args[1] === '.' || args[1] === '-A' || args[1] === '--all') return (stageAll(true), print())
        const f = changes.find((x) => x.name === args[1])
        return f ? (stage(f.name, true), print()) : print(`fatal: pathspec '${args[1] ?? ''}' did not match any files`)
      }
      if (sub === 'reset') return (stageAll(false), print())
      if (sub === 'commit') {
        const all = args.includes('-a') || args.includes('-am')
        const m = /-a?m\s+"([^"]*)"|-a?m\s+'([^']*)'|-a?m\s+(\S+)/.exec(c)
        return print(...commit(m?.[1] ?? m?.[2] ?? m?.[3] ?? '', all).split('\n'))
      }
      if (sub === 'log') return print(...[...commits].reverse().flatMap((k) => (args[1] === '--oneline' ? [`${k.id} ${k.message}`] : [`commit ${k.id}`, `Date:   ${new Date(k.at).toString()}`, '', `    ${k.message}`, ''])))
      if (sub === 'branch') return print(`* ${PROMPT.branch}`)
      return print(`git: '${sub ?? ''}' is not a git command.`, 'Available here: status, diff [--stat] [file], add <file|.>, reset, commit -m "msg" [-a], log [--oneline], branch')
    }
    if (bin === 'help') return print('npm test · npm run dev · ls [dir] · cat <file> · touch <file> · mkdir <dir> · rm <file> · pwd · echo · clear · git <status|diff|add|reset|commit|log|branch>')
    // A command the project does not have. The shell says so in its own words; under it, the closest command
    // that exists, or the next one on the path.
    const suggest = closest(c)
    const next = !installed ? 'npm install' : !devRunning ? 'npm run dev' : !run ? 'npm test' : undefined
    onOffPath?.({ kind: 'unknown', from: 'terminal', cmd: c, suggest })
    print(
      bin === 'npm' && args[0] === 'run' ? `npm error Missing script: "${args[1] ?? ''}"` : bin === 'npm' ? `npm error Unknown command: "${args[0] ?? ''}"` : `bash: ${bin}: command not found`,
      suggest ? `hint: did you mean: ${suggest}` : next ? `hint: the next step is: ${next}` : 'hint: type help for the commands that work here',
    )
  }
  // The played candidate's caret and selection are decorations, so the editor never takes the focus.
  const ghost = useRef<{ name: string; ids: string[] } | null>(null)
  useEffect(() => {
    if (!hand) return
    const clear = () => {
      const g = ghost.current
      if (g) editors.current.get(g.name)?.getModel()?.deltaDecorations(g.ids, [])
      ghost.current = null
    }
    hand.current = {
      clear,
      typeCmd: (text) => (open(TERMINAL), setCmd(text)),
      mark: (name, from, to) => {
        const ed = editors.current.get(name)
        const model = ed?.getModel()
        if (!ed || !model) return null
        if (ghost.current && ghost.current.name !== name) clear()
        const a = model.getPositionAt(from)
        const b = model.getPositionAt(to)
        const marks = [{ range: { startLineNumber: b.lineNumber, startColumn: b.column, endLineNumber: b.lineNumber, endColumn: b.column }, options: { beforeContentClassName: 'ghost-caret', stickiness: 1 } }]
        if (to > from) marks.push({ range: { startLineNumber: a.lineNumber, startColumn: a.column, endLineNumber: b.lineNumber, endColumn: b.column }, options: { className: 'ghost-select' } as never })
        ghost.current = { name, ids: model.deltaDecorations(ghost.current?.ids ?? [], marks) }
        ed.revealPositionInCenterIfOutsideViewport(b, 1)
        const at = ed.getScrolledVisiblePosition(a)
        const box = ed.getDomNode()?.getBoundingClientRect()
        return at && box ? { x: box.left + at.left, y: box.top + at.top + at.height / 2 } : null
      },
    }
    return () => {
      hand.current = null
    }
  })
  // The demo types into Terminal 1 through this.
  useEffect(() => {
    if (!script) return
    script.current = (c: string) => (open(TERMINAL), runCmd(TERMINAL, c))
    return () => {
      script.current = null
    }
  })
  const histKey = (e: RKeyboardEvent<HTMLInputElement>) => {
    const h = terms[active]?.history ?? []
    if (e.key === 'Enter') {
      const c = cmd
      setCmd('')
      setHistAt(-1)
      return runCmd(active, c)
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      const at = e.key === 'ArrowUp' ? Math.min(h.length - 1, histAt + 1) : Math.max(-1, histAt - 1)
      setHistAt(at)
      setCmd(at < 0 ? '' : h[h.length - 1 - at])
    }
  }

  // Search results across files, and the quick open list.
  const hits = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return []
    const out: { name: string; line: number; text: string }[] = []
    for (const f of files) f.value.split('\n').forEach((l, i) => l.toLowerCase().includes(q) && out.push({ name: f.name, line: i + 1, text: l.trim() }))
    return out.slice(0, 200)
  }, [files, search])
  const quickHits = useMemo(() => {
    const q = (quick ?? '').trim().toLowerCase()
    const title = (f: File) => (f.language === 'markdown' ? (/^# (.+)$/m.exec(f.value)?.[1] ?? '') : '')
    return files
      .map((f) => {
        const help = f.name.startsWith('help/')
        const score = !q ? (help ? 2 : 1) : (title(f).toLowerCase().includes(q) ? 4 : 0) + (f.name.toLowerCase().includes(q) ? 3 : 0) + (f.language === 'markdown' && f.value.toLowerCase().includes(q) ? (help ? 2 : 1) : 0)
        return { f, title: title(f), score }
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 9)
  }, [files, quick])
  const sideVisible = !!side && side !== active && files.some((f) => f.name === side)

  // One pane: a file, a diff, a terminal, the preview, changes, problems or the launcher.
  const renderPane = (t: string, isSide: boolean): ReactNode => {
    if (t === TESTS) return testsPane
    if (t === WHITEBOARD)
      return (
        <div data-ws-board className="relative min-h-0 flex-1">
          <Suspense fallback={<div className="flex h-full items-center justify-center t-p2 text-[var(--tsr-text-body)]">Loading the whiteboard</div>}>
            <Board locked={!!locked} initial={boardEls.current} onChange={(els) => (boardEls.current = els)} />
          </Suspense>
        </div>
      )
    if (isTerminal(t)) {
      const term = terms[t] ?? { lines: [], history: [] }
      return (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex h-10 shrink-0 items-center gap-3 px-4 t-p2">
            <span>{label(t, files)}</span>
            <span className="flex items-center gap-1.5 t-p3 text-[var(--tsr-text-body)]"><span className="h-2 w-2 rounded-full bg-[var(--tsr-success-strong)]" /> connected</span>
            <span className="ml-auto flex items-center gap-1 text-[var(--tsr-text-body)]">
              <button type="button" title="Clear" onClick={() => setTerms((ts) => ({ ...ts, [t]: { ...ts[t], lines: [] } }))} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--tsr-bg-muted)]"><Fa name="o-arrow-path" size={13} /></button>
              <button type="button" title="New terminal" onClick={() => newTerminal()} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--tsr-bg-muted)]"><Fa name="o-plus" size={13} /></button>
            </span>
          </div>
          <div className="mono min-h-0 flex-1 overflow-auto bg-[var(--tsr-bg-muted)] px-4 py-3 t-p2" onClick={() => document.getElementById(`term-${t}`)?.focus()}>
            {term.lines.map((l, i) =>
              l.startsWith(promptLine) ? (
                <div key={i}>
                  <Prompt /> <span className="text-[var(--tsr-text-primary)]">{l.slice(promptLine.length + 1)}</span>
                </div>
              ) : (
                <div key={i} {...(l.startsWith('hint: ') ? { 'data-hint': '' } : {})} className={`whitespace-pre-wrap ${l.startsWith('hint: ') ? 'text-[var(--tsr-warning-strong)]' : l.startsWith('✖') || l.startsWith('    ') || (l.startsWith('-') && !l.startsWith('---')) ? 'text-[var(--tsr-error-strong)]' : l.startsWith('✔') || (l.startsWith('+') && !l.startsWith('+++')) ? 'text-[var(--tsr-success-strong)]' : l.startsWith('ℹ') || l.startsWith('@@') ? 'text-[var(--tsr-text-subtle)]' : 'text-[var(--tsr-text-body)]'}`}>
                  {l || ' '}
                </div>
              ),
            )}
            <div className="flex">
              <Prompt />
              <input id={`term-${t}`} value={active === t ? cmd : ''} onChange={(e) => setCmd(e.target.value)} onFocus={() => setActive(t)} onKeyDown={histKey} spellCheck={false} aria-label="Terminal" className="ml-2 min-w-0 flex-1 bg-transparent text-[var(--tsr-text-primary)] outline-none" />
            </div>
            <div ref={termEnd} />
          </div>
        </div>
      )
    }
    if (kindOf(t) === PREVIEW)
      return (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex h-10 shrink-0 items-center gap-2 px-3 text-[var(--tsr-text-body)]">
            <button type="button" title="Reload" onClick={() => setPreviewKey((k) => k + 1)} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--tsr-bg-muted)]"><Fa name="o-arrow-path" size={13} /></button>
            <span className="mono flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded-md border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-muted)] px-2 t-p3 text-[var(--tsr-text-primary)]">
              <Fa name="o-lock-closed" size={10} className="shrink-0 text-[var(--tsr-text-subtle)]" /> <span className="shrink-0">{TUNNEL}/</span>
              <input value={previewDraft} onChange={(e) => setPreviewDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (setPreviewSearch(previewDraft.trim()), setPreviewKey((k) => k + 1))} onBlur={() => setPreviewSearch(previewDraft.trim())} placeholder="?fail=1" aria-label="Path and query of the preview address" spellCheck={false} className="mono min-w-0 flex-1 bg-transparent t-p3 outline-none placeholder:text-[var(--tsr-text-subtle)]" />
            </span>
            <button type="button" title={phone ? 'Desktop width' : 'Phone width'} onClick={() => setPhone((v) => !v)} className={`flex h-9 w-9 items-center justify-center rounded-lg ${phone ? 'bg-[var(--tsr-bg-accent)] text-[var(--tsr-interactive-link)]' : 'hover:bg-[var(--tsr-bg-muted)]'}`}><Fa name="o-device-phone-mobile" size={13} /></button>
            <button type="button" title="Open in a new window" onClick={() => window.open(`${window.location.pathname}?preview`, 'ivy-preview', 'width=480,height=640')} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--tsr-bg-muted)]"><Fa name="o-arrow-top-right-on-square" size={13} /></button>
          </div>
          <div className={`min-h-0 flex-1 ${phone ? 'flex justify-center bg-[var(--tsr-bg-elevated)] py-4' : ''}`}>
            <div className={phone ? 'h-full w-94 overflow-hidden rounded-xl border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] shadow' : 'h-full'}>
              {devRunning ? (
                <Preview key={previewKey} files={files} search={previewSearch.startsWith('?') ? previewSearch : previewSearch.includes('?') ? previewSearch.slice(previewSearch.indexOf('?')) : ''} />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 bg-[var(--tsr-bg-muted)] t-p2 text-[var(--tsr-text-body)]">
                  <Fa name="o-computer-desktop" size={28} className="text-[var(--tsr-text-subtle)]" />
                  <div className="font-medium text-[var(--tsr-text-primary)]">The dev server is not running</div>
                  <div>
                    {installed ? (
                      <>Run <code className="mono rounded bg-[var(--tsr-bg-elevated)] px-1">npm run dev</code> in the Terminal.</>
                    ) : (
                      <>Run <code className="mono rounded bg-[var(--tsr-bg-elevated)] px-1">npm install</code>, then <code className="mono rounded bg-[var(--tsr-bg-elevated)] px-1">npm run dev</code> in the Terminal.</>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )
    if (kindOf(t) === PROBLEMS)
      return (
        <div className="min-h-0 flex-1 overflow-auto px-6 py-4 t-p2">
          <div className="mb-3 t-p1 font-medium">Problems</div>
          {problems.length === 0 && <div className="text-[var(--tsr-text-subtle)]">{run && !run.error && fails === 0 ? 'No problems. All tests pass.' : 'No parse errors in the workspace.'}</div>}
          {problems.map((p) => (
            <button key={p.name} type="button" onClick={() => goTo(p.name, 1)} className="mb-1 flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left hover:bg-[var(--tsr-bg-muted)]">
              <Fa name="o-x-circle" size={14} className="mt-0.5 shrink-0 text-[var(--tsr-error-strong)]" />
              <span><span className="mono t-p3">{p.name}</span><span className="block text-[var(--tsr-text-body)]">{p.message}</span></span>
            </button>
          ))}
          {run && !run.error && fails > 0 && (
            <div className="mt-3">
              <div className="mb-1 t-p3 font-medium text-[var(--tsr-text-body)]">Failing tests</div>
              {run.tests.filter((x) => !x.pass).map((x) => (
                <div key={x.name} className="mb-1 flex items-start gap-2 px-2 py-1">
                  <Fa name="o-x-circle" size={14} className="mt-0.5 shrink-0 text-[var(--tsr-error-strong)]" />
                  <span><span className="mono t-p3">{x.name}</span>{x.detail && <span className="block text-[var(--tsr-text-body)]">{x.detail}</span>}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )
    if (isDiff(t)) {
      const name = t.slice(5)
      return (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex h-10 shrink-0 items-center gap-2 px-4 t-p3 text-[var(--tsr-text-body)]">
            <span className="font-medium text-[var(--tsr-text-primary)]">{name}</span> HEAD <Fa name="o-arrow-right" size={11} /> working tree
          </div>
          <div className="min-h-0 flex-1">
            <DiffEditor original={head[name] ?? ''} modified={files.find((f) => f.name === name)?.value ?? ''} language={langOf(name)} theme="tessera" beforeMount={(m) => m.editor.defineTheme('tessera', monacoTheme())} options={{ readOnly: true, renderSideBySide: true, minimap: { enabled: false }, fontSize: 13, lineHeight: 22, fontFamily: MONO, scrollBeyondLastLine: false, automaticLayout: true }} />
          </div>
        </div>
      )
    }
    if (isNew(t)) {
      const tools: { icon: FaName; title: string; text: string; go: () => void; badge?: number }[] = [
        { icon: 'o-command-line', title: 'Terminal', text: 'A shell in the sandbox: npm test, git, ls, cat', go: () => newTerminal(t) },
        { icon: 'o-computer-desktop', title: 'Preview', text: 'The app, running from your code', go: () => openNew(PREVIEW, t) },
        { icon: 'o-pencil-square', title: 'Whiteboard', text: 'Sketch your plan: screens, boxes and arrows', go: () => open(WHITEBOARD, t) },
        { icon: 'o-source-control', title: 'Changes', text: 'What you changed since the last commit; stage and commit', go: () => (setSidebar(true), setPane('changes'), close(t)), badge: changes.length || undefined },
        { icon: 'o-exclamation-circle', title: 'Problems', text: 'Parse errors and failing tests', go: () => openNew(PROBLEMS, t), badge: problems.length || undefined },
        { icon: 'o-magnifying-glass', title: 'Search', text: 'Find text across the files', go: () => (setSidebar(true), setPane('search'), close(t)) },
        { icon: 'o-list-bullet', title: 'Outline', text: 'Functions and headings in the open file', go: () => (setSidebar(true), setPane('outline'), close(t)) },
      ]
      const q = query.toLowerCase()
      return (
        <div className="min-h-0 flex-1 overflow-auto">
          <div className="mx-auto max-w-[640px] px-6 py-8">
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tools..." className="mb-3 h-9 w-full rounded border border-[var(--tsr-border-primary)] bg-[var(--tsr-bg-surface-muted)] px-2 t-p2 outline-none focus:border-[var(--tsr-interactive-primary)]" />
            {tools
              .filter((x) => !q || `${x.title} ${x.text}`.toLowerCase().includes(q))
              .map((x) => (
                <button key={x.title} type="button" onClick={x.go} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-[var(--tsr-bg-muted)]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--tsr-border-subtle)] text-[var(--tsr-text-body)]"><Fa name={x.icon} size={16} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block t-p2 font-medium">{x.title}</span>
                    <span className="block t-p3 text-[var(--tsr-text-body)]">{x.text}</span>
                  </span>
                  {x.badge !== undefined && <span className="rounded-full bg-[var(--tsr-bg-accent)] px-2 t-p3 text-[var(--tsr-interactive-link)]">{x.badge}</span>}
                </button>
              ))}
            {recent.length > 0 && (
              <>
                <div className="mt-4 mb-1 px-2 t-p3 font-medium text-[var(--tsr-text-body)]">Files</div>
                {recent.map((n) => (
                  <button key={n} type="button" onClick={() => open(n, t)} className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-[var(--tsr-bg-muted)]">
                    <span className="mono ml-3 w-7 rounded bg-[var(--tsr-bg-elevated)] text-center t-p4 font-medium" style={{ color: KIND(n).color }}>{KIND(n).tag}</span>
                    <span className="t-p2">{n}</span> <span className="t-p3 text-[var(--tsr-text-subtle)]">Recently opened</span>
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      )
    }
    const f = files.find((x) => x.name === t)
    if (!f) return <div className="flex flex-1 items-center justify-center text-[var(--tsr-text-subtle)]">Nothing open</div>
    const crumbs = f.name.split('/')
    const sym = symbols(f)
    // While Ivy walks through the brief the README shows as a page, whatever the candidate had picked.
    const walking = brief && f.name === 'README.md' ? brief : null
    const rendered = f.language === 'markdown' && (!!walking || !mdSource.has(f.name))
    const here = isSide ? sym[0] : [...sym].reverse().find((s) => s.line <= pos.line) ?? sym[0]
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex h-10 shrink-0 items-center gap-1.5 px-4 t-p2">
          <Fa name="o-document-text" size={13} className="text-[var(--tsr-text-body)]" />
          {crumbs.map((c, i) => (
            <span key={c + i} className="flex items-center gap-1.5">
              {i > 0 && <Fa name="o-chevron-right" size={10} className="text-[var(--tsr-text-subtle)]" />}
              {i < crumbs.length - 1 ? (
                <button type="button" onClick={() => (setSidebar(true), setPane('files'), uncollapse(crumbs.slice(0, i + 1).join('/')))} className="hover:underline">{c}</button>
              ) : (
                c
              )}
            </span>
          ))}
          {sym.length > 0 && here && (
            <span className="flex min-w-0 items-center gap-1.5 text-[var(--tsr-text-body)]">
              <Fa name="o-chevron-right" size={10} className="text-[var(--tsr-text-subtle)]" />
              {/* The symbol the cursor is in, with its chevron right after the name; it opens the list of symbols. */}
              <span className="relative flex min-w-0">
                <button type="button" aria-label="Go to symbol" aria-haspopup="menu" aria-expanded={symOpen === t} data-sym onClick={(e) => (e.stopPropagation(), setSymOpen(symOpen === t ? null : t))} className="flex min-w-0 items-center gap-1 rounded t-p3 hover:text-[var(--tsr-text-primary)]">
                  <span className="max-w-[200px] truncate">{here.name}</span>
                  <Fa name="o-chevron-down" size={10} className="shrink-0 text-[var(--tsr-text-subtle)]" />
                </button>
                {symOpen === t && (
                  <div role="menu" className="absolute left-0 top-6 z-30 max-h-72 w-62 overflow-auto rounded-lg border border-[var(--tsr-bg-elevated)] bg-[var(--tsr-bg-surface-muted)] p-1 shadow-md">
                    {sym.map((sy) => (
                      <button key={sy.line} type="button" role="menuitem" onClick={() => (setSymOpen(null), goTo(f.name, sy.line))} className={`flex h-9 w-full items-center rounded px-3 text-left t-p2 text-[var(--tsr-text-primary)] hover:bg-[var(--tsr-bg-elevated)] ${sy === here ? 'bg-[var(--tsr-bg-elevated)]' : ''}`} style={{ paddingLeft: 12 + sy.depth * 12 }}>
                        <span className="truncate">{sy.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </span>
            </span>
          )}
          {f.language !== 'markdown' && (
            <span className="ml-auto flex shrink-0 items-center gap-3 pr-2 t-p3 text-[var(--tsr-text-body)]" title="The bar beside each line shows who wrote it">
              <span className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-[var(--tsr-ai-purple)]" /> {COMPANY}</span>
              <span className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-[var(--tsr-interactive-primary)]" /> You</span>
            </span>
          )}
          <span className={`${f.language === 'markdown' ? 'ml-auto ' : ''}flex items-center gap-1 text-[var(--tsr-text-body)]`}>
            {f.language === 'markdown' && (
              <button type="button" title={rendered ? 'Show the markdown source' : 'Show the rendered page'} aria-pressed={!rendered} onClick={() => setMdSource((m) => { const n = new Set(m); if (n.has(f.name)) n.delete(f.name); else n.add(f.name); return n })} className={`flex h-9 w-9 items-center justify-center rounded-lg ${rendered ? 'hover:bg-[var(--tsr-bg-muted)]' : 'bg-[var(--tsr-bg-accent)] text-[var(--tsr-interactive-link)]'}`}><Fa name={rendered ? 'o-code-bracket' : 'o-eye'} size={13} /></button>
            )}
            <button type="button" title="Find (⌘F)" onClick={() => editors.current.get(f.name)?.getAction('actions.find')?.run()} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--tsr-bg-muted)]"><Fa name="o-magnifying-glass" size={13} /></button>
            <button type="button" title="Go to line" onClick={() => editors.current.get(f.name)?.getAction('editor.action.gotoLine')?.run()} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--tsr-bg-muted)]"><Fa name="o-viewfinder-circle" size={13} /></button>
            {!isSide && <button type="button" title="Open to the side" onClick={() => setSide(f.name)} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--tsr-bg-muted)]"><Fa name="o-rectangle-group" size={13} /></button>}
          </span>
        </div>
        {rendered && (
          <div className="min-h-0 flex-1 overflow-auto">
            <div className="mx-auto max-w-[780px] px-5 py-3">
              <ProjectFiles.Provider value={files}>
                <OpenFile.Provider value={openLink}><Markdown source={f.value} focus={walking?.sections} onConfirm={walking?.onConfirm} /></OpenFile.Provider>
              </ProjectFiles.Provider>
            </div>
          </div>
        )}
        <div className={rendered ? 'hidden' : 'min-h-0 flex-1'}>
          <Editor
            path={f.name}
            language={f.language}
            value={f.value}
            theme="tessera"
            onMount={onMount}
            beforeMount={(m) => m.editor.defineTheme('tessera', monacoTheme())}
            // The editor reports a change when it swaps one file for another; a read-only file never takes one.
            // v253: nor does a file the editor has already left: going from App.jsx straight to the README (as the
            // brief's links now do) reported the README's text as an edit to App.jsx, under App.jsx's handler.
            onChange={(v) => {
              const now = editors.current.get(f.name)?.getModel()?.uri.path.replace(/^\//, '')
              if (now && now !== f.name) return
              if (!f.readOnly && !locked && v !== undefined && v !== f.value) onEdit(f.name, v)
            }}
            options={{ readOnly: !!f.readOnly || locked, minimap: { enabled: false }, fontSize: 13, lineHeight: 22, fontFamily: MONO, scrollBeyondLastLine: false, renderLineHighlight: 'line', padding: { top: 8 }, automaticLayout: true, wordWrap: wrap ? 'on' : 'off', lineNumbersMinChars: 4, glyphMargin: false, folding: true, overviewRulerBorder: false, hideCursorInOverviewRuler: true, scrollbar: { verticalScrollbarSize: 8 }, bracketPairColorization: { enabled: true }, tabSize: 2 }}
          />
        </div>
      </div>
    )
  }

  // The tree: folders first, files after, with the inline create and rename rows.
  const inputRow = (key: string, depth: number, kind: 'file' | 'folder', rename = false) => (
    <div key={key} className="flex h-8 items-center gap-2 px-2" style={{ paddingLeft: 8 + depth * 16 }}>
      <Fa name={kind === 'folder' ? 'o-folder' : 'o-document-text'} size={13} className="text-[var(--tsr-text-body)]" />
      <input
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => (e.key === 'Enter' ? (rename ? commitRename() : commitCreate()) : e.key === 'Escape' ? (setCreating(null), setRenaming(null), setDraft('')) : undefined)}
        onBlur={() => (rename ? commitRename() : commitCreate())}
        placeholder={kind === 'folder' ? 'folder-name' : 'name.js'}
        className="h-7 min-w-0 flex-1 rounded border border-[var(--tsr-interactive-primary)] bg-[var(--tsr-bg-surface)] px-2 t-p3 outline-none"
      />
    </div>
  )
  const tree = (dir: string, depth: number): ReactNode[] => {
    const subFolders = allFolders.filter((d) => (dir ? d.startsWith(dir + '/') : true) && d.split('/').length === (dir ? dir.split('/').length + 1 : 1))
    const here = files.filter((f) => (f.name.includes('/') ? f.name.slice(0, f.name.lastIndexOf('/')) : '') === dir).sort((a, b) => a.name.localeCompare(b.name))
    const rows: ReactNode[] = []
    for (const d of subFolders) {
      const closed = collapsed.has(d)
      rows.push(
        <div key={'d:' + d} data-spot={'dir:' + d} onContextMenu={(e) => (e.preventDefault(), setMenu({ x: e.clientX, y: e.clientY, folder: d }))} className="group/dir flex h-8 items-center gap-1.5 rounded-md pr-2 hover:bg-[var(--tsr-bg-muted)]" style={{ paddingLeft: 8 + depth * 16 }}>
          <button type="button" onClick={() => setCollapsed((s) => { const n = new Set(s); if (n.has(d)) n.delete(d); else n.add(d); return n })} className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
            <Fa name={closed ? 'o-chevron-right' : 'o-chevron-down'} size={11} className="text-[var(--tsr-text-subtle)]" />
            <Fa name="o-folder" size={14} className="text-[var(--tsr-text-body)]" /> <span className="truncate">{base(d)}</span>
          </button>
          <button type="button" title="New file here" onClick={() => (uncollapse(d), setCreating({ kind: 'file', parent: d }), setDraft(''))} className="flex h-6 w-6 items-center justify-center rounded text-[var(--tsr-text-body)] opacity-0 hover:bg-[var(--tsr-bg-elevated)] group-hover/dir:opacity-100"><Fa name="o-document-plus" size={12} /></button>
        </div>,
      )
      if (!closed) {
        if (creating && creating.parent === d) rows.push(inputRow('c:' + d, depth + 1, creating.kind))
        rows.push(...tree(d, depth + 1))
      }
    }
    if (creating && creating.parent === dir && dir === '') rows.push(inputRow('c:root', depth, creating.kind))
    for (const f of here) {
      if (renaming === f.name) {
        rows.push(inputRow('r:' + f.name, depth, 'file', true))
        continue
      }
      const k = KIND(f.name)
      const changed = changes.find((c) => c.name === f.name)
      rows.push(
        <button key={f.name} type="button" data-spot={'file:' + f.name} onClick={() => open(f.name)} onContextMenu={(e) => (e.preventDefault(), e.stopPropagation(), setMenu({ x: e.clientX, y: e.clientY, file: f }))} className={`relative flex h-8 w-full items-center gap-2 rounded-md pr-2 text-left ${f.name === active ? 'bg-[var(--tsr-bg-accent)] text-[var(--tsr-text-primary)]' : 'hover:bg-[var(--tsr-bg-muted)]'}`} style={{ paddingLeft: 8 + depth * 16 }}>
          <span className="mono w-7 shrink-0 rounded bg-[var(--tsr-bg-elevated)] text-center t-p4 font-medium" style={{ color: k.color }}>{k.tag}</span>
          <span className={`min-w-0 flex-1 truncate ${changed ? (changed.kind === 'added' ? 'text-[var(--tsr-success-strong)]' : 'text-[var(--tsr-warning-strong)]') : ''}`}>{base(f.name)}</span>
          {changed && <span className={`mono t-p4 font-medium ${changed.kind === 'added' ? 'text-[var(--tsr-success-strong)]' : 'text-[var(--tsr-warning-strong)]'}`}>{changed.kind[0].toUpperCase()}</span>}
          {f.readOnly && <Fa name="o-lock-closed" size={10} className="shrink-0 text-[var(--tsr-text-subtle)]" />}
          <span className="mono shrink-0 t-p3 tabular text-[var(--tsr-text-subtle)]">{size(f.value)}</span>
        </button>,
      )
    }
    return rows
  }
  const outline = activeFile ? symbols(activeFile) : []
  // The files pane where it goes: beside the editor, or in the host the session gives it (Coding 3).
  const placeFiles = (node: ReactNode) => (filesHost ? createPortal(node, filesHost) : node)

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col" onClick={() => (menu && setMenu(null), more && setMore(false), symOpen && setSymOpen(null))}>
      <div className="flex min-h-0 flex-1">
        {/* Files pane on the left, with its tools: files, outline and changes, each a view of this one pane. Search in files has no icon
            here (the file finder is right under it); it opens from the new tab page and with Shift Command F. */}
        {showFiles && sidebar && placeFiles(
          <aside data-spot="files" data-files-host={filesHost ? '' : undefined} className={`flex flex-col t-p2 ${filesHost ? 'min-h-0 flex-1' : 'w-[264px] shrink-0 border-r border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]'} ${fr('files')}`}>
            <div className="part-frame flex h-[53px] shrink-0 items-center gap-1 border-b border-[var(--tsr-border-subtle)] px-2 text-[var(--tsr-text-body)]">
              {(
                [
                  ['files', 'o-document-duplicate', 'Files'],
                  ['outline', 'o-list-bullet', 'Outline'],
                ] as [Pane, FaName, string][]
              ).map(([p, ic, title]) => (
                <button key={p} type="button" title={title} onClick={() => setPane(p)} className={`flex h-9 w-9 items-center justify-center rounded-lg ${pane === p ? 'bg-[var(--tsr-bg-elevated)] text-[var(--tsr-text-primary)]' : 'hover:bg-[var(--tsr-bg-muted)]'}`}>
                  <Fa name={ic} size={14} />
                </button>
              ))}
              <button type="button" title="Changes" onClick={() => setPane('changes')} className={`relative flex h-9 w-9 items-center justify-center rounded-lg ${pane === 'changes' ? 'bg-[var(--tsr-bg-elevated)] text-[var(--tsr-text-primary)]' : 'hover:bg-[var(--tsr-bg-muted)]'}`}>
                <Fa name="o-source-control" size={14} />
                {changes.length > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[var(--tsr-interactive-primary)] px-0.5 t-p4 text-[var(--tsr-text-on-primary)]">{changes.length}</span>}
              </button>
              {!filesHost && <button type="button" title="Hide the files pane" onClick={() => setSidebar(false)} className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--tsr-bg-muted)]"><Fa name="o-bars-3-bottom-left" size={14} /></button>}
            </div>
            {/* The pane's own view: the whole height, or the top half when Progress is under it. */}
            <div className="flex min-h-0 flex-1 basis-0 flex-col">
            {pane === 'files' && (
              <>
                <div className="flex h-9 shrink-0 items-center gap-1 px-2 text-[var(--tsr-text-body)]">
                  <button type="button" title="New file" onClick={() => (uncollapse('src'), setCreating({ kind: 'file', parent: 'src' }), setDraft(''))} className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--tsr-bg-muted)]"><Fa name="o-document-plus" size={13} /></button>
                  <button type="button" title="New folder" onClick={() => (setCreating({ kind: 'folder', parent: '' }), setDraft(''))} className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--tsr-bg-muted)]"><Fa name="o-folder-plus" size={13} /></button>
                  <button type="button" title="Collapse folders" onClick={() => setCollapsed(new Set(allFolders))} className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--tsr-bg-muted)]"><Fa name="o-chevron-up" size={13} /></button>
                  <button type="button" title="Expand folders" onClick={() => setCollapsed(new Set())} className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--tsr-bg-muted)]"><Fa name="o-chevron-down" size={13} /></button>
                </div>
                <div className="px-3 pb-1">
                  <button type="button" onClick={() => setQuick('')} className="flex h-9 w-full items-center gap-2 rounded border border-[var(--tsr-border-primary)] bg-[var(--tsr-bg-surface-muted)] px-2 text-left t-p2 text-[var(--tsr-text-subtle)] hover:border-[var(--tsr-interactive-primary)]">
                    <Fa name="o-magnifying-glass" size={13} /> Find a file <span className="mono ml-auto t-p3">⌘P</span>
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-auto px-2 pb-32 pt-1" onContextMenu={(e) => (e.preventDefault(), setMenu({ x: e.clientX, y: e.clientY }))}>
                  {tree('', 0)}
                </div>
              </>
            )}
            {/* Changes, in this same pane: what is changed now (stage and commit) and the history of every change. A
                changed file opens its diff in the editor. */}
            {pane === 'changes' && (
          <div data-changes={changesView} className="min-h-0 flex-1 overflow-auto px-3 py-3 t-p2">
            {/* Two views of the same work: what is changed now (stage and commit), and the history of every change. */}
            <div className="mb-3">
              <TsrPillTabs label="Changes or history" value={changesView} onChange={setChangesView} tabs={[{ key: 'changes', label: 'Changes' }, { key: 'history', label: 'History' }]} />
            </div>
            {changesView === 'changes' && (
              <>
              <div className="mb-4 flex flex-col gap-2 [&>button]:w-full [&>button]:justify-center">
                <input value={commitMsg} onChange={(e) => setCommitMsg(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && commit(commitMsg)} placeholder="Commit message" className="h-9 w-full shrink-0 rounded-lg border border-[var(--tsr-border-primary)] bg-[var(--tsr-bg-surface)] px-3 outline-none focus:border-[var(--tsr-interactive-primary)]" />
                <TsrButton type="primary" onClick={() => commit(commitMsg)} disabled={!commitMsg.trim() || !changes.some((c) => c.staged)}>
                  Commit {changes.filter((c) => c.staged).length || ''}
                </TsrButton>
              </div>
              {(['staged', 'unstaged'] as const).map((group) => {
                const list = changes.filter((c) => (group === 'staged' ? c.staged : !c.staged))
                return (
                  <div key={group} className="mb-4">
                    <div className="mb-1 flex items-center gap-2 t-p3 font-medium text-[var(--tsr-text-body)]">
                      {group === 'staged' ? 'Staged changes' : 'Changes'} <span className="rounded-full bg-[var(--tsr-bg-elevated)] px-1.5 normal-case">{list.length}</span>
                      {list.length > 0 && (
                        <button type="button" onClick={() => stageAll(group !== 'staged')} className="ml-auto font-medium normal-case text-[var(--tsr-interactive-link)] hover:underline">
                          {group === 'staged' ? 'Unstage all' : 'Stage all'}
                        </button>
                      )}
                    </div>
                    {list.length === 0 && <div className="text-[var(--tsr-text-subtle)]">{group === 'staged' ? 'Nothing staged.' : changes.length ? 'Everything is staged.' : 'Working tree clean.'}</div>}
                    {list.map((c) => {
                      const s = diffStat(head[c.name] ?? '', files.find((f) => f.name === c.name)?.value ?? '')
                      return (
                        <div key={c.name} className="group/ch flex h-8 items-center gap-2 rounded-md px-2 hover:bg-[var(--tsr-bg-muted)]">
                          <span className={`mono w-4 text-center t-p3 font-medium ${c.kind === 'added' ? 'text-[var(--tsr-success-strong)]' : c.kind === 'deleted' ? 'text-[var(--tsr-error-strong)]' : 'text-[var(--tsr-warning-strong)]'}`}>{c.kind[0].toUpperCase()}</span>
                          <button type="button" onClick={() => c.kind !== 'deleted' && open(`diff:${c.name}`)} className="min-w-0 flex-1 truncate text-left hover:underline">{c.name}</button>
                          <span className="mono t-p3 tabular text-[var(--tsr-text-subtle)]"><span className="text-[var(--tsr-success-strong)]">+{s.add}</span> <span className="text-[var(--tsr-error-strong)]">-{s.del}</span></span>
                          <button type="button" onClick={() => stage(c.name, !c.staged)} title={c.staged ? 'Unstage' : 'Stage'} className="flex h-6 w-6 items-center justify-center rounded text-[var(--tsr-text-body)] opacity-0 hover:bg-[var(--tsr-bg-elevated)] group-hover/ch:opacity-100"><Fa name={c.staged ? 'o-minus' : 'o-plus'} size={13} /></button>
                        </div>
                      )
                    })}
                  </div>
                )
              })}
              </>
            )}
            {changesView === 'history' &&
              [...history].reverse().map((e) => {
                const st = e.kind === 'edit' ? diffStat(e.before ?? '', e.after ?? '') : null
                const file = e.to ?? e.name
                const exists = files.some((f) => f.name === file)
                return (
                  <div key={e.id} data-hist={e.kind} className="flex items-start gap-2 border-b border-[var(--tsr-border-subtle)] py-2">
                    {e.who === 'ivy' ? <CompanyMark size={24} /> : <span className="t-l3 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--tsr-purple-surface)] text-[var(--tsr-purple-primary)]">{CANDIDATE.initials}</span>}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">
                        <span className="font-medium">{e.who === 'ivy' ? COMPANY : 'You'}</span>{' '}
                        {e.kind === 'setup' ? 'set up the project' : e.kind === 'commit' ? 'committed' : e.kind === 'edit' ? 'edited' : e.kind === 'create' ? 'created' : e.kind === 'delete' ? 'deleted' : 'renamed'}
                      </span>
                      {e.kind === 'commit' ? (
                        <span className="block truncate text-[var(--tsr-text-body)]" title={e.note}>{e.note}</span>
                      ) : e.kind !== 'setup' ? (
                        exists ? (
                          <button type="button" onClick={() => open(file)} title={file} className="mono block max-w-full truncate text-left t-p3 text-[var(--tsr-interactive-link)] hover:underline">
                            {e.kind === 'rename' ? `${base(e.name)} to ${base(file)}` : file}
                          </button>
                        ) : (
                          <span className="mono block truncate t-p3" title={file}>{file}</span>
                        )
                      ) : null}
                      <span className="flex items-center gap-2 t-p3 text-[var(--tsr-text-subtle)]">
                        {st && (
                          <span className="mono tabular">
                            <span className="text-[var(--tsr-success-strong)]">+{st.add}</span> <span className="text-[var(--tsr-error-strong)]">-{st.del}</span>
                          </span>
                        )}
                        {e.kind === 'commit' && <span className="mono text-[var(--tsr-interactive-link)]">{e.name}</span>}
                        {e.kind === 'setup' && <span>{e.note}</span>}
                        <span>{ago(e.at)}</span>
                      </span>
                    </span>
                  </div>
                )
              })}
          </div>
            )}
            {pane === 'search' && (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="px-3 pb-2 pt-3">
                  <label className="flex h-9 items-center gap-2 rounded border border-[var(--tsr-border-primary)] bg-[var(--tsr-bg-surface-muted)] px-2 text-[var(--tsr-text-subtle)] focus-within:border-[var(--tsr-interactive-primary)]">
                    <Fa name="o-magnifying-glass" size={13} />
                    <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search in files" className="min-w-0 flex-1 bg-transparent t-p2 text-[var(--tsr-text-primary)] outline-none placeholder:text-[var(--tsr-text-subtle)]" />
                  </label>
                </div>
                <div className="min-h-0 flex-1 overflow-auto px-2 pb-2">
                  {search && <div className="px-2 pb-1 t-p3 text-[var(--tsr-text-subtle)]">{hits.length} result{hits.length === 1 ? '' : 's'} in {new Set(hits.map((h) => h.name)).size} file{new Set(hits.map((h) => h.name)).size === 1 ? '' : 's'}</div>}
                  {hits.map((h, i) => (
                    <button key={i} type="button" onClick={() => goTo(h.name, h.line)} className="flex w-full items-start gap-2 rounded-md px-2 py-1 text-left hover:bg-[var(--tsr-bg-muted)]">
                      <span className="mono w-16 shrink-0 truncate t-p3 text-[var(--tsr-text-subtle)]">{base(h.name)}:{h.line}</span>
                      <span className="mono min-w-0 flex-1 truncate t-p3">{h.text}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {pane === 'outline' && (
              <div className="min-h-0 flex-1 overflow-auto px-2 py-2">
                <div className="px-2 pb-1 t-p3 text-[var(--tsr-text-subtle)]">{activeFile ? base(activeFile.name) : 'Open a file'}</div>
                {outline.length === 0 && activeFile && <div className="px-2 text-[var(--tsr-text-subtle)]">No symbols.</div>}
                {outline.map((s) => (
                  <button key={s.line} type="button" onClick={() => activeFile && goTo(activeFile.name, s.line)} className="flex h-7 w-full items-center gap-2 rounded-md px-2 text-left hover:bg-[var(--tsr-bg-muted)]" style={{ paddingLeft: 8 + s.depth * 14 }}>
                    <Fa name={activeFile?.language === 'markdown' ? 'o-hashtag' : 'o-code-bracket'} size={12} className="text-[var(--tsr-text-subtle)]" />
                    <span className="truncate">{s.name}</span>
                    <span className="mono ml-auto t-p4 text-[var(--tsr-text-subtle)]">{s.line}</span>
                  </button>
                ))}
              </div>
            )}
            </div>
            {/* Progress, in the bottom half. It keeps out of the files' blur during the walkthrough: it has its own. */}
            {progress && <div data-files-progress className={`part-keep flex min-h-0 flex-col border-t border-[var(--tsr-border-subtle)] ${progressFolded ? 'shrink-0' : 'flex-1 basis-0'}`}>{progress}</div>}
          </aside>
        )}
        {showFiles && !sidebar && !filesHost && (
          <button type="button" title="Show the files pane" onClick={() => setSidebar(true)} className="flex w-8 shrink-0 items-start justify-center border-r border-[var(--tsr-border-subtle)] pt-2 text-[var(--tsr-text-body)] hover:bg-[var(--tsr-bg-muted)]"><Fa name="o-document-duplicate" size={14} /></button>
        )}
        {/* Editor group */}
        <div data-spot={kindOf(active) === PREVIEW ? 'preview' : isTerminal(active) ? 'console' : 'editor'} className="@container flex min-w-0 flex-1 flex-col bg-[var(--tsr-bg-surface)]">

          {/* Tab strip */}
          <div className={`flex h-[53px] shrink-0 items-stretch border-b border-[var(--tsr-border-subtle)] ${fr('editor')}`}>
            {/* The tabs scroll sideways when they do not fit. An arrow shows at each end that has more: it fades the
                tabs under it and scrolls that way. New tab stays put after the tabs. */}
            <div className="relative flex min-w-0 flex-1 items-stretch">
              {tabMore.left && (
                <button type="button" data-tab-scroll="left" title="Earlier tabs" onClick={() => tabStrip.current?.scrollBy({ left: -240, behavior: 'smooth' })} className="absolute inset-y-0 left-0 z-10 flex w-10 items-center justify-start bg-linear-to-r from-[var(--tsr-bg-surface)] from-60% to-transparent pl-1 text-[var(--tsr-text-body)] hover:text-[var(--tsr-text-primary)]">
                  <Fa name="o-chevron-left" size={14} />
                </button>
              )}
              {tabMore.right && (
                <button type="button" data-tab-scroll="right" title="More tabs" onClick={() => tabStrip.current?.scrollBy({ left: 240, behavior: 'smooth' })} className="absolute inset-y-0 right-0 z-10 flex w-10 items-center justify-end bg-linear-to-l from-[var(--tsr-bg-surface)] from-60% to-transparent pr-1 text-[var(--tsr-text-body)] hover:text-[var(--tsr-text-primary)]">
                  <Fa name="o-chevron-right" size={14} />
                </button>
              )}
            <div ref={tabStrip} onScroll={measureTabs} className="flex min-w-0 flex-1 items-end overflow-x-auto [scrollbar-width:none]">
              {tabs.map((t) => {
                if (!isTerminal(t) && !isDiff(t) && !isNew(t) && kindOf(t) !== PREVIEW && t !== TESTS && t !== WHITEBOARD && kindOf(t) !== PROBLEMS && !files.some((x) => x.name === t)) return null
                const on = t === active
                const k = KIND(t)
                return (
                  // Each tab is a box with a hairline after it, so it is clear where one ends (v276, Mani on 3 Dec: "tabs have
                  // to be differentiable ... active with a slightly darker background, not with underline"). The open one
                  // is filled, with a bar along its top; the others are plain and fill a little on hover. 40 high, on the
                  // strip's foot (v290, Aswin: "the tab height to too much"); the strip keeps 53 for the buttons' 8.
                  <div key={t} data-tab={on ? 'active' : 'idle'} className={`group/tab relative flex h-10 shrink-0 items-center gap-1.5 border-r border-[var(--tsr-border-subtle)] pl-3 pr-1.5 t-p2 transition-colors duration-150 ${on ? '' : rv('tabs')} ${on ? 'bg-[var(--tsr-bg-elevated)] font-medium text-[var(--tsr-text-primary)]' : 'text-[var(--tsr-text-body)] hover:bg-[var(--tsr-bg-muted)] hover:text-[var(--tsr-text-primary)]'}`}>
                    {on && <span className="absolute inset-x-0 top-0 h-0.5 bg-[var(--tsr-interactive-primary)]" />}
                    <button type="button" data-act={'tab:' + t} onClick={() => setActive(t)} onAuxClick={(e) => e.button === 1 && close(t)} className="flex items-center gap-1.5">
                      {isTerminal(t) ? <span className="mono t-p3 font-medium">&gt;_</span> : t === WHITEBOARD ? <Fa name="o-pencil-square" size={13} /> : kindOf(t) === PREVIEW ? <Fa name="o-computer-desktop" size={13} /> : t === TESTS ? <Fa name="o-beaker" size={13} /> : kindOf(t) === PROBLEMS ? <Fa name="o-exclamation-circle" size={13} /> : isDiff(t) ? <Fa name="o-arrows-right-left" size={13} /> : isNew(t) ? <Fa name="o-plus" size={13} /> : <span className="mono rounded bg-[var(--tsr-bg-elevated)] px-1 t-p4 font-medium" style={{ color: k.color }}>{k.tag}</span>}
                      {label(t, files)}
                      {t === TESTS && run && !run.error && <span className={`ml-0.5 rounded-full px-1.5 t-p4 ${fails ? 'bg-[var(--tsr-error-surface)] text-[var(--tsr-error-strong)]' : 'bg-[var(--tsr-success-surface)] text-[var(--tsr-success-strong)]'}`}>{fails ? fails : '✓'}</span>}
                    </button>
                    <button type="button" onClick={() => close(t)} aria-label={`Close ${label(t, files)}`} className={`flex h-5 w-5 items-center justify-center rounded hover:bg-[var(--tsr-bg-elevated)] ${on ? '' : 'opacity-0 group-hover/tab:opacity-100'}`}>
                      <Fa name="o-x-mark" size={11} />
                    </button>
                  </div>
                )
              })}
            </div>
            </div>
            <button type="button" onClick={newTab} title="New tab" className={`flex w-9 shrink-0 items-center justify-center text-[var(--tsr-text-body)] hover:text-[var(--tsr-text-primary)] ${rv('tabs')}`}>
              <Fa name="o-plus" size={14} />
            </button>
            <div className={`relative flex shrink-0 items-center gap-1 px-2 text-[var(--tsr-text-body)] ${rv('tabs')}`}>
              <button type="button" title={sideVisible ? 'Close the side editor' : 'Split: open a second file to the side'} onClick={() => setSide(sideVisible ? null : (files.find((f) => f.name !== active && f.name.endsWith('.test.js'))?.name ?? files.find((f) => f.name !== active)?.name ?? null))} className={`flex h-9 w-9 items-center justify-center rounded-lg ${sideVisible ? 'bg-[var(--tsr-bg-accent)] text-[var(--tsr-interactive-link)]' : 'hover:bg-[var(--tsr-bg-muted)]'}`}><Fa name="o-rectangle-group" size={14} /></button>
              <button type="button" title="More" onClick={(e) => (e.stopPropagation(), setMore((v) => !v))} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--tsr-bg-muted)]"><Fa name="o-ellipsis-horizontal" size={14} /></button>
              {more && (
                <div className="absolute right-2 top-9 z-30 w-62 rounded-lg border border-[var(--tsr-bg-elevated)] bg-[var(--tsr-bg-surface-muted)] p-1 shadow-md">
                  <MenuItem label="Close other tabs" onClick={() => setTabs((t) => t.filter((x) => x === active))} />
                  <MenuItem label="Close all tabs" onClick={() => (setTabs([]), setActive('README.md'))} />
                  <MenuItem label="Reopen the starter tabs" onClick={() => setTabs([TERMINAL, 'README.md', 'src/App.jsx', PREVIEW, TESTS, WHITEBOARD])} />
                  <MenuItem label={sidebar ? 'Hide the files pane' : 'Show the files pane'} onClick={() => setSidebar((v) => !v)} />
                  <MenuItem label={wrap ? 'Turn word wrap off' : 'Turn word wrap on'} onClick={() => setWrap((v) => !v)} />
                </div>
              )}
              {/* Run tests, at the right end of the strip, after split and More (v291, Aswin: "move run test button to
                  extreme right"; v274 brought it from the middle of a bar along the bottom, "middle of nowhere"). */}
              <span data-spot="run" className={`ml-1 flex rounded-md ${rv('actions')}`}>
                <TsrButton data-act="run" icon="o-play" iconClass="text-[var(--tsr-success-strong)]" onClick={() => (!installed ? onOffPath?.({ kind: 'needs-install', from: 'run' }) : !devRunning ? onOffPath?.({ kind: 'needs-dev', from: 'run' }) : onRun())} disabled={!canRun || running || (!onOffPath && !installed)} title={!installed ? 'Run npm install first' : !devRunning ? 'Start the app first' : 'npm test'}>
                  Run tests
                </TsrButton>
              </span>
            </div>
          </div>

          {/* Off the path: the session's strip, between the tabs and the open pane. */}
          {guard}
          {/* Panes: the active tab, and the side editor when split. */}
          <div className={`flex min-h-0 flex-1 ${rv('editor')}`}>
            <div className="flex min-w-0 flex-1 flex-col">{renderPane(active, false)}</div>
            {sideVisible && (
              <div className="flex min-w-0 flex-1 flex-col border-l border-[var(--tsr-border-subtle)]">
                <div className="flex h-8 shrink-0 items-center gap-2 border-b border-[var(--tsr-border-subtle)] px-3 t-p3 text-[var(--tsr-text-body)]">
                  <span className="font-medium text-[var(--tsr-text-primary)]">{label(side, files)}</span> to the side
                  <button type="button" onClick={() => setSide(null)} aria-label="Close side editor" className="ml-auto flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--tsr-bg-elevated)]"><Fa name="o-x-mark" size={11} /></button>
                </div>
                {renderPane(side, true)}
              </div>
            )}
          </div>

          {/* Status row, 32 high, always one line (v282, Aswin on the row wrapping in Coding 3's narrower card: "this is not
              looking good"). The left part shrinks and is cut off; the right part keeps its size. What matters least goes
              first as the editor narrows: the indent and language, then the folder, then the commit count. */}
          <div data-status-row className={`flex h-8 shrink-0 items-center gap-2 overflow-hidden whitespace-nowrap border-t border-[var(--tsr-border-subtle)] px-4 t-p3 text-[var(--tsr-text-body)] ${fr('editor')}`}>
            <span className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
            {isTerminal(active) ? (
              <span className="mono t-p3">bash · {PROMPT.path}</span>
            ) : kindOf(active) === PREVIEW ? (
              <span>Preview · the app from your code</span>
            ) : active === TESTS ? (
              <span>Tests · output of the test script, read only</span>
            ) : active === WHITEBOARD ? (
              <span>Whiteboard · sketch your plan; it is kept with your work</span>
            ) : activeFile ? (
              <>
                <span className={activeFile.readOnly || locked ? 'text-[var(--tsr-warning-strong)]' : 'text-[var(--tsr-success-strong)]'}>{activeFile.readOnly || locked ? 'Read-only' : 'Editing'}</span>
                <Fa name="o-chevron-right" size={10} className="text-[var(--tsr-text-subtle)]" />
                <span>{base(activeFile.name)}</span>
                <Fa name="o-chevron-right" size={10} className="text-[var(--tsr-text-subtle)]" />
                <span className="tabular">Ln {pos.line}, Col {pos.col}</span>
                <span className="hidden @min-[1000px]:inline">· Spaces: 2 · {activeFile.name.endsWith('.jsx') ? 'JavaScript JSX' : { javascript: 'JavaScript', markdown: 'Markdown', json: 'JSON', css: 'CSS', html: 'HTML', plaintext: 'Plain text' }[activeFile.language]}</span>
              </>
            ) : (
              <span>{label(active, files)}</span>
            )}
            </span>
            <span className="ml-auto flex shrink-0 items-center gap-3">
              {/* A notice that was closed while its step is still missing waits here, as in an editor's status bar. */}
              {guardBell}
              <span className={flash ? 'text-[var(--tsr-success-strong)]' : ''}>{flash ? 'Saved' : savedAt ? `Autosaved ${ago(savedAt)}` : 'Autosave on'}</span>
              <button type="button" onClick={() => open(PROBLEMS)} className={`flex items-center gap-1 ${problems.length ? 'text-[var(--tsr-error-strong)]' : ''}`} title="Problems">
                <Fa name="o-x-circle" size={12} /> {problems.length}
              </button>
              {/* Where the work is and its branch (v274: from the bar along the bottom, now gone). */}
              <span className={`mono hidden items-center gap-1 @min-[860px]:flex ${rv('actions')}`}>
                <Fa name="o-folder" size={12} /> {PROMPT.path}
              </span>
              <button type="button" onClick={() => (setSidebar(true), setPane('changes'))} title="Changes" className={`mono flex items-center gap-1 hover:text-[var(--tsr-text-primary)] ${changes.length ? 'text-[var(--tsr-interactive-link)]' : ''} ${rv('actions')}`}>
                <Fa name="o-source-control" size={12} /> {PROMPT.branch}<span className="hidden @min-[720px]:inline"> · {commits.length} commit{commits.length === 1 ? '' : 's'}</span>{changes.length ? ` · ${changes.length} changed` : ''}
              </button>
              <button type="button" onClick={() => setWrap((v) => !v)} title={wrap ? 'Word wrap on' : 'Word wrap off'} className={`flex h-6 w-6 items-center justify-center rounded ${wrap ? 'bg-[var(--tsr-bg-accent)] text-[var(--tsr-interactive-link)]' : 'hover:bg-[var(--tsr-bg-muted)]'}`}><Fa name="o-bars-3-bottom-left" size={13} /></button>
            </span>
          </div>
        </div>

      </div>

      {/* Quick open */}
      {quick !== null && (
        <div className="fixed inset-0 z-40 flex items-start justify-center bg-[var(--tsr-bg-overlay-secondary)] pt-24" onClick={() => setQuick(null)}>
          <div className="w-[480px] rounded-lg border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] shadow-xl" onClick={(e) => e.stopPropagation()}>
            <input autoFocus value={quick} onChange={(e) => setQuick(e.target.value)} onKeyDown={(e) => (e.key === 'Enter' && quickHits[0] ? (open(quickHits[0].f.name), setQuick(null)) : e.key === 'Escape' ? setQuick(null) : undefined)} placeholder="Find a file or a help page" className="h-10 w-full border-b border-[var(--tsr-border-subtle)] px-3 t-p2 outline-none" />
            <div className="py-1">
              {quickHits.map(({ f, title }, i) => (
                <button key={f.name} type="button" onClick={() => (open(f.name), setQuick(null))} className={`flex h-9 w-full items-center gap-2 px-3 text-left t-p2 ${i === 0 ? 'bg-[var(--tsr-bg-muted)]' : 'hover:bg-[var(--tsr-bg-muted)]'}`}>
                  <span className="mono w-7 shrink-0 rounded bg-[var(--tsr-bg-elevated)] text-center t-p4 font-medium" style={{ color: KIND(f.name).color }}>{KIND(f.name).tag}</span>
                  {title && f.name.startsWith('help/') ? <><span className="truncate">{title}</span><span className="mono ml-auto shrink-0 t-p3 text-[var(--tsr-text-subtle)]">{f.name}</span></> : <span className="truncate">{f.name}</span>}
                </button>
              ))}
              {quickHits.length === 0 && <div className="px-3 py-2 t-p3 text-[var(--tsr-text-subtle)]">Nothing matches</div>}
            </div>
          </div>
        </div>
      )}

      {/* Context menu on the tree */}
      {menu && (
        <div className="fixed z-50 w-62 rounded-lg border border-[var(--tsr-bg-elevated)] bg-[var(--tsr-bg-surface-muted)] p-1 shadow-md" style={{ left: Math.min(menu.x, window.innerWidth - 220), top: Math.min(menu.y, window.innerHeight - 160) }} onClick={(e) => e.stopPropagation()}>
          {menu.file ? (
            <>
              <MenuItem label="Open" onClick={() => (open(menu.file!.name), setMenu(null))} />
              <MenuItem label="Open to the side" onClick={() => (setSide(menu.file!.name), setMenu(null))} />
              {changes.some((c) => c.name === menu.file!.name) && <MenuItem label="Show changes" onClick={() => (open(`diff:${menu.file!.name}`), setMenu(null))} />}
              <MenuItem label="Rename" disabled={STARTER_NAMES.has(menu.file.name)} hint={STARTER_NAMES.has(menu.file.name) ? 'starter file' : undefined} onClick={() => (setRenaming(menu.file!.name), setDraft(base(menu.file!.name)), setMenu(null))} />
              <MenuItem label="Delete" danger disabled={STARTER_NAMES.has(menu.file.name)} hint={STARTER_NAMES.has(menu.file.name) ? 'starter file' : undefined} onClick={() => (remove(menu.file!.name), setMenu(null))} />
            </>
          ) : menu.folder ? (
            <>
              <MenuItem label="New file here" onClick={() => (uncollapse(menu.folder!), setCreating({ kind: 'file', parent: menu.folder! }), setDraft(''), setMenu(null))} />
              <MenuItem label="New folder here" onClick={() => (uncollapse(menu.folder!), setCreating({ kind: 'folder', parent: menu.folder! }), setDraft(''), setMenu(null))} />
              <MenuItem label="Delete folder" danger disabled={files.some((f) => f.name.startsWith(menu.folder! + '/'))} hint={files.some((f) => f.name.startsWith(menu.folder! + '/')) ? 'not empty' : undefined} onClick={() => (removeFolder(menu.folder!), setMenu(null))} />
            </>
          ) : (
            <>
              <MenuItem label="New file" onClick={() => (setCreating({ kind: 'file', parent: '' }), setDraft(''), setMenu(null))} />
              <MenuItem label="New folder" onClick={() => (setCreating({ kind: 'folder', parent: '' }), setDraft(''), setMenu(null))} />
            </>
          )}
        </div>
      )}
    </div>
  )
}

function MenuItem({ label, onClick, danger, disabled, hint }: { label: string; onClick: () => void; danger?: boolean; disabled?: boolean; hint?: string }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`flex h-9 w-full items-center rounded px-3 text-left t-p2 hover:bg-[var(--tsr-bg-elevated)] disabled:opacity-50 disabled:hover:bg-transparent ${danger ? 'text-[var(--tsr-error-strong)]' : ''}`}>
      {label}
      {hint && <span className="ml-auto t-p4 text-[var(--tsr-text-subtle)]">{hint}</span>}
    </button>
  )
}

function Prompt() {
  return (
    <span className="whitespace-nowrap">
      <span className="text-[var(--tsr-success-strong)]">{PROMPT.user}</span> <span className="text-[var(--tsr-text-subtle)]">→</span> <span className="text-[var(--tsr-interactive-link)]">{PROMPT.path}</span> <span className="text-[var(--tsr-warning-strong)]">({PROMPT.branch})</span> <span className="text-[var(--tsr-text-primary)]">$</span>
    </span>
  )
}
