import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Landing } from '../Landing'
import { Screen, act } from './desk'

// The landing page (v104, picture and consent in v105): where the link in the invitation email opens. A picture,
// the facts of the invitation, the consent to being recorded, and Start, which hands over to Ivy's set-up.
const meta = { title: 'Candidate app/Landing', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

const page = (name: string, closedDays?: number, width?: number): Story => ({
  name,
  render: () => (
    <div className="relative h-screen" style={width ? { width, margin: '0 auto', borderInline: '1px solid var(--tsr-border-subtle)' } : undefined}>
      <Landing onStart={() => {}} closedDays={closedDays} />
    </div>
  ),
})
export const Open = page('The link is open')
export const Closed = page('The link has closed', 2)
export const OnAPhone = page('On a phone', undefined, 390)

// Start: the page gives way to Ivy's set-up, whose column stands in the same place.
function Enter() {
  const [entered, setEntered] = useState(false)
  return entered ? (
    <Screen from={0} />
  ) : (
    <div className="relative h-screen">
      <Landing onStart={() => setEntered(true)} />
    </div>
  )
}
export const Agreed: Story = { ...page('Consent given'), play: act({ wait: 400 }, { click: '[data-act="landing-agree"]' }) }
// Start without the consent: the checkbox says what is missing and takes the focus.
export const NotAgreed: Story = { ...page('Start pressed without consent'), play: act({ wait: 400 }, { click: '[data-act="landing-start"]' }) }
export const Start: Story = { name: 'Start: Ivy takes over', render: () => <Enter />, play: act({ wait: 800 }, { click: '[data-act="landing-agree"]' }, { click: '[data-act="landing-start"]' }) }
