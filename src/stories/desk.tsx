import { useEffect, useRef, useState } from 'react'
import { userEvent } from 'storybook/test'
import { Workspace, TERMINAL, TESTS, type Hand } from '../Workspace'
import { TestsPane } from '../Tests'
import { Session, type Walk } from '../Session'
import { foldCallOut } from '../RealTime'
import { ProjectMap } from '../ProjectMap'
import { GuardBell, GuardStrip, guardFor, type GuardKind } from '../OffPath'
import { DEMO_EDITS, DEMO_FILE, PROJECT_MAP, STARTER, STEPS, TASKS, type File, type RunResult } from '../task'

// The workspace on its own, without the session around it: the stories drive it the way the session does.
// `fixed` is how many tasks are already fixed in the code, `broken` puts a syntax error in App.jsx.
export const startFiles = (fixed = 0, broken = false): File[] => {
  let code = STARTER.find((f) => f.name === DEMO_FILE)!.value
  for (const edits of DEMO_EDITS.slice(0, fixed)) for (const e of edits) code = code.replace(e.find, () => e.replace)
  if (broken) code = code.replace('return (', 'return ((')
  return STARTER.map((f) => (f.name === DEMO_FILE ? { ...f, value: code } : f))
}

// A finished run with the first `fixed` tasks passing.
export const runResult = (fixed: number): RunResult => ({
  tests: [
    { name: 'shows every book on load', group: 'Baseline', pass: true },
    ...TASKS.flatMap((t, i) => t.tests.map((name) => ({ name, group: t.group, pass: i < fixed, detail: i < fixed ? undefined : 'AssertionError: expected the list to change' }))),
  ],
  log: [],
  ms: 840,
})

export type DeskProps = {
  open?: string
  fixed?: number
  broken?: boolean
  installed?: boolean
  devRunning?: boolean
  locked?: boolean
  running?: boolean
  ran?: boolean
  showLeave?: boolean
  // The walkthrough's parts on screen; leave out for the whole workspace.
  reveal?: string[]
  // An off-path notice standing over the workspace: its strip, its bell, and its step lit in Progress.
  // `noticeShut` starts with the strip closed, so the bell is the way back.
  notice?: GuardKind
  noticeShut?: boolean
}

export function Desk({ open = 'README.md', fixed = 0, broken = false, installed = true, devRunning = true, locked = false, running = false, ran = false, showLeave = false, reveal, notice, noticeShut = false }: DeskProps) {
  const [files, setFiles] = useState<File[]>(() => startFiles(fixed, broken))
  const [active, setActive] = useState(open)
  const [inst, setInst] = useState(installed)
  const [dev, setDev] = useState(devRunning)
  const result = ran ? runResult(fixed) : null
  const taskAt = Math.min(fixed, TASKS.length - 1)
  // The notice the session would raise here: `next` is the first step this desk has not done.
  const [shut, setShut] = useState(noticeShut)
  const hand = useRef<Hand | null>(null)
  const done: Record<string, boolean> = { install: inst, dev: dev, preview: dev, test: ran }
  const guard = notice ? guardFor(notice, (STEPS.find((st) => !done[st.id]) ?? STEPS[0]).id) : null
  const standing = guard && !done[guard.step] ? guard : null
  // Show me puts the command on the prompt, as the session does.
  const wayBack = () => {
    if (!standing?.action?.cmd) return
    setActive(TERMINAL)
    window.setTimeout(() => hand.current?.typeCmd(standing.action!.cmd!), 80)
  }
  return (
    <div className="flex h-screen bg-[var(--tsr-bg-surface)]">
      <Workspace
        files={files}
        active={active}
        setActive={setActive}
        onEdit={(name, value) => setFiles((fs) => fs.map((f) => (f.name === name && !f.readOnly ? { ...f, value } : f)))}
        onFiles={setFiles}
        run={result}
        onRun={() => setActive(TESTS)}
        testsPane={<TestsPane running={running ? { at: 0, result: null, taskAt } : null} last={result && !running ? { result, taskAt } : null} taskAt={taskAt} stale={false} installed={inst} onProceed={() => {}} />}
        onLeave={() => {}}
        showLeave={showLeave}
        onSubmit={() => {}}
        canSubmit={!locked && !running && ran}
        submitLabel="Submit"
        running={running}
        locked={locked}
        canRun={!locked}
        showFiles
        elapsed="04:12"
        onToggleChat={() => {}}
        installed={inst}
        devRunning={dev}
        onAction={(k) => (k === 'install' ? setInst(true) : k === 'dev' ? setDev(true) : undefined)}
        reveal={reveal ? new Set(reveal) : null}
        hand={hand}
        guard={standing && !shut && <GuardStrip guard={standing} onAction={wayBack} onClose={() => setShut(true)} />}
        guardBell={standing && <GuardBell guard={standing} shut={shut} onOpen={() => setShut(false)} />}
        progress={notice ? <ProjectMap map={PROJECT_MAP} done={done} wanted={standing?.step} /> : undefined}
      />
    </div>
  )
}

