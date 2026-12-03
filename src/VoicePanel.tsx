import type { ReactNode } from 'react'
import { ChatInput } from './Chat'
import { IvyOrb, ORB_SMALL, type OrbTurn } from './alt/IvyOrb'
import { TwoLines } from './alt/TwoLines'

// Coding 2's chat column (v240): the conversation version's way of talking, in the column beside the workspace.
// No history: Ivy's orb (100), and under it one caption of two lines, her line as she says it or the candidate's
// words as she hears them. At the foot the chat's text box, as in Coding, always there (v242: "keep the chat input
// as it is"; it was behind a "Type a message" button in v240), without its own small orb, the panel's being just
// over it. `data-thread` and `data-chat-foot` keep the places the walkthrough points at.
// `history`: the live thread, shown in place of the orb and the caption while the header's clock is pressed (v246).
// `status`: whose turn it is in words, under the orb (v248).
// `before`: at the left end of the input's row, across from Send (Coding 3 puts the history clock there, v286).
// `orbSize`: Ivy's size, 100 by default; Coding 3 has her at 140 (v292, Aswin: "make ivy a little more bigger").
export function VoicePanel({ turn, speaking, line, onSend, placeholder, waiting, hearing, history, status, before, tight, orbSize = ORB_SMALL }: { turn: OrbTurn; speaking: boolean; line: ReactNode; onSend: (text: string) => void; placeholder: string; waiting: boolean; hearing: boolean; history?: ReactNode; status?: ReactNode; before?: ReactNode; tight?: boolean; orbSize?: number }) {
  return (
    <>
      {history ?? (
      <div data-thread data-spot="chat" data-voice-panel={turn} className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 bg-[var(--tsr-bg-surface)] px-6 text-center">
        <IvyOrb turn={turn} speaking={speaking} size={orbSize} pulse />
        {status}
        <TwoLines data-voice-line lh={30} className="t-n3 w-full text-[var(--tsr-text-tertiary)]">
          {line}
        </TwoLines>
      </div>
      )}
      <div data-chat-foot className="shrink-0 border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">
        <ChatInput orb={false} onSend={onSend} placeholder={placeholder} waiting={waiting} speaking={speaking} hearing={hearing} before={before} tight={tight} />
      </div>
    </>
  )
}
