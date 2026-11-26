import type { Meta, StoryObj } from '@storybook/react-vite'
import { IvyMark, Spoken } from '../Ivy'
import { ChatLine } from '../Chat'
import { Done } from '../Session'
import { Row, Sheet } from './kit'
import { runResult } from './desk'

// Ivy as the candidate sees her, and the page the session ends on. Ivy is an agent, not a person: her mark is
// the Sparkle of the Tessera Chat header, by itself (no disc, no rings, no bars of sound). That she is
// speaking shows in her line.
const meta = { title: 'Candidate app/Ivy and the end page' } satisfies Meta
export default meta
type Story = StoryObj

export const Mark: Story = {
  name: "Ivy's mark, with her name",
  render: () => (
    <Sheet>
      <Row label="On her screen and in the chat header">
        <span className="flex items-center gap-2">
          <IvyMark size={24} />
          <span className="t-h5 text-[var(--tsr-text-primary)]">Ivy</span>
          <span className="t-p3 text-[var(--tsr-text-body)]">AI agent</span>
        </span>
      </Row>
    </Sheet>
  ),
}

export const MarkSizes: Story = {
  name: "Ivy's mark: sizes",
  render: () => (
    <Sheet>
      <Row label="16">
        <IvyMark size={16} />
      </Row>
      <Row label="Beside her name, 24">
        <IvyMark size={24} />
      </Row>
      <Row label="Beside her subtitle, 32">
        <IvyMark size={32} />
      </Row>
    </Sheet>
  ),
}

// In the thread: the line she is saying is whole from her first word, and the word she is on is marked.
const SAID = 'Search works; task one passes. Next is task two.'
export const InThread: Story = {
  name: 'Ivy in the thread, speaking',
  render: () => (
    <div className="w-[328px] bg-[var(--tsr-bg-muted)] p-4">
      <ChatLine who="ivy" t="10:20">
        Some tests fail on purpose; they describe the tasks.
      </ChatLine>
      <ChatLine who="ivy" t="10:21" head={false} speaking>
        <Spoken text={SAID} upto={22} />
      </ChatLine>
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
