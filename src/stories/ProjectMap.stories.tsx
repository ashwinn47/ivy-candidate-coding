import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { ProjectMap } from '../ProjectMap'
import { PROJECT_MAP } from '../task'
import { Screen, act } from './desk'

// The project map (v79): the whole task as a checklist at the top of the chat pane. Groups fold, the group in
// hand is open, items are numbered 1.1, 1.2 and show done, in progress or to do.
const meta = { title: 'Candidate app/Project map' } satisfies Meta
export default meta
type Story = StoryObj

const ALL = PROJECT_MAP.flatMap((g) => g.items.map((it) => it.id))
// The first `n` items of the map done, in order.
const upTo = (n: number) => Object.fromEntries(ALL.slice(0, n).map((id) => [id, true]))
const map = (name: string, done: Record<string, boolean>, wanted?: string): Story => ({
  name,
  render: () => (
    <div className="w-[328px] border border-[var(--tsr-border-subtle)]">
      <ProjectMap map={PROJECT_MAP} done={done} wanted={wanted} />
    </div>
  ),
})

export const Start = map('At the start: setting up', {})
export const SetupPart = map('Setting up, two done', upTo(2))
export const TicketOne = map('Ticket 1 in progress', upTo(5))
// Tests pass in any order: the item in progress is the first one still open.
export const OutOfOrder = map('Tests passed out of order', { ...upTo(5), [ALL[6]]: true })
export const MoveOn = map('Ticket 1 passes: move on', upTo(8))
export const TicketThree = map('Ticket 3 in progress', upTo(16))
export const HandIn = map('Hand in', upTo(19))
export const Everything = map('Everything done', upTo(ALL.length))
// Folded (v93): a click on the grey line folds the map down to that line; another opens it. Try it.
export const Folding: Story = {
  name: 'Folded to its grey line (click it)',
  render: () => {
    const [folded, setFolded] = useState(true)
    return (
      <div className="flex h-[360px] w-[264px] flex-col justify-end border border-[var(--tsr-border-subtle)]">
        <ProjectMap map={PROJECT_MAP} done={upTo(5)} folded={folded} onFold={setFolded} />
      </div>
    )
  },
}

// Off the path (v78): the item the candidate is sent back to, or the group's item in progress.
export const SentBack = map('Off the path: sent back to an item', upTo(1), 'dev')
export const SentBackGroup = map('Off the path: sent back to a ticket', upTo(5), 't1')

// In the app: at the top of the chat pane, over the thread.
export const InTheApp: Story = { name: 'In the app, at the start', parameters: { layout: 'fullscreen' }, render: () => <Screen from={5} /> }
export const InTheAppTicket: Story = { name: 'In the app, on ticket 1', parameters: { layout: 'fullscreen' }, render: () => <Screen from={8} /> }
export const ByHand: Story = { name: 'In the app, a finished group opened by hand', parameters: { layout: 'fullscreen' }, render: () => <Screen from={9} />, play: act({ click: '[data-group="setup"] > button' }) }
