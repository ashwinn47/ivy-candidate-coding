import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Fa } from './tessera'
import { VoiceBars } from './Ivy'
import { HELP_TOPICS, INVITE } from './task'

// The chat with Ivy, on Tessera Chat as Livy uses it (Chat file, V3 Agentic): her lines are plain text across the
// pane, with no bubble, picture or name on each one; the candidate's are Sender bubbles on the right; the box at
// the foot is the Livy input, a bordered box with the text on top and its actions in a row under it. What is added
// here is the stream: Ivy's line is on screen whole from her first word and fills as she says it.

// One line of the conversation. `speaking`: the one Ivy is on; the bars of her voice move over it.
export function ChatLine({ who, speaking = false, children }: { who: 'ivy' | 'you'; speaking?: boolean; children: ReactNode }) {
  if (who === 'you')
    return (
      <div data-msg="you" className="mb-4 flex justify-end pl-8">
        <div className="t-p2 rounded-xl bg-[var(--tsr-bg-accent-elevated)] px-3 py-2.5 text-[var(--tsr-text-primary)]">{children}</div>
      </div>
    )
  return (
    <div data-msg="ivy" {...(speaking ? { 'data-speaking': '' } : {})} className="mb-4 t-p2 text-[var(--tsr-text-primary)]">
      {speaking && <VoiceBars on className="mb-1 h-3!" />}
      {children}
    </div>
  )
}

// The input. Enter sends, Shift and Enter makes a new line; the box grows to five lines and then scrolls.
// While Ivy is speaking and nothing is typed, the button stops her (the Livy input's Stop, while it works).
export const CHAT_MAX = 500
// `status` sits at the left of the row of actions: that Ivy is listening, when she is.
export function ChatInput({ onSend, placeholder, speaking = false, onStop, disabled = false, status }: { onSend: (text: string) => void; placeholder: string; speaking?: boolean; onStop?: () => void; disabled?: boolean; status?: ReactNode }) {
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
    <div data-chat-input className="mx-3 mb-1 rounded-lg border border-[var(--tsr-border-primary)] bg-[var(--tsr-bg-surface)] p-2 transition-colors duration-200 focus-within:border-[var(--tsr-interactive-primary)]">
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
        className="t-p2 block w-full resize-none bg-transparent px-1 py-1 text-[var(--tsr-text-primary)] outline-none placeholder:text-[var(--tsr-text-subtle)]"
      />
      <div className="flex h-9 items-center gap-3 pl-1">
        <span className="flex min-w-0 flex-1 items-center">{status}</span>
        {text.length > 0 && (
          <span data-chat-count className="t-p3 tabular text-[var(--tsr-text-subtle)]">
            {text.length}/{CHAT_MAX}
          </span>
        )}
        {stop ? (
          <button type="button" data-act="chat-stop" title="Stop Ivy speaking" aria-label="Stop Ivy speaking" onClick={onStop} className="t-focus-gray flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--tsr-border-primary)] text-[var(--tsr-text-body)] transition-colors duration-200 hover:bg-[var(--tsr-bg-muted)]">
            <Fa name="o-stop" size={14} />
          </button>
        ) : (
          <button type="button" data-act="chat-send" title="Send" aria-label="Send" disabled={!ready || disabled} onClick={send} className="t-focus flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--tsr-interactive-primary)] text-[var(--tsr-text-on-primary)] transition-colors duration-200 hover:bg-[var(--tsr-interactive-hover)] active:bg-[var(--tsr-interactive-click)] disabled:pointer-events-none disabled:opacity-50">
            <Fa name="o-paper-airplane" size={16} />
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
