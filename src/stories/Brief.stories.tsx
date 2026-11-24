import type { Meta, StoryObj } from '@storybook/react-vite'
import { ProjectMap } from '../ProjectMap'
import { Markdown } from '../Markdown'
import { PROJECT_MAP, STARTER } from '../task'
import { Screen, act, type Step } from './desk'

// The walkthrough of the brief (v80). Ivy goes through the README a part at a time: she scrolls to it, lights
// it, says one line and waits for "Got it". A part that is work to do then travels to the project map and
// becomes its group there. The stories open the real session at the walkthrough and press "Got it" so far.
const meta = { title: 'Candidate app/Brief walkthrough', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

const GOT: Step = { click: '[data-act="got-it"]', within: 40000 }
const after = (name: string, confirmed: number): Story => ({ name, render: () => <Screen from={4} />, play: act(...Array.from({ length: confirmed }, () => [GOT, { wait: 900 }]).flat()) })

export const First = after('1. The brief: waiting for Got it', 0)
export const GettingStarted = after('2. Getting started', 1)
export const SetupLands = after('3. Get set up has landed on the map', 2)
export const TicketOne = after('4. Ticket 1', 3)
export const TicketsLanding = after('6. Two tickets on the map', 5)
export const LastStop = after('7. If time allows, and Tests', 6)
export const Over = after('After the brief: the whole map', 7)

const README = STARTER.find((f) => f.name === 'README.md')!.value
// The README on its own with a part in focus, as the walkthrough shows it.
export const FocusOnly: Story = {
  name: 'README: a part in focus',
  render: () => (
    <div className="h-screen overflow-auto bg-[var(--tsr-bg-surface)]">
      <div className="mx-auto max-w-[780px] px-5 py-3">
        <Markdown source={README} focus={['ticket-2']} onConfirm={() => {}} />
      </div>
    </div>
  ),
}
export const FocusTwo: Story = {
  name: 'README: two parts in focus, read only',
  render: () => (
    <div className="h-screen overflow-auto bg-[var(--tsr-bg-surface)]">
      <div className="mx-auto max-w-[780px] px-5 py-3">
        <Markdown source={README} focus={['ticket-4', 'tests']} />
      </div>
    </div>
  ),
}
// The map while it fills: the groups that have landed so far, the last one open.
export const MapFilling: Story = {
  name: 'Map: filling as the brief is read',
  parameters: { layout: 'centered' },
  render: () => (
    <div className="w-[328px] border border-[var(--tsr-border-subtle)]">
      <ProjectMap map={PROJECT_MAP.slice(0, 3)} done={{}} fresh="t2" />
    </div>
  ),
}
