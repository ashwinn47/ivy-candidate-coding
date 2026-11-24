import type { Meta, StoryObj } from '@storybook/react-vite'
import { IvyMark, VoiceBars, type IvyState } from '../Ivy'
import { Done } from '../Session'
import { TsrBubble } from '../tessera'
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

// In the thread: the line she is saying has her mark sending out rings and the bars of her voice beside her name;
// the lines she has said are still. She has no avatar or box of her own beside the workspace.
export const InThread: Story = {
  name: 'Ivy in the thread, speaking',
  render: () => (
    <div className="flex w-[328px] flex-col gap-3">
      {[false, true].map((speaking) => (
        <div key={String(speaking)} className="flex items-start gap-2">
          <IvyMark size={32} state={speaking ? 'speaking' : 'quiet'} />
          <span className="flex min-w-0 flex-1 flex-col items-start">
            <span className="mb-1 flex items-baseline gap-2 t-p3">
              <span className="font-medium">Ivy</span>
              <span className="text-[var(--tsr-text-subtle)]">10:20</span>
              {speaking && <VoiceBars on className="h-3! self-center" />}
            </span>
            <TsrBubble from="recipient">
              <span className={speaking ? 'caret' : ''}>{speaking ? 'Search works; ticket one' : 'Some tests fail on purpose; they describe the tickets.'}</span>
            </TsrBubble>
          </span>
        </div>
      ))}
    </div>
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
