import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { LiveTimer } from '../RealTime'
import { TsrButton, TsrIconButton } from '../tessera'
import { Setup, type SetupAt } from '../Setup'
import { Diagnostics, type Results } from '../Diagnostics'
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
// With the camera on Ivy looks before she says she can see the candidate (review, 25 Nov): she asks for a wave
// and watches for movement; it can be too dark to tell, or nothing may move. These hold each state still;
// "Camera: the real check" watches the picture for real.
export const CamWave = at('Camera: wave at me', { step: 'camera', mic: 'heard', cam: 'on', look: 'wait' })
export const CamDark = at('Camera: too dark to tell', { step: 'camera', mic: 'heard', cam: 'on', look: 'dark' })
export const CamStill = at('Camera: no movement seen, with help', { step: 'camera', mic: 'heard', cam: 'on', look: 'still' })
export const CamOn = at('Camera: I can see you', { step: 'camera', mic: 'heard', cam: 'on', look: 'seen' })
export const CamReal = at('Camera: the real check', { step: 'camera', mic: 'heard', cam: 'on' })
export const Ready = at('All set', { step: 'ready', mic: 'heard', cam: 'on' })

// A check that did not go through has two ways out under it: diagnostics, and who to write to.
export const DiagnosticsOpen = at('Not heard: the readiness check, run for real', { step: 'mic', mic: 'quiet' }, { wait: 600 }, { click: '[data-act="setup-diagnostics"]' })
// The readiness check, after Talview's own pre-session diagnostics (Help Center, System Readiness Check). The
// first story above runs it for real; these hold a finished result still.
const PASS = { status: 'passed' as const }
const READY: Results = {
  device: { ...PASS, title: 'Laptop or desktop', detail: 'This computer can run the assessment.' },
  os: { ...PASS, title: 'macOS', detail: 'Supported.' },
  browser: { ...PASS, title: 'Chrome 131', detail: 'Supported.' },
  'cam-access': { ...PASS, title: 'Camera access allowed', detail: 'This page may use it.' },
  'mic-access': { ...PASS, title: 'Microphone access allowed', detail: 'This page may use it.' },
  connectivity: { ...PASS, title: 'Connected', detail: 'This site can be reached.' },
  bandwidth: { ...PASS, title: 'About 10 Mbps', detail: 'Enough for audio and video.' },
  latency: { ...PASS, title: '48 ms', detail: 'Low latency.' },
  camera: { ...PASS, title: 'Camera working', detail: 'FaceTime HD Camera. Your camera is working as expected.' },
  microphone: { ...PASS, title: 'Microphone working', detail: 'MacBook Pro Microphone. Your microphone is working as expected.' },
  speaker: { ...PASS, title: 'Speaker found', detail: 'MacBook Pro Speakers. Play the test sound to hear it.' },
}
const WARNED: Results = { ...READY, latency: { status: 'warning', title: 'Moderate latency detected', detail: '212 ms. You may experience slight delays in audio or video.' } }
const FAILED: Results = {
  ...WARNED,
  'cam-access': { status: 'failed', title: 'Camera access blocked', detail: 'Your browser has blocked it for this page. Allow it in the address bar, then run the check again.' },
  camera: { status: 'warning', title: 'Not tested', detail: 'Camera access is not allowed yet, so the camera was not switched on.' },
}
const readiness = (name: string, results: Results, ...steps: Step[]): Story => ({ name, render: () => <div className="h-screen"><Diagnostics onClose={() => {}} results={results} /></div>, ...(steps.length ? { play: act(...steps) } : {}) })
export const ReadinessPassed = readiness('Readiness check: all passed', READY)
export const ReadinessWarning = readiness('Readiness check: warnings detected', WARNED)
export const ReadinessReview = readiness('Readiness check: Review issue opens the row', WARNED, { wait: 500 }, { click: '[data-act="readiness-review"]' })
export const ReadinessFailed = readiness('Readiness check: issues found, camera blocked opened', FAILED, { wait: 500 }, { click: '[data-act="readiness-review"]' })

// The three checks under Ivy's line: done is a green tick, the one in hand a yellow dot, to come an empty ring.
export const ChecksSound = at('The three checks: sound in hand', { step: 'sound' })
export const ChecksMic = at('The three checks: sound done, microphone in hand', { step: 'mic' })
export const ChecksCam = at('The three checks: camera in hand', { step: 'camera', mic: 'heard' })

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
export const ToCorner: Story = { name: 'Camera check done: the picture travels to the corner', render: () => <Docked start={{ step: 'camera', mic: 'heard', cam: 'on', look: 'seen' }} />, play: act({ wait: 1800 }, { click: '[data-act="setup-next"]' }) }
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
          full: moment === 'speaking' ? QUESTION : '',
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
export const PhoneCam = phone('On a phone: camera', { step: 'camera', mic: 'heard', cam: 'on', look: 'seen' })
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
