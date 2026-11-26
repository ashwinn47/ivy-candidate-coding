import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Fa } from './tessera'
import { HELP_TOPICS, INVITE } from './task'
import icSend from './assets/chat/send.svg'

// The chat with Ivy, after the chat panel of the Interview Rooms in the Tessera Chat file (page V5, node
// 4946:29347; the frame read was 4946:29653). The panel is: a Chat Header (surface, a hairline under it, the
// spark and the name, actions at the right; the design sets the name in H3, 20, and here it is H5, 16, as
// Aswin asked); the thread on bg-muted, 16 in from the sides, 8 between
// messages; and the input on surface with a hairline over it, the text on top and a row of actions under it.
// A message is the speaker's name in L1 over a bubble: 10 of padding, radius 12, the text in P2 and the time
// under it in P4. Ivy's bubble is the Alvy bubble (the AI gradient, white text, on the left); the candidate's is
// the Sender bubble (bg-accent-elevated, on the right, under "You"). A speaker's name is on the first of their
// messages in a row only. What is added here is the stream: Ivy's line is in her bubble whole from her first word.

// The header of the chat pane. Its height follows the strip beside it, so the two hairlines are one line.
// `quiet`: the pane is not in yet; the title and the hairline are held back, the actions are there.
export function ChatHeader({ title, icon, actions, height = 52, quiet = false, className = '' }: { title: string; icon?: ReactNode; actions?: ReactNode; height?: number; quiet?: boolean; className?: string }) {
  return (
    <div data-chat-header className={`flex shrink-0 items-center justify-between gap-2 border-b bg-[var(--tsr-bg-surface)] pl-4 pr-1 transition-[height,border-color] duration-300 ease-out ${quiet ? 'border-transparent' : 'border-[var(--tsr-border-subtle)]'} ${className}`} style={{ height }}>
      <div data-pane-title className={`flex min-w-0 items-center gap-2 transition-opacity duration-300 ${quiet ? 'invisible opacity-0' : ''}`}>
        {icon}
        <span data-chat-title className="t-h5 min-w-0 truncate text-[var(--tsr-text-primary)]">{title}</span>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  )
}

// One message. `head`: the speaker's name goes over it (the first of a run). `t` is the time, under the text.
// `speaking`: the one Ivy is on (the word she is on is marked inside it).
export function ChatLine({ who, t, head = true, speaking = false, children }: { who: 'ivy' | 'you'; t?: string; head?: boolean; speaking?: boolean; children: ReactNode }) {
  const mine = who === 'you'
  return (
    <div data-msg={who} {...(speaking ? { 'data-speaking': '' } : {})} className={`flex flex-col gap-2 ${head ? 'mt-2 first:mt-0' : 'mt-1'} ${mine ? 'items-end' : 'items-start'}`}>
      {head && <span className="t-l1 text-[var(--tsr-text-primary)]">{mine ? 'You' : 'Ivy'}</span>}
      <div className={`flex max-w-[min(306px,92%)] flex-col gap-1 rounded-xl p-2.5 ${mine ? 'items-end bg-[var(--tsr-bg-accent-elevated)] text-[var(--tsr-text-primary)]' : 'chat-ai items-start text-[var(--tsr-text-on-primary)]'}`}>
        <div className="t-p2 min-w-14 [overflow-wrap:anywhere]">{children}</div>
        {t && <span className={`t-p4 ${mine ? 'text-[var(--tsr-text-secondary)]' : ''}`}>{t}</span>}
      </div>
    </div>
  )
}

