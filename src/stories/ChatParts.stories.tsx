import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ReactNode } from 'react'
import { ChatHeader, ChatInput, ChatLine, ChatNote, ChatStopped, ChatTyping, MicBars, ivyAnswer } from '../Chat'
import { IvyMark, Spoken } from '../Ivy'
import { Fa, TsrButton } from '../tessera'
import { CANDIDATE } from '../task'

// The parts of the chat pane: the header, the thread and the input after the chat panel of the Interview Rooms
// (Tessera Chat file, page V5, node 4946:29347; v136).
const meta = { title: 'Candidate app/Chat parts', parameters: { layout: 'padded' } } satisfies Meta
export default meta
type Story = StoryObj

const Pane = ({ children, h }: { children: ReactNode; h?: number }) => (
  <div className="flex w-[328px] flex-col border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]" style={{ height: h }}>
    {children}
  </div>
)
const leave = (
  <TsrButton type="tertiary-destructive" icon="o-phone-down">
    Leave
  </TsrButton>
)

export const Header: Story = {
  name: 'Header: beside the workspace (45), as drawn (52), and before the chat is in',
  render: () => (
    <div className="flex flex-col gap-6">
      <Pane>
        <ChatHeader title="Ivy" icon={<IvyMark size={16} />} height={45} actions={leave} />
      </Pane>
      <Pane>
        <ChatHeader title="Ivy" icon={<IvyMark size={16} />} actions={leave} />
      </Pane>
      {/* Before the chat is in: the title is held back, Leave is there. */}
      <Pane>
        <ChatHeader title="Ivy" icon={<IvyMark size={16} />} height={45} quiet actions={leave} />
      </Pane>
    </div>
  ),
}

const SAID = 'Dependencies are in. Now start the app: npm run dev, then look at the Preview tab.'
export const Thread: Story = {
  name: 'Thread: Ivy in plain text, you in a bubble at the right',
  render: () => (
    <Pane>
      <div className="bg-[var(--tsr-bg-surface)] px-4 pb-8 pt-4">
        <ChatLine who="ivy" t="10:20">
          <p>Before we get to the code, tell me a little about yourself and the work you have been doing.</p>
        </ChatLine>
        <ChatLine who="you" t="10:21">
          I am a front-end developer with four years in React.
        </ChatLine>
        {/* A turn is everything one side says before the other does, a paragraph a line. */}
        <ChatLine who="ivy">
          <p>Thank you, {CANDIDATE.first}. Good to have you here.</p>
          <p>Now to the coding part.</p>
        </ChatLine>
        {/* She stopped to wait and nobody spoke: her next turn is 16 under, and the time is under the last. */}
        <ChatLine who="ivy" t="10:22" follows>
          <p>Open the README first.</p>
        </ChatLine>
        <ChatNote tone="ok" t="10:24">
          Step done · Install the dependencies
        </ChatNote>
        <ChatNote tone="warn" t="10:25" after>
          Off the path · Noted: Submit opened with tasks still open
        </ChatNote>
        <ChatLine who="ivy" speaking>
          <p>
            <Spoken text={SAID} upto={24} />
          </p>
        </ChatLine>
      </div>
    </Pane>
  ),
}

// The time of a turn shows on hover, under it. A reply the candidate stopped, and the dots before she answers.
export const Actions: Story = {
  name: 'Time on hover, a stopped reply, about to answer',
  render: () => (
    <Pane>
      <div className="bg-[var(--tsr-bg-surface)] px-4 pb-8 pt-4">
        <ChatLine who="ivy" t="10:20">
          <p>Some tests fail on purpose; they describe the tasks.</p>
        </ChatLine>
        <ChatLine who="you" t="10:21">
          Where is the terminal?
        </ChatLine>
        <ChatLine who="ivy" t="10:21">
          <p>The Terminal is this tab. Commands go on its prompt.</p>
          <ChatStopped />
        </ChatLine>
        <ChatLine who="you" t="10:22">
          How long do I have?
        </ChatLine>
        <ChatTyping />
      </div>
    </Pane>
  ),
}

// Type something and send it: the answer under the box is what Ivy would say to it.
export const Input: Story = {
  name: 'Composer: idle, typed, while she speaks, while she listens, the microphone closed and open',
  render: () => {
    const [sent, setSent] = useState<string[]>([])
    const send = (t: string) => setSent((s) => [...s, t])
    return (
      <div className="flex flex-col gap-6">
        <Pane>
          <div className="border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">
            <ChatInput onSend={send} />
          </div>
        </Pane>
        <Pane>
          <div className="border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">
            <ChatInput onSend={send} speaking onStop={() => {}} />
          </div>
        </Pane>
        <Pane>
          <div className="border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">
            <ChatInput
            onSend={send}
            placeholder="Say it, or type your answer"
            status={
              <span className="flex items-center gap-2 t-p3 text-[var(--tsr-text-body)]">
                <Fa name="o-microphone" size={13} className="text-[var(--tsr-success-strong)]" />
                Ivy is listening
              </span>
            }
          />
          </div>
        </Pane>
        {/* Where the browser gives words for speech: the microphone is the main action while nothing is typed. */}
        <Pane>
          <div className="border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">
            <ChatInput onSend={send} placeholder="Talk to Ivy, or type" talk={{ on: false, onPress: () => {} }} />
          </div>
        </Pane>
        <Pane>
          <div className="border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">
            <ChatInput
              onSend={send}
              placeholder="Talk to Ivy, or type"
              talk={{ on: true, onPress: () => {} }}
              status={
                <span className="flex items-center gap-2 t-p3 text-[var(--tsr-text-body)]">
                  <MicBars lit={9} of={23} />
                  Ivy is listening
                </span>
              }
            />
          </div>
        </Pane>
        <div className="w-[328px] bg-[var(--tsr-bg-surface)] p-4 empty:hidden">
          {sent.map((t, i) => (
            <div key={i}>
              <ChatLine who="you">{t}</ChatLine>
              <ChatLine who="ivy">{ivyAnswer(t).say}</ChatLine>
            </div>
          ))}
        </div>
      </div>
    )
  },
}
