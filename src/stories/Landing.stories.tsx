import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect, useRef, useState } from 'react'
import { Landing, type NeedState } from '../Landing'
import { ENTRANCE_MS, Entrance } from '../Entrance'
import { Screen, act, type Step } from './desk'

// The landing page (v104; rebuilt in v123 after the 25 Nov review): where the link in the invitation email opens.
// The company's logo; what the candidate is invited to, how long it takes and when the invitation expires; what
// they need, with where each stands; the Privacy Policy and Terms; then biometric consent on a page of its own.
const meta = { title: 'Candidate app/Landing', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

// Everything about the page that depends on the browser is fixed here, so each story shows one state: how the
// four requirements stand, and whether biometric consent was given before.
const READY = { device: 'ok', browser: 'ok', microphone: 'ok', camera: 'ok' } as const
const ASK = { device: 'ok', browser: 'ok', microphone: 'unknown', camera: 'unknown' } as const
type Opts = { closedDays?: number; width?: number; needs?: Partial<Record<'device' | 'browser' | 'microphone' | 'camera', NeedState>>; prior?: string | null }
const page = (name: string, { closedDays, width, needs = READY, prior = null }: Opts = {}, ...steps: Step[]): Story => ({
  name,
  render: () => (
    <div className="relative h-screen" style={width ? { width, margin: '0 auto', borderInline: '1px solid var(--tsr-border-subtle)' } : undefined}>
      <Landing onStart={() => {}} closedDays={closedDays} needs={needs} priorConsent={prior} />
    </div>
  ),
  ...(steps.length ? { play: act(...steps) } : {}),
})
const AGREE: Step = { click: '[data-act="landing-agree"]' }
const START: Step = { click: '[data-act="landing-start"]' }
export const Open = page('The invitation: everything ready')
export const Closed = page('The invitation has expired', { closedDays: 2 })
export const OnAPhone = page('On a phone', { width: 390, needs: { device: 'missing', browser: 'unknown', microphone: 'unknown', camera: 'unknown' } })

// What is needed, with where each stands (review, 25 Nov): a tick, a question mark with Allow, or a cross.
export const NeedsUnknown = page('You need: microphone and camera not known yet, with Allow', { needs: ASK })
export const NeedsAsking = page('You need: the browser is asking', { needs: { ...ASK, microphone: 'asking' } })
export const NeedsBlocked = page('You need: microphone blocked, no camera found', { needs: { ...READY, microphone: 'blocked', camera: 'missing' } })
export const NeedsOtherBrowser = page('You need: another browser', { needs: { ...READY, browser: 'unknown' } })

// The Privacy Policy and the Terms and Conditions: always asked, always in these words.
export const Agreed = page('Privacy Policy and Terms agreed', {}, { wait: 400 }, AGREE)
export const NotAgreed = page('Start pressed without agreeing', {}, { wait: 400 }, START)
export const Policy = page('The Privacy Policy, opened', {}, { wait: 400 }, { click: '[data-doc="Privacy Policy"]' })

// Biometric consent: a page of its own right after, asked once.
export const Biometric = page('Biometric consent', {}, { wait: 400 }, AGREE, START)
export const BiometricMissed = page('Biometric consent: Continue without it', {}, { wait: 400 }, AGREE, START, { wait: 500 }, { click: '[data-act="landing-continue"]' })
export const Declined = page('Biometric consent: declined', {}, { wait: 400 }, AGREE, START, { wait: 500 }, { click: '[data-act="landing-decline"]' })
export const PriorConsent = page('Biometric consent given before: said, not asked again', { prior: '2026-11-18T09:30:00Z' })
export const BiometricPhone = page('On a phone: biometric consent', { width: 390, needs: ASK }, { wait: 400 }, AGREE, START)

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
