import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { LiveTimer } from '../RealTime'
import { TsrButton, TsrIconButton } from '../tessera'
import { Setup, type SetupAt } from '../Setup'
import { Phone } from '../Phone'
import { PermissionHelp, type Browser } from '../PermissionHelp'
import { Row, Sheet } from './kit'
import { act, useCamera, type Step } from './desk'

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
      <Setup start={start} browser="chromium" onDone={() => {}} />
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

// The call's controls as the session hands them over: microphone and camera on the left, settings at the far end.
function useControls() {
  const [micOn, setMic] = useState(true)
  const [camOn, setCam] = useState(true)
  const controls = (
    <>
      <div className="flex items-center gap-3">
        <TsrIconButton icon={micOn ? 'o-microphone' : 'o-microphone-slash'} title={micOn ? 'Mute' : 'Unmute'} selected={!micOn} onClick={() => setMic((v) => !v)} />
        <TsrIconButton icon={camOn ? 'o-video-camera' : 'o-video-camera-slash'} title={camOn ? 'Turn the camera off' : 'Turn the camera on'} selected={!camOn} onClick={() => setCam((v) => !v)} />
      </div>
      <TsrIconButton icon="o-cog-6-tooth" title="Settings" />
    </>
  )
  return { micOn, camOn, controls }
}

// The corner (v112, v113): once the camera check is done the picture leaves the middle of the screen for the
// bottom right corner, with the call's controls under it, in the place they have at the foot of the chat.
function Docked({ start }: { start: Partial<SetupAt> }) {
  const tools = useControls()
  return (
    <div className="relative h-screen">
      <Setup start={start} browser="chromium" onDone={() => {}} dock={tools} />
    </div>
  )
}
export const Corner: Story = { name: 'All set: the picture and the controls in the corner', render: () => <Docked start={{ step: 'ready', mic: 'heard', cam: 'on' }} /> }
export const ToCorner: Story = { name: 'Camera check done: the picture travels to the corner', render: () => <Docked start={{ step: 'camera', mic: 'heard', cam: 'on' }} />, play: act({ wait: 1800 }, { click: '[data-act="setup-next"]' }) }
export const CornerCameraOff: Story = { name: 'In the corner: camera turned off', render: () => <Docked start={{ step: 'ready', mic: 'heard', cam: 'on' }} />, play: act({ wait: 1500 }, { click: '[title="Turn the camera off"]' }) }

// The opening call, on this same screen (v108). The session does the talking; here its part is stood in for, so
// each moment of the call can be looked at.
const QUESTION = 'Before we get to the code, tell me a little about yourself and the work you have been doing.'
type Moment = 'speaking' | 'listening' | 'heard' | 'muted'
function OnCall({ moment }: { moment: Moment }) {
  const tools = useControls()
  const stream = useCamera()
  const micOn = moment === 'muted' ? false : tools.micOn
  const line = moment === 'speaking' ? 'Before we get to the code, tell me a little' : QUESTION
  return (
    <div className="relative h-screen">
      <Setup
        start={{ step: 'ready', mic: 'heard', cam: 'on' }}
        browser="chromium"
        onDone={() => {}}
        call={{
          line,
          ivy: moment === 'speaking' ? 'speaking' : moment === 'heard' ? 'quiet' : 'listening',
          voice: moment === 'heard' ? "I'm Ashwin, a front-end developer with four years in React. Most recently I rebuilt the booking flow for a travel product." : '',
          state: moment === 'listening' ? 'listening' : moment === 'muted' ? 'muted' : null,
          stream,
          camOn: tools.camOn,
          micOn,
          timer: <LiveTimer time="00:24" label="Recording" />,
          leave: (
            <TsrButton type="tertiary-destructive" icon="o-phone-down">
              Leave
            </TsrButton>
          ),
          controls: tools.controls,
        }}
      />
    </div>
  )
}
const call = (name: string, moment: Moment): Story => ({ name, render: () => <OnCall moment={moment} /> })
export const CallSpeaking = call('Call: Ivy is speaking', 'speaking')
export const CallListening = call('Call: Ivy is listening', 'listening')
export const CallHeard = call('Call: the answer, as it is heard', 'heard')
export const CallMuted = call('Call: the candidate is muted', 'muted')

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
      <Setup start={{ step: 'mic', mic: 'blocked' }} browser="ios" onDone={() => {}} />
    </div>
  ),
}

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
