import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useRef, useState } from 'react'
import { Landing } from '../Landing'
import { ENTRANCE_MS, Entrance } from '../Entrance'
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

export const Agreed: Story = { ...page('Consent given'), play: act({ wait: 400 }, { click: '[data-act="landing-agree"]' }) }
// Start without the consent: the checkbox says what is missing and takes the focus.
export const NotAgreed: Story = { ...page('Start pressed without consent'), play: act({ wait: 400 }, { click: '[data-act="landing-start"]' }) }
// From this page to Ivy (v111, v115): the real move, the one the app makes. The page fades away slowly, drifting a
// little to the left with its picture ahead of it, and Ivy's screen fades in behind it.
const enter = (slow = 1) => (
  <div className="h-screen">
    <Entrance slow={slow}>
      <Screen from={0} />
    </Entrance>
  </div>
)
const PRESS = [{ wait: 800 }, { click: '[data-act="landing-agree"]' }, { wait: 500 }, { click: '[data-act="landing-start"]' }]
export const Start: Story = { name: 'Start: the page fades away and Ivy fades in', render: () => enter(), play: act(...PRESS) }
// The same move four times slower, to see what each page does on the way.
export const StartSlow: Story = { name: 'Start, four times slower', render: () => enter(4), play: act(...PRESS) }

// Again and again: it plays, rests on Ivy's welcome, and starts over, so it can be watched without pressing anything.
function Loop({ slow = 1 }: { slow?: number }) {
  const [n, setN] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const find = (sel: string) => box.current?.querySelector<HTMLElement>(sel)
    const t = [
      window.setTimeout(() => find('[data-act="landing-agree"]')?.click(), 1200),
      window.setTimeout(() => find('[data-act="landing-start"]')?.click(), 1900),
      window.setTimeout(() => setN((x) => x + 1), 1900 + ENTRANCE_MS * slow + 2600),
    ]
    return () => t.forEach((x) => window.clearTimeout(x))
  }, [n, slow])
  return (
    <div ref={box} className="h-screen">
      <Entrance key={n} slow={slow}>
        <Screen from={0} />
      </Entrance>
    </div>
  )
}
export const StartLoop: Story = { name: 'Start, on a loop', render: () => <Loop /> }
