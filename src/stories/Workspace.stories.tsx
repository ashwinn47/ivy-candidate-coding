import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useState } from 'react'
import { TestsPane, type Running } from '../Tests'
import { Preview } from '../Preview'
import { Markdown } from '../Markdown'
import { STARTER, TASKS, type RunResult } from '../task'
import { RUN_MS } from '../testrun'

// The parts of the workspace that are the app's own: the Tests tab in each of its states, the README as the
// candidate reads it, and the running app in the Preview tab.
const meta = { title: 'Candidate app/Workspace parts', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

// A finished run with the first `fixed` tickets passing.
const result = (fixed: number): RunResult => ({
  tests: [
    { name: 'shows every book on load', group: 'Baseline', pass: true },
    ...TASKS.flatMap((t, i) => t.tests.map((name) => ({ name, group: t.group, pass: i < fixed, detail: i < fixed ? undefined : 'AssertionError: expected the list to change' }))),
  ],
  log: [],
  ms: 840,
})
const broken: RunResult = { tests: [], log: [], ms: 120, error: "src/App.jsx (14:6): Unexpected token, expected ')'" }

function Pane({ children }: { children: React.ReactNode }) {
  return <div className="flex h-screen flex-col bg-[var(--tsr-bg-surface)]">{children}</div>
}
const tests = (name: string, props: { last: { result: RunResult; taskAt: number } | null; taskAt: number; installed?: boolean; stale?: boolean }): Story => ({
  name,
  render: () => (
    <Pane>
      <TestsPane running={null} last={props.last} taskAt={props.taskAt} stale={props.stale ?? false} installed={props.installed ?? true} onProceed={() => {}} />
    </Pane>
  ),
})

export const TestsNotInstalled = tests('Tests: before install', { last: null, taskAt: 0, installed: false })
export const TestsNotRun = tests('Tests: not run', { last: null, taskAt: 0 })
export const TestsFailing = tests('Tests: ticket 1 failing', { last: { result: result(0), taskAt: 0 }, taskAt: 0 })
export const TestsTicketPassed = tests('Tests: ticket 1 passes, proceed', { last: { result: result(1), taskAt: 0 }, taskAt: 0 })
export const TestsStale = tests('Tests: code changed since the run', { last: { result: result(1), taskAt: 1 }, taskAt: 1, stale: true })
export const TestsAllPass = tests('Tests: all tickets pass', { last: { result: result(3), taskAt: 2 }, taskAt: 2 })
export const TestsCompileError = tests('Tests: the code does not compile', { last: { result: broken, taskAt: 0 }, taskAt: 0 })

// A run as it plays: every step spins for the length of a run, then the result shows. It starts over on its own.
export const TestsRunning: Story = {
  name: 'Tests: a run in progress',
  render: () => {
    const [running, setRunning] = useState<Running | null>({ at: 0, result: null, taskAt: 0 })
    useEffect(() => {
      const t = window.setTimeout(() => setRunning((r) => (r ? null : { at: Date.now(), result: null, taskAt: 0 })), running ? RUN_MS : 4000)
      return () => window.clearTimeout(t)
    }, [running])
    return (
      <Pane>
        <TestsPane running={running} last={running ? null : { result: result(0), taskAt: 0 }} taskAt={0} stale={false} installed onProceed={() => {}} />
      </Pane>
    )
  },
}

// The brief: the README of the project, with the picture under each ticket that has tests.
export const Readme: Story = {
  name: 'README',
  render: () => (
    <div className="h-screen overflow-auto bg-[var(--tsr-bg-surface)]">
      <div className="mx-auto max-w-[760px] px-8 py-6">
        <Markdown source={STARTER.find((f) => f.name === 'README.md')!.value} />
      </div>
    </div>
  ),
}

// The project as it runs in the Preview tab, built from the starter files in the sandbox.
export const RunningApp: Story = {
  name: 'Preview: the app',
  render: () => (
    <Pane>
      <Preview files={STARTER} />
    </Pane>
  ),
}
