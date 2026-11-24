import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Lobby } from '../Lobby'
import { act, useCamera, type Step } from './desk'

// The lobby before the call: devices on the left, the candidate's picture, consent and Join on the right.
// It uses this computer's real camera and microphone, so the browser asks for them.
const meta = { title: 'Candidate app/Lobby', parameters: { layout: 'fullscreen' } } satisfies Meta
export default meta
type Story = StoryObj

function Room({ cam = true, mic = true }: { cam?: boolean; mic?: boolean }) {
  const stream = useCamera()
  const [camOn, setCam] = useState(cam)
  const [micOn, setMic] = useState(mic)
  const [camId, setCamId] = useState('')
  return (
    <div className="relative h-screen">
      <Lobby stream={camOn ? stream : null} camOn={camOn} micOn={micOn} camId={camId} onCam={setCam} onMic={setMic} onCamId={setCamId} onJoin={() => {}} />
    </div>
  )
}
const room = (name: string, props: { cam?: boolean; mic?: boolean } = {}, ...steps: Step[]): Story => ({ name, render: () => <Room {...props} />, ...(steps.length ? { play: act(...steps) } : {}) })

export const Ready = room('Before consent: Join is off')
export const Agreed = room('Consent given: Join is on', {}, { click: '[role=checkbox]' })
export const CameraOff = room('Camera off', { cam: false })
export const MicOff = room('Microphone off', { mic: false })
export const BothOff = room('Camera and microphone off', { cam: false, mic: false })
export const DeviceList = room('A device list open', {}, { click: '[data-device="videoinput"] button' })