// The input: surface, a hairline over it, 16 around (18 under). The text is on top; under it a row with what
// the session has to say at the left (that Ivy is listening) and Send at the right, a 36 icon button that is at
// half strength until there is something to send. Enter sends, Shift and Enter makes a new line; the text grows
// to five lines and then scrolls. While Ivy is speaking and nothing is typed, the button stops her.
// The design's Attach, Link and Code buttons are left out: nothing is behind them here.
export const CHAT_MAX = 500
export function ChatInput({ onSend, placeholder = 'Write something', speaking = false, onStop, disabled = false, status }: { onSend: (text: string) => void; placeholder?: string; speaking?: boolean; onStop?: () => void; disabled?: boolean; status?: ReactNode }) {
  const [text, setText] = useState('')
  const box = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 100)}px`
  }, [text])
  const ready = text.trim().length > 0
  const send = () => {
    if (!ready || disabled) return
    onSend(text.trim())
    setText('')
  }
  const stop = speaking && !ready && !!onStop
  return (
    <div data-chat-input className="flex flex-col gap-3 border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] px-4 pb-[18px] pt-4">
      <textarea
        ref={box}
        id="chat-text"
        rows={1}
        value={text}
        maxLength={CHAT_MAX}
        disabled={disabled}
        placeholder={placeholder}
        aria-label="Message to Ivy"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) (e.preventDefault(), send())
        }}
        className="t-p2 block w-full resize-none bg-transparent text-[var(--tsr-text-primary)] outline-none placeholder:text-[var(--tsr-text-subtle)]"
      />
      <div className="flex h-9 items-center justify-between gap-3">
        <span className="flex min-w-0 flex-1 items-center">{status}</span>
        {stop ? (
          <button type="button" data-act="chat-stop" title="Stop Ivy speaking" aria-label="Stop Ivy speaking" onClick={onStop} className="t-focus-gray flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--tsr-text-primary)] transition-colors duration-200 hover:bg-[var(--tsr-bg-muted)] active:bg-[var(--tsr-border-subtle)]">
            <Fa name="o-stop" size={16} />
          </button>
        ) : (
          <button type="button" data-act="chat-send" title="Send" aria-label="Send" disabled={!ready || disabled} onClick={send} className="t-focus flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 hover:bg-[var(--tsr-bg-accent)] active:bg-[var(--tsr-bg-accent-elevated)] disabled:pointer-events-none disabled:opacity-50">
            <img src={icSend} alt="" width={20} height={20} />
          </button>
        )}
      </div>
    </div>
  )
}

// What Ivy says to something typed that is not an answer to her own question. She explains the project and how
// the workspace works; she does not give the fix. A how-to question opens its help page (`open`).
// The first match wins, so the narrower ones come first.
export function ivyAnswer(text: string): { say: string; open?: string } {
  const q = text.toLowerCase()
  if (/\bhint\b|\bstuck\b|the answer|solution|solve it|fix it for|do it for|what is wrong|what's wrong/.test(q)) return { say: 'I cannot give you the fix. Run the tests: the name of each failing test says what is expected, and the task in the README says the same in words.' }
  if (/how long|how much time|time left|\bminutes\b|deadline|\bclock\b|\btimer\b/.test(q)) return { say: `The session is ${INVITE.minutes} minutes. The clock is in the bar at the bottom, beside Run tests.` }
  if (/\bgoogle\b|\bsearch the web\b|\bdocs?\b|\bmdn\b|stack ?overflow|look (it|things) up/.test(q)) return { say: 'Yes. The browser, the console, the React docs and MDN are all fine to use.' }
  if (/chatgpt|copilot|\bclaude\b|\bgemini\b|\bai\b|assistant/.test(q)) return { say: 'Work it out yourself here. At the end I will ask whether you used any tool, and what you kept from it.' }
  if (/record|camera|microphone|\bmic\b|who (sees|watches)|privacy/.test(q)) return { say: 'The session is recorded: your screen here, your camera and your voice. It goes to the hiring team and nobody else.' }
  if (/which task|what (do i|should i) do|what now|what next|where do i start|next step/.test(q)) return { say: 'Progress, under the files, shows the step you are on. The tasks go in order, and each one is in the README.' }
  const topic = HELP_TOPICS.find((t) => t.match.test(text))
  if (topic) return { say: `I have opened the help page on ${topic.topic}.`, open: topic.file }
  return { say: 'I have noted that for the team. If it is about the project, the README has the brief, and I can explain any part of it.' }
}

// A typed line that asks something, as against one that answers what Ivy asked.
export const isQuestion = (text: string) => /\?\s*$/.test(text) || /^(how|what|where|when|why|which|who|can|could|do|does|is|are|should|may)\b/i.test(text.trim())
