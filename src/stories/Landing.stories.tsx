import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useRef, useState } from 'react'
import { Landing } from '../Landing'
import { ENTRANCE_MS, Entrance } from '../Entrance'
import { Screen, act, type Step } from './desk'

// The landing page (v104; rebuilt in v123 after the 25 Nov review): where the link in the invitation email opens.
// A picture; the company's logo; what the candidate is invited to, how long it takes and when the invitation
// expires; the Privacy Policy and Terms; then biometric consent on a page of its own.
const meta = { title: 'Candidate app/Landing', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

// Whether biometric consent was given before is fixed here (the page would read it from the browser), so each
// story shows one state.
type Opts = { closedDays?: number; width?: number; prior?: string | null }
const page = (name: string, { closedDays, width, prior = null }: Opts = {}, ...steps: Step[]): Story => ({
  name,
  render: () => (
    <div className="relative h-screen" style={width ? { width, margin: '0 auto', borderInline: '1px solid var(--tsr-border-subtle)' } : undefined}>
      <Landing onStart={() => {}} closedDays={closedDays} priorConsent={prior} />
    </div>
  ),
  ...(steps.length ? { play: act(...steps) } : {}),
})
const AGREE: Step = { click: '[data-act="landing-agree"]' }
const START: Step = { click: '[data-act="landing-start"]' }
export const Open = page('The invitation')
export const Closed = page('The invitation has expired', { closedDays: 2 })
export const OnAPhone = page('On a phone', { width: 390 })

// The Privacy Policy and the Terms and Conditions: always asked, always in these words.
export const Agreed = page('Privacy Policy and Terms agreed', {}, { wait: 400 }, AGREE)
export const NotAgreed = page('Start pressed without agreeing', {}, { wait: 400 }, START)
export const Policy = page('The Privacy Policy, opened', {}, { wait: 400 }, { click: '[data-doc="Privacy Policy"]' })

// Biometric consent: a page of its own right after, asked once.
export const Biometric = page('Biometric consent', {}, { wait: 400 }, AGREE, START)
export const BiometricMissed = page('Biometric consent: Continue without it', {}, { wait: 400 }, AGREE, START, { wait: 500 }, { click: '[data-act="landing-continue"]' })
export const Declined = page('Biometric consent: declined', {}, { wait: 400 }, AGREE, START, { wait: 500 }, { click: '[data-act="landing-decline"]' })
// Given before: nothing is said about it, and Start goes straight on (here it has nowhere to go).
export const PriorConsent = page('Biometric consent given before: not asked again', { prior: '2026-11-18T09:30:00Z' }, { wait: 400 }, AGREE, START)
export const BiometricPhone = page('On a phone: biometric consent', { width: 390 }, { wait: 400 }, AGREE, START)

// From this page to Ivy (v111, v115): the real move, the one the app makes. The page fades away slowly, drifting a
// little to the left with its picture ahead of it, and Ivy's screen fades in behind it.
const enter = (slow = 1) => (
  <div className="h-screen">
    <Entrance slow={slow}>
      <Screen from={0} />
    </Entrance>
  </div>
)
// Agree, Start, then (if it is asked) give the biometric consent and Continue.
const PRESS: Step[] = [{ wait: 800 }, AGREE, { wait: 500 }, START, { wait: 600 }, { click: '[data-act="landing-biometric-agree"], [data-setup]' }, { wait: 300 }, { click: '[data-act="landing-continue"], [data-setup]' }]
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
      // The biometric page comes up unless consent was given in this browser before.
      window.setTimeout(() => find('[data-act="landing-biometric-agree"]')?.click(), 2900),
      window.setTimeout(() => find('[data-act="landing-continue"]')?.click(), 3600),
      window.setTimeout(() => setN((x) => x + 1), 3600 + ENTRANCE_MS * slow + 2600),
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
