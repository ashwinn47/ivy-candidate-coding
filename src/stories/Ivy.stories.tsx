import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { IvyFace, IvyVideo } from '../IvyVideo'
import { Done } from '../Session'
import { TsrButton } from '../tessera'
import { Row, Sheet } from './kit'
import { runResult } from './desk'

// Ivy as the candidate sees her, and the page the session ends on.
const meta = { title: 'Candidate app/Ivy and the end page' } satisfies Meta
export default meta
type Story = StoryObj

// On the call Ivy is on video: a still frame that breathes, and the talking clip while she speaks.
export const OnVideo: Story = {
  name: 'Ivy on video',
  render: () => {
    const [speaking, setSpeaking] = useState(true)
    return (
      <div className="flex flex-col items-start gap-4">
        <IvyVideo speaking={speaking} className="relative h-[360px] w-[600px] rounded-lg" />
        <TsrButton onClick={() => setSpeaking((v) => !v)}>{speaking ? 'Stop speaking' : 'Speak'}</TsrButton>
      </div>
    )
  },
}

// Beside the workspace she is voice only; this is the tile's close crop on her face, on the way to the avatar.
export const FaceCrop: Story = {
  name: 'Ivy, closed in on her face',
  render: () => <IvyVideo speaking={false} face className="relative h-[172px] w-[284px] rounded-lg" />,
}

export const Avatar: Story = {
  name: "Ivy's avatar",
  render: () => (
    <Sheet>
      <Row label="In the thread, 32">
        <IvyFace size={32} />
      </Row>
      <Row label="On her tile, 40">
        <IvyFace size={40} />
      </Row>
      <Row label="Large, 64 and 96">
        <IvyFace size={64} />
        <IvyFace size={96} />
      </Row>
    </Sheet>
  ),
}

const page = (name: string, run: Parameters<typeof Done>[0]['run'], used: number): Story => ({
  name,
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="h-screen">
      <Done run={run} used={used} />
    </div>
  ),
})
export const DoneAll = page('End page: every test passes', runResult(3), 34 * 60)
export const DoneSome = page('End page: some tests pass', runResult(1), 52 * 60)
export const DoneNotRun = page('End page: tests never run', null, 9 * 60)