// The real session, opened at one step of its flow.
// `walk` fixes which way the walkthrough goes: the chat opens when Ivy introduces it, or her words stay large to the end.
export function Screen({ from, walk }: { from: number; walk?: Walk }) {
  // A story that folded the call-out does not leave it folded for the next one.
  useEffect(() => foldCallOut(false), [from])
  return (
    <div className="h-screen">
      <Session key={from} demo={false} from={from} walk={walk} />
    </div>
  )
}

// A camera stream for the stories that show the candidate's own picture.
export function useCamera() {
  const [stream, setStream] = useState<MediaStream | null>(null)
  useEffect(() => {
    let st: MediaStream | null = null
    let dead = false
    navigator.mediaDevices
      ?.getUserMedia({ video: true, audio: false })
      .then((s) => (dead ? s.getTracks().forEach((t) => t.stop()) : ((st = s), setStream(s))))
      .catch(() => {})
    return () => ((dead = true), st?.getTracks().forEach((t) => t.stop()))
  }, [])
  return stream
}

// What a story does once it is on screen, one step after another: press something, type into something, press a
// key, or wait. `click` and `into` are CSS selectors; `text:Label` finds the button or row with exactly that label, `has:Label` one whose label contains it.
// `line` puts the caret on the line of code that contains the given text.
// `code` types text into the code editor where its caret is.
// `within` is how long to wait for the thing to press, when it only shows after Ivy has spoken (4 seconds if left out).
export type Step = { click?: string; within?: number; right?: string; line?: string; code?: string; into?: string; type?: string; key?: string; wait?: number }
const middle = (el: HTMLElement) => {
  const r = el.getBoundingClientRect()
  return { clientX: Math.round(r.left + Math.min(r.width / 2, 120)), clientY: Math.round(r.top + r.height / 2) }
}
export const act =
  (...steps: Step[]) =>
  async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const doc = canvasElement.ownerDocument
    const find = async (sel: string, within = 4000): Promise<HTMLElement | null> => {
      for (let i = 0; i < within / 100; i++) {
        const labelled = (ok: (label: string) => boolean) => [...doc.querySelectorAll<HTMLElement>('button, [role=menuitem], [role=tab]')].find((b) => ok(b.innerText.trim())) ?? null
        const el = sel.startsWith('text:') ? labelled((l) => l === sel.slice(5)) : sel.startsWith('has:') ? labelled((l) => l.includes(sel.slice(4))) : doc.querySelector<HTMLElement>(sel)
        if (el && !(el as HTMLButtonElement).disabled) return el
        await new Promise((r) => setTimeout(r, 100))
      }
      // Something the story meant to press is not there: say so where a check can read it.
      const w = doc.defaultView as (Window & { __missing?: string[] }) | null
      if (w) (w.__missing ??= []).push(sel)
      return null
    }
    const user = userEvent.setup({ document: doc })
    for (const s of steps) {
      if (s.wait) await new Promise((r) => setTimeout(r, s.wait))
      if (s.click) {
        const el = await find(s.click, s.within)
        if (el) await user.click(el)
      }
      // A right click and a click in the code go where the pointer is, so they are sent with a place on screen.
      if (s.right) {
        const el = await find(s.right)
        if (el) el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, ...middle(el) }))
      }
      if (s.line) {
        let el: HTMLElement | null = null
        for (let i = 0; i < 60 && !el; i++) {
          el = [...doc.querySelectorAll<HTMLElement>('.monaco-editor .view-line')].find((l) => l.innerText.includes(s.line!)) ?? null
          if (!el) await new Promise((r) => setTimeout(r, 100))
        }
        if (el) {
          const at = { bubbles: true, cancelable: true, button: 0, buttons: 1, ...middle(el) }
          el.dispatchEvent(new PointerEvent('pointerdown', { ...at, pointerId: 1, pointerType: 'mouse' }))
          el.dispatchEvent(new MouseEvent('mousedown', at))
          el.dispatchEvent(new PointerEvent('pointerup', { ...at, buttons: 0, pointerId: 1, pointerType: 'mouse' }))
          el.dispatchEvent(new MouseEvent('mouseup', { ...at, buttons: 0 }))
        }
      }
      // Typing in the code goes through the editor itself: made-up key presses do not reach it.
      if (s.code) {
        type Editors = { editor: { getEditors: () => { getPosition: () => { lineNumber: number; column: number } | null; executeEdits: (by: string, edits: unknown[]) => void }[] } }
        const monaco = (doc.defaultView as (Window & { monaco?: Editors }) | null)?.monaco
        const ed = monaco?.editor.getEditors()[0]
        const at = ed?.getPosition()
        if (ed && at) ed.executeEdits('story', [{ range: { startLineNumber: at.lineNumber, startColumn: at.column, endLineNumber: at.lineNumber, endColumn: at.column }, text: s.code }])
        else ((doc.defaultView as (Window & { __missing?: string[] }) | null)!.__missing ??= []).push('code editor')
      }
      if (s.into) {
        const el = await find(s.into)
        if (el) await user.type(el, s.type ?? '')
      }
      if (s.key) await user.keyboard(s.key)
    }
  }
