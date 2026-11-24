import type { Meta, StoryObj } from '@storybook/react-vite'
import { Setup, type SetupAt, type SetupVariant } from '../Setup'
import { Phone } from '../Phone'
import { PermissionHelp, type Browser } from '../PermissionHelp'
import { Row, Sheet } from './kit'
import { act, type Step } from './desk'

// Set-up, guided by Ivy (v82). There is no lobby: Ivy takes the candidate through sound, microphone and camera
// one at a time and brings up a setting only when it is needed. Each story opens the set-up at one point of it.
// The ones that listen or show the picture ask the browser for the microphone or the camera.
const meta = { title: 'Candidate app/Set-up', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

const at = (name: string, start: Partial<SetupAt> = {}, ...steps: Step[]): Story => frame(name, 'column', start, ...steps)
const frame = (name: string, variant: SetupVariant, start: Partial<SetupAt> = {}, ...steps: Step[]): Story => ({
  name,
  render: () => (
    <div className="relative h-screen">
      <Setup start={start} variant={variant} browser="chromium" onDone={() => {}} />
    </div>
  ),
  ...(steps.length ? { play: act(...steps) } : {}),
})

// The welcome needs nothing from the candidate (v110): Ivy welcomes them, says who she is, and goes on to the
// sound check by herself. These two hold each beat still; "Set-up, guided by Ivy" under Screens plays it through.
export const Welcome = at('Welcome: Ivy welcomes the candidate')
export const WelcomeGreet = at('Welcome: who she is and what comes next', { hi: 'greet' })
export const Sound = at('Sound: can you hear me', { step: 'sound' })
export const SoundHelp = at('Sound: no, the speaker setting comes up', { step: 'sound', sound: 'help' })
export const MicAsk = at('Microphone: Ivy says what to press', { step: 'mic' })
export const MicBlocked = at('Microphone: blocked, with how to turn it on', { step: 'mic', mic: 'blocked' })
export const MicNone = at('Microphone: none found', { step: 'mic', mic: 'none' })
export const MicListen = at('Microphone: say a few words', { step: 'mic', mic: 'listen' })
export const MicQuiet = at('Microphone: not heard, the setting comes up', { step: 'mic', mic: 'quiet' })
export const CamAsk = at('Camera: Ivy says what to press', { step: 'camera', mic: 'heard' })
export const CamBlocked = at('Camera: blocked, with how to turn it on', { step: 'camera', mic: 'heard', cam: 'blocked' })
export const CamOn = at('Camera: I can see you', { step: 'camera', mic: 'heard', cam: 'on' })
export const Ready = at('All set', { step: 'ready', mic: 'heard', cam: 'on' })

// The second layout (v86): one half of the screen for what there is to see and set, the other for the conversation.
// In the app the S key shows a switch between the two layouts.
const half = (name: string, start: Partial<SetupAt> = {}, ...steps: Step[]): Story => frame(`Split: ${name}`, 'split', start, ...steps)
export const SplitWelcome = half('welcome')
export const SplitSound = half('sound, with the speaker setting beside it', { step: 'sound' })
export const SplitMicAsk = half('microphone asked', { step: 'mic' })
export const SplitMicBlocked = half('microphone blocked', { step: 'mic', mic: 'blocked' })
export const SplitMicListen = half('say a few words', { step: 'mic', mic: 'listen' })
export const SplitCamOn = half('camera on', { step: 'camera', mic: 'heard', cam: 'on' })
export const SplitReady = half('all set', { step: 'ready', mic: 'heard', cam: 'on' })
export const SplitPhone: Story = {
  name: 'Split: on a phone, the halves stack',
  parameters: { layout: 'centered' },
  render: () => (
    <div className="split-phone relative h-[740px] w-[375px] overflow-hidden rounded-2xl border border-[var(--tsr-border-primary)]">
      <Setup start={{ step: 'sound' }} variant="split" onDone={() => {}} />
    </div>
  ),
}
// The switch itself: the real set-up with the S key pressed.
export const TheSwitch: Story = {
  name: 'The S switch between the two layouts',
  render: () => (
    <div className="relative h-screen">
      <Setup onDone={() => {}} />
    </div>
  ),
  play: act({ wait: 800, key: 's' }),
}

// How to turn a blocked device on, in pictures (v83). The control is in a different place in each browser, so
// there is a pair of pictures for each; the set-up shows the pair for the candidate's own browser.
const BROWSERS: [Browser, string][] = [
  ['chromium', 'Chrome, Edge, Arc'],
  ['firefox', 'Firefox'],
  ['safari', 'Safari on a Mac'],
  ['ios', 'Safari on an iPhone'],
  ['android', 'Chrome on Android'],
]
export const HelpByBrowser: Story = {
  name: 'Blocked: the pictures, per browser',
  parameters: { layout: 'padded' },
  render: () => (
    <Sheet>
      {BROWSERS.map(([b, label]) => (
        <Row key={b} label={label}>
          <div className="w-[520px]">
            <PermissionHelp device="microphone" browser={b} host="assess.talview.com" />
          </div>
        </Row>
      ))}
      <Row label="Camera, Chrome">
        <div className="w-[520px]">
          <PermissionHelp device="camera" browser="chromium" host="assess.talview.com" />
        </div>
      </Row>
    </Sheet>
  ),
}
export const PhoneBlocked: Story = {
  name: 'On a phone: microphone blocked',
  parameters: { layout: 'centered' },
  render: () => (
    <div className="relative h-[740px] w-[375px] overflow-hidden rounded-2xl border border-[var(--tsr-border-primary)]">
      <Setup start={{ step: 'mic', mic: 'blocked' }} variant="column" browser="ios" onDone={() => {}} />
    </div>
  ),
}

// The same set-up at phone width: one column, nothing to change.
const phone = (name: string, start: Partial<SetupAt>): Story => ({
  name,
  parameters: { layout: 'centered' },
  render: () => (
    <div className="relative h-[740px] w-[375px] overflow-hidden rounded-2xl border border-[var(--tsr-border-primary)]">
      <Setup start={start} variant="column" onDone={() => {}} />
    </div>
  ),
})
export const PhoneWelcome = phone('On a phone: welcome', {})
export const PhoneSound = phone('On a phone: sound', { step: 'sound' })
export const PhoneMic = phone('On a phone: microphone not heard', { step: 'mic', mic: 'quiet' })
export const PhoneCam = phone('On a phone: camera', { step: 'camera', mic: 'heard', cam: 'on' })
// After the set-up on a phone: the coding part needs a laptop.
export const PhoneAfter: Story = {
  name: 'On a phone: after the set-up',
  parameters: { layout: 'centered' },
  render: () => (
    <div className="h-[740px] w-[375px] overflow-hidden rounded-2xl border border-[var(--tsr-border-primary)]">
      <Phone checked />
    </div>
  ),
}
