import type { Meta, StoryObj } from '@storybook/react-vite'
import { Setup, type SetupAt } from '../Setup'
import { Phone } from '../Phone'
import { act, type Step } from './desk'

// Set-up, guided by Ivy (v82). There is no lobby: Ivy takes the candidate through sound, microphone and camera
// one at a time and brings up a setting only when it is needed. Each story opens the set-up at one point of it.
// The ones that listen or show the picture ask the browser for the microphone or the camera.
const meta = { title: 'Candidate app/Set-up', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

const at = (name: string, start: Partial<SetupAt> = {}, ...steps: Step[]): Story => ({
  name,
  render: () => (
    <div className="relative h-screen">
      <Setup start={start} onDone={() => {}} />
    </div>
  ),
  ...(steps.length ? { play: act(...steps) } : {}),
})

export const Welcome = at('Welcome: before consent')
export const Agreed = at('Welcome: consent given', {}, { click: '[role=checkbox]' })
export const Sound = at('Sound: can you hear me', { step: 'sound' })
export const SoundHelp = at('Sound: no, the speaker setting comes up', { step: 'sound', sound: 'help' })
export const MicAsk = at('Microphone: Ivy says what to press', { step: 'mic' })
export const MicBlocked = at('Microphone: blocked', { step: 'mic', mic: 'blocked' })
export const MicNone = at('Microphone: none found', { step: 'mic', mic: 'none' })
export const MicListen = at('Microphone: say a few words', { step: 'mic', mic: 'listen' })
export const MicQuiet = at('Microphone: not heard, the setting comes up', { step: 'mic', mic: 'quiet' })
export const CamAsk = at('Camera: Ivy says what to press', { step: 'camera', mic: 'heard' })
export const CamBlocked = at('Camera: blocked', { step: 'camera', mic: 'heard', cam: 'blocked' })
export const CamOn = at('Camera: I can see you', { step: 'camera', mic: 'heard', cam: 'on' })
export const Ready = at('All set', { step: 'ready', mic: 'heard', cam: 'on' })

// The same set-up at phone width: one column, nothing to change.
const phone = (name: string, start: Partial<SetupAt>): Story => ({
  name,
  parameters: { layout: 'centered' },
  render: () => (
    <div className="relative h-[740px] w-[375px] overflow-hidden rounded-2xl border border-[var(--tsr-border-primary)]">
      <Setup start={start} onDone={() => {}} />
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
