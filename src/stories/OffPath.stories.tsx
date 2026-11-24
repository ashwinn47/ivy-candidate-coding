import type { Meta, StoryObj } from '@storybook/react-vite'
import { Screen, act, type Step } from './desk'

// Off the path (v78). The path is the seven steps in order. These are the ways a candidate leaves it and what
// they get each time: a hint in the terminal, a strip over the open pane, the step lit in Progress, a note in
// the thread, and Ivy saying it once. Each story opens the real session and does the off-path thing.
const meta = { title: 'Candidate app/Off the path', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

const at = (name: string, from: number, ...steps: Step[]): Story => ({ name, render: () => <Screen from={from} />, play: act(...steps) })
const TAB = '[data-act="tab:terminal:1"]'
const TERM = 'input[aria-label="Terminal"]'
const type = (cmd: string): Step[] => [{ click: TAB }, { into: TERM, type: `${cmd}{Enter}` }]

// A slip: one mistyped command. The terminal answers in its own words and adds the closest real command.
export const Slip = at('Slip: one wrong command', 5, ...type('npm instal'))
// The next command is wrong too: now the strip, the step in Progress, and Ivy.
export const SlipTwice = at('Slip twice: the strip and Ivy', 5, ...type('npm instal'), { wait: 400 }, ...type('npm run biuld'))
export const ShowMe = at('Show me: the command put on the prompt', 5, ...type('npm instal'), { wait: 400 }, ...type('npm run biuld'), { wait: 600 }, { click: '[data-act="back-on-path"]' })

// Blocked: the action needs an earlier step, so it does not happen.
export const TestsBeforeInstall = at('Blocked: npm test before install', 5, ...type('npm test'))
export const RunBeforeInstall = at('Blocked: Run tests before install', 5, { click: '[data-act="run"]' })
export const DevBeforeInstall = at('Blocked: npm run dev before install', 5, ...type('npm run dev'))
export const RunBeforeApp = at('Blocked: Run tests before the app runs', 6, { click: '[data-act="run"]' })
export const SubmitBeforeRun = at('Blocked: Submit before a test run', 7, { click: '[data-act="submit"]' })

// Warned: allowed, and said.
export const EditBeforeRun = at('Warned: code changed before the first run', 7, { click: '[data-act="tab:src/App.jsx"]' }, { line: 'export default function App' }, { wait: 500, code: ' // note' })
export const SubmitOpenTickets = at('Warned: Submit with tickets still open', 9, { click: '[data-act="submit"]' })
