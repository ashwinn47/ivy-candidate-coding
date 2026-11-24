import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { DeviceSettings } from '../Devices'
import { TsrIconButton } from '../tessera'

// Parts made for the candidate app from Tessera pieces: the call's controls row and the device settings.
const meta = { title: 'Candidate app/Call controls' } satisfies Meta
export default meta
type Story = StoryObj

// Mic, camera and raise hand on the left, settings at the far right, in a row shaped like the Real-Time Dock.
export const ControlsRow: Story = {
  name: 'Controls row',
  render: () => {
    const [mic, setMic] = useState(true)
    const [cam, setCam] = useState(true)
    const [hand, setHand] = useState(false)
    return (
      <div className="flex h-13 w-[328px] items-center justify-between border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] p-2">
        <div className="flex items-center gap-3">
          <TsrIconButton icon={mic ? 'o-microphone' : 'o-microphone-slash'} title={mic ? 'Mute' : 'Unmute'} selected={!mic} onClick={() => setMic((v) => !v)} />
          <TsrIconButton icon={cam ? 'o-video-camera' : 'o-video-camera-slash'} title={cam ? 'Turn the camera off' : 'Turn the camera on'} selected={!cam} onClick={() => setCam((v) => !v)} />
          <TsrIconButton icon="o-hand-raised" title={hand ? 'Lower your hand' : 'Raise your hand'} selected={hand} onClick={() => setHand((v) => !v)} />
        </div>
        <TsrIconButton icon="o-cog-6-tooth" title="Settings" />
      </div>
    )
  },
}

// Camera, microphone with a live level and speaker with a test sound. It lists this computer's real devices, so
// the browser asks for the microphone when the story opens.
export const Devices: Story = {
  name: 'Device settings',
  render: () => {
    const [camId, setCamId] = useState('')
    return (
      <div className="flex w-[300px] flex-col gap-6">
        <DeviceSettings stream={null} micOn camId={camId} onCamId={setCamId} />
      </div>
    )
  },
}
