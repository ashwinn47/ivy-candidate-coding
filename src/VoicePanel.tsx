import { useState, type ReactNode } from 'react'
import { ChatInput } from './Chat'
import { TsrButton } from './tessera'
import { IvyOrb, ORB_SMALL, type OrbTurn } from './alt/IvyOrb'
import { TwoLines } from './alt/TwoLines'

// Coding 2's chat column (v240): the conversation version's way of talking, in the column beside the workspace.
// No history: Ivy's orb (100), and under it one caption of two lines, her line as she says it or the candidate's
// words as she hears them. At the foot a button, "Type a message"; pressed, it is the chat's text box, which goes
// back to the button once the message is sent, or when it is left empty. `data-thread` and `data-chat-foot` keep
// the places the walkthrough points at.
export function VoicePanel({ turn, speaking, line, onSend, placeholder, waiting, hearing }: { turn: OrbTurn; speaking: boolean; line: ReactNode; onSend: (text: string) => void; placeholder: string; waiting: boolean; hearing: boolean }) {
  const [typing, setTyping] = useState(false)
  return (
    <>
      <div data-thread data-spot="chat" data-voice-panel={turn} className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 bg-[var(--tsr-bg-surface)] px-6 text-center">
        <IvyOrb turn={turn} speaking={speaking} size={ORB_SMALL} />
        <TwoLines data-voice-line lh={30} className="t-n3 w-full text-[var(--tsr-text-tertiary)]">
          {line}
        </TwoLines>
      </div>
      <div data-chat-foot className="shrink-0 border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">
        {typing ? (
          <ChatInput orb={false} autoFocus onSend={(t) => (onSend(t), setTyping(false))} onLeaveEmpty={() => setTyping(false)} placeholder={placeholder} waiting={waiting} speaking={speaking} hearing={hearing} />
        ) : (
          // As high as the text box it opens (96), so nothing above moves; the button at the foot, level with Submit.
          <div className="flex h-24 items-end justify-center px-4 pb-2">
            <TsrButton icon="o-pencil" data-act="type-message" onClick={() => setTyping(true)}>
              Type a message
            </TsrButton>
          </div>
        )}
      </div>
    </>
  )
}
