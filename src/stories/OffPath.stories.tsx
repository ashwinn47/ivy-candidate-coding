import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { GuardBell, GuardStrip, PATH_SAY, guardFor, type GuardKind } from '../OffPath'
import { ProjectMap } from '../ProjectMap'
import { TERMINAL } from '../Workspace'
import { PROJECT_MAP, STEPS, type StepId } from '../task'
import { Desk, Screen, act, type Step } from './desk'

// Off the path. The path is the seven steps in order. A candidate leaves it in three ways: a slip (a command
// the project does not have), an action a step too early (stopped), or an action that is allowed but worth a
// word (noted). Each time they get the same things: the terminal's own hint, a strip over the open pane, the
// step lit in Progress, a line in the thread, and Ivy saying it once per kind.
// The stories go from the whole to the parts to the real thing: how it works on one page, each part alone,
// the notice standing on the workspace, every case in the real session, and the moments the presenter's bar plays.
const meta = { title: 'Candidate app/Off the path', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

// Every notice, with what brings it up and the step it sends the candidate back to.
const KINDS: { kind: GuardKind; when: string; next: StepId }[] = [
  { kind: 'needs-install', when: 'npm test, npm run dev or Run tests, before npm install', next: 'install' },
  { kind: 'needs-dev', when: 'Run tests, before the app is running', next: 'dev' },
  { kind: 'needs-run', when: 'Submit, before any test run', next: 'test' },
  { kind: 'edit-early', when: 'Code changed, before the first test run', next: 'test' },
  { kind: 'unknown', when: 'Two commands in a row the project does not have', next: 'install' },
]
const HEAD = 't-l2 text-[var(--tsr-text-subtle)]'
const ROW = 'grid grid-cols-[minmax(0,1fr)_88px_minmax(0,2fr)_minmax(0,1.4fr)] items-center gap-6 border-t border-[var(--tsr-border-subtle)] py-3'

// The whole of it on one page, built from the real parts: the path, then one row per notice.
export const HowItWorks: Story = {
  name: 'How it works',
  render: () => (
    <div className="min-h-screen bg-[var(--tsr-bg-surface)] px-8 py-6 text-[var(--tsr-text-body)]">
      <div className={HEAD}>The path</div>
      <ol data-path className="mt-2 mb-8 flex flex-wrap gap-x-6 gap-y-1 t-p2">
        {STEPS.map((st, i) => (
          <li key={st.id} className="flex items-baseline gap-2">
            <span className="t-p3 tabular-nums text-[var(--tsr-text-subtle)]">{i + 1}</span>
            {st.title}
          </li>
        ))}
      </ol>
      <div className={`${ROW} border-t-0 ${HEAD}`}>
        <span>The candidate</span>
        <span>The app</span>
        <span>The strip</span>
        <span>Ivy, once</span>
      </div>
      {KINDS.map(({ kind, when, next }) => {
        const g = guardFor(kind, next)
        return (
          <div key={kind} data-kind={kind} className={ROW}>
            <span className="t-p2">{when}</span>
            <span className="t-p2 font-medium">{g.level === 'blocked' ? 'Stops it' : 'Notes it'}</span>
            <div className="overflow-hidden rounded-lg border border-[var(--tsr-border-subtle)]">
              <GuardStrip guard={g} onAction={() => {}} onClose={() => {}} />
            </div>
            <span className="t-p3">{PATH_SAY[kind]}</span>
          </div>
        )
      })}
      <div data-kind="submit-open" className={ROW}>
        <span className="t-p2">Submit, with tasks still open</span>
        <span className="t-p2 font-medium">Asks first</span>
        <span className="t-p2">A dialog lists the open tasks: Keep working, or Submit anyway</span>
        <span className="t-p3">{PATH_SAY['submit-open']}</span>
      </div>
    </div>
  ),
}

// The parts, each on its own.
export const Strips: Story = {
  name: 'Part: the strip, every notice',
  render: () => (
    <div className="mx-auto flex max-w-[960px] flex-col gap-4 p-6">
      {KINDS.map(({ kind, next }) => (
        <div key={kind} className="overflow-hidden rounded-lg border border-[var(--tsr-border-subtle)]">
          <GuardStrip guard={guardFor(kind, next)} onAction={() => {}} onClose={() => {}} />
        </div>
      ))}
    </div>
  ),
}
// The strip and its bell together: close the strip and the bell waits; press the bell and the strip is back.
function StripAndBell() {
  const [shut, setShut] = useState(false)
  const g = guardFor('needs-install', 'install')
  return (
    <div className="mx-auto max-w-[960px] p-6">
      <div className="h-[49px] overflow-hidden rounded-lg border border-[var(--tsr-border-subtle)]">{!shut && <GuardStrip guard={g} onAction={() => {}} onClose={() => setShut(true)} />}</div>
      <div className="mt-4 flex h-6 items-center justify-end t-p4 text-[var(--tsr-text-subtle)]">
        <GuardBell guard={g} shut={shut} onOpen={() => setShut(false)} />
      </div>
    </div>
  )
}
export const Bell: Story = { name: 'Part: the bell, showing and waiting', render: () => <StripAndBell /> }
export const BellWaiting: Story = { name: 'Part: the bell after the strip is closed', render: () => <StripAndBell />, play: act({ click: '[data-act="guard-close"] button' }) }
// Progress with the step a notice points at: the group opens, its bar and the item turn to the warning colour.
const lit = (name: string, wanted: StepId, done: Record<string, boolean>): Story => ({
  name,
  render: () => (
    <div className="m-6 w-[328px] border border-[var(--tsr-border-subtle)]">
      <ProjectMap map={PROJECT_MAP} done={done} wanted={wanted} />
    </div>
  ),
})
export const LitInstall = lit('Part: Progress points at Install', 'install', {})
export const LitDev = lit('Part: Progress points at Start the app', 'dev', { install: true })
export const LitTests = lit('Part: Progress points at Run the tests', 'test', { install: true, dev: true, preview: true })

// The notice standing on the workspace, without the session around it: strip, bell, Progress.
export const OnDeskStopped: Story = { name: 'Workspace: stopped, install first', render: () => <Desk notice="needs-install" installed={false} devRunning={false} open={TERMINAL} /> }
export const OnDeskDev: Story = { name: 'Workspace: stopped, start the app first', render: () => <Desk notice="needs-dev" devRunning={false} open={TERMINAL} /> }
export const OnDeskNoted: Story = { name: 'Workspace: noted, code changed early', render: () => <Desk notice="edit-early" open="src/App.jsx" /> }
export const OnDeskShut: Story = { name: 'Workspace: strip closed, the bell waits', render: () => <Desk notice="needs-install" noticeShut installed={false} devRunning={false} open={TERMINAL} /> }
export const OnDeskShowMe: Story = { name: 'Workspace: Show me puts the command on the prompt', render: () => <Desk notice="needs-install" installed={false} devRunning={false} />, play: act({ click: '[data-act="back-on-path"]' }) }

// In the real session. Each story opens it at a step and does the off-path thing.
const at = (name: string, from: number, ...steps: Step[]): Story => ({ name, render: () => <Screen from={from} />, play: act(...steps) })
const TAB = '[data-act="tab:terminal:1"]'
const TERM = 'input[aria-label="Terminal"]'
const type = (cmd: string): Step[] => [{ click: TAB }, { into: TERM, type: `${cmd}{Enter}` }]

// A slip: one mistyped command. The terminal answers in its own words and adds the closest real command.
export const Slip = at('Slip: one wrong command', 5, ...type('npm instal'))
// The next command is wrong too: now the strip, the step in Progress, and Ivy.
export const SlipTwice = at('Slip twice: the strip and Ivy', 5, ...type('npm instal'), { wait: 400 }, ...type('npm run biuld'))
export const ShowMe = at("Show me: Ivy's pointer types the command, you press Enter", 5, ...type('npm instal'), { wait: 400 }, ...type('npm run biuld'), { wait: 600 }, { click: '[data-act="back-on-path"]' })

// Blocked: the action needs an earlier step, so it does not happen.
export const TestsBeforeInstall = at('Blocked: npm test before install', 5, ...type('npm test'))
export const RunBeforeInstall = at('Blocked: Run tests before install', 5, { click: '[data-act="run"]' })
export const DevBeforeInstall = at('Blocked: npm run dev before install', 5, ...type('npm run dev'))
// The strip's Run tests: her pointer goes to the button and presses it, then the tests run.
export const RunByIvy = at("Run tests from the strip: Ivy's pointer presses it", 7, { click: '[data-act="submit"]' }, { wait: 800 }, { click: '[data-act="back-on-path"]' })
export const RunBeforeApp = at('Blocked: Run tests before the app runs', 6, { click: '[data-act="run"]' })
export const SubmitBeforeRun = at('Blocked: Submit before a test run', 7, { click: '[data-act="submit"]' })

// Warned: allowed, and said.
export const EditBeforeRun = at('Warned: code changed before the first run', 7, { click: '[data-act="tab:src/App.jsx"]' }, { line: 'export default function App' }, { wait: 500, code: ' // note' })
export const SubmitOpenTasks = at('Warned: Submit with tasks still open', 9, { click: '[data-act="submit"]' })

// Closing the strip does not lose the notice.
const CLOSE: Step = { click: '[data-act="guard-close"] button' }
export const Closed = at('Closed: the bell waits, the step stays lit', 5, ...type('npm test'), { wait: 600 }, CLOSE)
export const BellBack = at('Closed: the bell brings the strip back', 5, ...type('npm test'), { wait: 600 }, CLOSE, { wait: 600 }, { click: '[data-guard-bell="waiting"]' })
export const TryAgain = at('Closed: trying again brings it back too', 5, ...type('npm test'), { wait: 600 }, CLOSE, { wait: 600 }, ...type('npm test'))
// Back on the path: Show me, run the command, and the notice goes when the step is done.
export const BackOnPath = at('Back on the path: the notice goes', 5, ...type('npm test'), { wait: 600 }, { click: '[data-act="back-on-path"]' }, { wait: 6500 }, { into: TERM, type: '{Enter}' })

// Played by the presenter's bar (v, then Next): the candidate goes wrong first and comes back by the strip.
// The bar and its off-path switch keep their setting between stories, so each story puts them where it needs them.
const played = (name: string, from: number, detours = true): Story => ({
  name,
  render: () => <Screen from={from} />,
  play: async (ctx: { canvasElement: HTMLElement }) => {
    const doc = ctx.canvasElement.ownerDocument
    const until = async (sel: string, ms = 8000) => {
      for (let i = 0; i < ms / 100 && !doc.querySelector(sel); i++) await new Promise((r) => setTimeout(r, 100))
      return doc.querySelector<HTMLElement>(sel)
    }
    await until(TAB)
    await act({ wait: 600 })(ctx)
    if (!doc.querySelector('[data-off-path]')) await act({ key: 'v' })(ctx)
    const sw = await until('[data-off-path]', 3000)
    if (sw && sw.dataset.offPath !== (detours ? 'on' : 'off')) await act({ click: '[data-off-path]' })(ctx)
    await act({ wait: 300 }, { click: '[aria-label="Next step"]' })(ctx)
  },
})
export const PlayedInstall = played('Played: install, after two wrong commands', 5)
export const PlayedDev = played('Played: start the app, after Run tests too early', 6)
export const PlayedRun = played('Played: run the tests, after Submit too early', 7)
export const PlayedTasks = played('Played: task 2, after Submit with tasks open', 9)
export const PlayedStraight = played('Played with the switch off: straight down the path', 5, false)
