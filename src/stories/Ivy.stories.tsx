import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { IvyMark, IvyPresence, VoiceBars, type IvyState } from '../Ivy'
import { VideoTile } from '../RealTime'
import { Done } from '../Session'
import { TsrPillTabs } from '../tessera'
import { Row, Sheet } from './kit'
import { runResult } from './desk'

// Ivy as the candidate sees her (v81), and the page the session ends on. Ivy is an agent, not a person: a mark
// in the AI colours and a signal of her voice. There is no face, no video and nothing to lip sync.
const meta = { title: 'Candidate app/Ivy and the end page' } satisfies Meta
export default meta
type Story = StoryObj

const STATES: IvyState[] = ['quiet', 'speaking', 'listening']

// The mark in its three states: still, rings going out while she speaks, one steady ring while she listens.
export const Mark: Story = {
  name: "Ivy's mark: states",
  render: () => (
    <Sheet>
      {STATES.map((st) => (
        <Row key={st} label={st[0].toUpperCase() + st.slice(1)}>
          <span className="flex h-20 w-20 items-center justify-center">
            <IvyMark size={44} state={st} />
          </span>
          <VoiceBars on={st === 'speaking'} />
        </Row>
      ))}
    </Sheet>
  ),
}

export const MarkSizes: Story = {
  name: "Ivy's mark: sizes",
  render: () => (
    <Sheet>
      <Row label="History, 24">
        <IvyMark size={24} />
      </Row>
      <Row label="In the thread, 32">
        <IvyMark size={32} />
      </Row>
      <Row label="In her box, 36">
        <IvyMark size={36} />
      </Row>
      <Row label="On the call, 44">
        <IvyMark size={44} />
      </Row>
    </Sheet>
  ),
}

// Beside the workspace she is not in a tile: her mark, name and voice stand free next to the candidate's picture.
export const Box: Story = {
  name: 'Ivy beside the workspace',
  render: () => {
    const [st, setSt] = useState<IvyState>('speaking')
    return (
      <div className="flex flex-col items-start gap-4">
        <TsrPillTabs label="State" tabs={STATES.map((k) => ({ key: k, label: k[0].toUpperCase() + k.slice(1) }))} value={st} onChange={setSt} />
        <div className="flex w-[304px] items-center gap-2">
          <span className="flex h-[89px] w-[148px] items-center">
            <IvyPresence state={st} className="pl-2" data-demo="" />
          </span>
          <VideoTile on={false} name="Ashwin Nair" mic="on" initials="AN" avatarPx={40} style={{ width: 148, height: 89 }} />
        </div>
      </div>
    )
  },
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
