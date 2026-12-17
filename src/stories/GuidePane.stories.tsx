import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { IvyPane } from '../IvyChoice'
import type { IvyId } from '../ivys'
import { playSample } from '../sample'

// Who takes the candidate through it (v330 to v344): a press plays that one's voice and puts them on; closing the pane
// keeps it, so there is no Confirm.
const meta = { title: 'Candidate app/Choose your guide', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

function Pane({ offer, start = 'ivy' }: { offer?: boolean; start?: IvyId }) {
  const [chosen, setChosen] = useState<IvyId>(start)
  return (
    <aside className="flex h-screen w-[400px] flex-col border-r border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">
      <IvyPane offer={offer} chosen={chosen} onPick={(id) => (setChosen(id), playSample(id))} onClose={() => {}} />
    </aside>
  )
}
export const Offer: Story = { name: 'Offered on the opening call: press one to hear it', render: () => <Pane offer /> }
export const Change: Story = { name: 'From a double click, with Raj on', render: () => <Pane start="man" /> }
export const Voice: Story = { name: 'Voice only', render: () => <Pane start="voice" /> }
