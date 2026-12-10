import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import App, { PhoneFlow } from '../App'
import { Entrance } from '../Entrance'
import { Session } from '../Session'

// The working prototype itself, not a picture of it: the same code the app runs, from the link in the email to
// the closing page. Everything works as it does there: the landing page and its consent, Ivy's set-up (it asks
// the browser for the microphone and the camera), the opening call, the walkthrough, the workspace with its
// editor, terminal, tests and preview, the closing questions, feedback, and the end.
// Ivy's sound is off; her lines are typed. Press v for the presenter's bar: Next does each step for you.
const meta = { title: 'Candidate app/Prototype', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

export const Whole: Story = {
  name: 'The working prototype, from the email link',
  render: () => (
    <div className="h-screen">
      <App />
    </div>
  ),
}

// The same session with the candidate's part played for them: nothing to press, from Ivy's welcome to the end.
function Played() {
  const [go, setGo] = useState<{ n: number; from?: number; clock?: number }>({ n: 0 })
  return (
    <div className="h-screen">
      <Session key={go.n} demo from={go.from} t0={go.clock} onBack={(from, clock) => setGo((g) => ({ n: g.n + 1, from, clock }))} />
    </div>
  )
}
export const PlaysItself: Story = { name: 'The prototype, playing itself', render: () => <Played /> }

// On a phone: the landing page with Start at the bottom, Ivy's set-up, then the page that sends the candidate
// to a laptop for the coding part.
export const OnAPhone: Story = {
  name: 'The prototype on a phone',
  parameters: { layout: 'centered' },
  render: () => (
    <div className="relative h-[780px] w-[390px] overflow-hidden rounded-2xl border border-[var(--tsr-border-primary)]">
      <Entrance>
        <PhoneFlow />
      </Entrance>
    </div>
  ),
}
