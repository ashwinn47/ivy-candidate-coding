import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ReactNode } from 'react'
import { ChatHeader, ChatInput, ChatLine, ivyAnswer } from '../Chat'
import { IvyMark, Spoken } from '../Ivy'
import { CallOut, VideoTile, type CallNotice } from '../RealTime'
import { Fa, TsrButton, TsrIconButton } from '../tessera'
import { CANDIDATE } from '../task'
import { useCamera } from './desk'

// The parts of the chat pane: the header, the thread and the input after the chat panel of the Interview Rooms
// (Tessera Chat file, page V5, node 4946:29347; v136), and the call-out that holds the candidate's tile and the
// call's controls as one object (v132).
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
  name: 'Thread: Ivy in the AI bubble, you on the right',
  render: () => (
    <Pane>
      <div className="bg-[var(--tsr-bg-muted)] p-4">
        <ChatLine who="ivy" t="10:20">
          Before we get to the code, tell me a little about yourself and the work you have been doing.
        </ChatLine>
        <ChatLine who="you" t="10:21">
          I am a front-end developer with four years in React.
        </ChatLine>
        <ChatLine who="ivy" t="10:21">
          Thank you, {CANDIDATE.first}. Good to have you here.
        </ChatLine>
        {/* The next one in a row from the same speaker has no name over it. */}
        <ChatLine who="ivy" t="10:21" head={false}>
          Now to the coding part.
        </ChatLine>
        <div className="my-3 flex items-start gap-2 t-p3 text-[var(--tsr-text-body)]">
          <Fa name="o-check-circle" size={14} className="mt-0.5 shrink-0 text-[var(--tsr-success-strong)]" />
          <span>
            Step done · Install the dependencies <span className="text-[var(--tsr-text-subtle)]">· 10:24</span>
          </span>
        </div>
        <ChatLine who="ivy" t="10:24" speaking>
          <Spoken text={SAID} upto={24} />
        </ChatLine>
      </div>
    </Pane>
  ),
}

// Type something and send it: the answer under the box is what Ivy would say to it.
export const Input: Story = {
  name: 'Input: empty, typed, while she speaks, while she listens',
  render: () => {
    const [sent, setSent] = useState<string[]>([])
    const send = (t: string) => setSent((s) => [...s, t])
    return (
      <div className="flex flex-col gap-6">
        <Pane>
          <ChatInput onSend={send} />
        </Pane>
        <Pane>
          <ChatInput onSend={send} speaking onStop={() => {}} />
        </Pane>
        <Pane>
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
        </Pane>
        <div className="w-[328px] bg-[var(--tsr-bg-muted)] p-4 empty:hidden">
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

const controls = (
  <>
    <div className="flex items-center gap-3">
      <TsrIconButton icon="o-microphone" title="Mute" />
      <TsrIconButton icon="o-video-camera" title="Turn the camera off" />
    </div>
    <TsrIconButton icon="o-cog-6-tooth" title="Settings" />
  </>
)
const tile = (on: boolean, children?: ReactNode, mic: 'on' | 'off' = 'on') => (
  <VideoTile on={on} name={CANDIDATE.name} mic={mic} initials={CANDIDATE.initials} avatarPx={64} className="aspect-[284/172] w-full">
    {children}
  </VideoTile>
)
const callOut = (name: string, notice: CallNotice | null, mic: 'on' | 'off' = 'on', shut = false, camOn = true): Story => ({
  name,
  render: () => (
    <Pane>
      <CallOut tile={tile(false, undefined, mic)} controls={controls} notice={notice} shut={shut} camOn={camOn} />
    </Pane>
  ),
})
export const CallOutCalm = callOut('Call-out: nothing to say', null)
export const CallOutCameraOff = callOut('Call-out: the camera is off', { tone: 'warning', icon: 'o-video-camera-slash', text: 'Your camera is off' })
export const CallOutHeld = callOut('Call-out: the session waits for the camera', { tone: 'error', icon: 'o-video-camera-slash', text: 'Turn your camera on to continue' })
export const CallOutMuted = callOut('Call-out: muted while Ivy listens', { tone: 'warning', icon: 'o-microphone-slash', text: 'You are muted' }, 'off')
// What an integrity check would say here once those join the call-out. Not wired to a real check.
export const CallOutIntegrity = callOut('Call-out: an integrity notice (example)', { tone: 'warning', icon: 'o-eye-slash', text: 'Stay in the picture' })
// Folded by the arrow at the end of the controls: the picture is put away and a line stands in for it.
export const CallOutFolded = callOut('Call-out, folded: your camera is on', null, 'on', true)
export const CallOutFoldedOff = callOut('Call-out, folded: the camera is off', { tone: 'warning', icon: 'o-video-camera-slash', text: 'Your camera is off' }, 'on', true, false)
export const CallOutFoldedHeld = callOut('Call-out, folded: the session waits for the camera', { tone: 'error', icon: 'o-video-camera-slash', text: 'Turn your camera on to continue' }, 'on', true, false)
export const CallOutLive: Story = {
  name: 'Call-out: with this camera',
  render: () => {
    const stream = useCamera()
    return (
      <Pane>
        <CallOut
          controls={controls}
          tile={tile(
            !!stream,
            <video autoPlay muted playsInline ref={(v) => void (v && stream && v.srcObject !== stream && (v.srcObject = stream))} className="h-full w-full object-cover [transform:scaleX(-1)]" />,
          )}
        />
      </Pane>
    )
  },
}
