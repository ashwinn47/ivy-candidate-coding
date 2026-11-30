import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Fa } from './tessera'
import { HELP_TOPICS, INVITE } from './task'

// The chat with Ivy, after the agentic chat of the Tessera Chat file (page V3 Agentic, node 3276:43806, the pane
// of the frames 00.2 to 00.24; the parts are on the pages Bubbles, Headers, Inputs and Cards as "Livy / ...").
// The file's other pages were read for it too: V1 Basic, V2 Proctoring and V5 Interview Rooms are chats between
// people (a bubble for each side, Alvy in the AI gradient), V4 Assessment Engine is an authoring assistant, and
// the Mobile pages are the same parts at phone width. V3 is the one where an agent leads, so Ivy follows V3.
// The pane is one white surface: a Chat Header (a hairline under it, the spark and the name in H5), the thread
// 16 in from the sides with 32 between turns, and the composer, a box of its own at the foot.
// What the agent says is plain text across the pane, P2, with no bubble and no name over it. What the candidate
// says is the Sender bubble at the right (bg-accent-elevated, radius 12, 10 of padding). Under a turn is its row
// of message actions: on Ivy's latest finished reply it is there, on earlier turns it comes on hover or focus,
// and on the reply she is still saying it is not there. The time is in that row and shows on hover only.
// Left out, because nothing is behind them here: Retry and the thumbs (the candidate does not rate or regenerate
// the interviewer), Edit on a sent message (Ivy has already taken it), the suggestion chips and the cards, the
// header's New chat, History, Full width and Close, Attach and Mention in the composer, and the line under the
// composer ("AI may make mistakes. Double-check all actions."), which is about actions an agent takes for a
// recruiter.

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

// Copy, the one message action that has something behind it here. For a moment after it is pressed it shows a
// check, which is what the file's "Copied" toast says.
function CopyAction({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  const copy = () => {
    void navigator.clipboard?.writeText(text).then(
      () => (setDone(true), window.setTimeout(() => setDone(false), 1500)),
      () => {},
    )
  }
  return (
    <button type="button" data-act="chat-copy" title={done ? 'Copied' : 'Copy'} aria-label={done ? 'Copied' : 'Copy'} onClick={copy} className="t-focus-gray flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--tsr-text-secondary)] transition-colors duration-150 hover:bg-[var(--tsr-bg-elevated)] active:bg-[var(--tsr-border-subtle)]">
      <Fa name={done ? 'o-check' : 'o-square-2-stack'} size={20} />
    </button>
  )
}

// One turn of the conversation: everything one side says before the other does, a paragraph a line. `t` is the
// time. `speaking`: the one Ivy is on (the word she is on is marked inside it). `copy`: the turn's words, for
// its Copy action. `latest`: Ivy's latest finished reply, whose actions are there without hover. `follows`: the
// turn before it is the same side's (Ivy stopped to wait and nobody spoke), so it sits 16 under it, not 32; the
// actions then go under the last turn of the run and are for the whole run.
// The row of actions is drawn in the 32 between two turns and takes no room of its own, so nothing in the
// thread moves when it comes and goes.
export function ChatLine({ who, t, speaking = false, copy, latest = false, follows = false, children }: { who: 'ivy' | 'you'; t?: string; speaking?: boolean; copy?: string; latest?: boolean; follows?: boolean; children: ReactNode }) {
  const mine = who === 'you'
  const row = !speaking && (!!copy || !!t)
  return (
    <div data-msg={who} {...(speaking ? { 'data-speaking': '' } : {})} className={`group/turn relative flex flex-col first:mt-0 ${follows ? 'mt-4' : 'mt-8'} ${mine ? 'items-end' : 'items-start'}`}>
      {mine ? (
        <div className="max-w-[min(298px,92%)] rounded-xl bg-[var(--tsr-bg-accent-elevated)] p-2.5 text-[var(--tsr-text-primary)]">
          <div className="t-p2 flex min-w-14 flex-col gap-2 [overflow-wrap:anywhere]">{children}</div>
        </div>
      ) : (
        <div className="t-p2 flex w-full flex-col gap-2 text-[var(--tsr-text-primary)] [overflow-wrap:anywhere]">{children}</div>
      )}
      {row && (
        <div data-msg-actions={latest ? 'shown' : 'hover'} className={`absolute top-full z-[1] flex h-8 items-center gap-2 transition-opacity duration-150 ${mine ? 'right-0 flex-row-reverse' : 'inset-x-0 justify-between'} ${latest ? '' : 'opacity-0 focus-within:opacity-100 group-hover/turn:opacity-100'}`}>
          {copy ? <CopyAction text={copy} /> : <span />}
          {t && <span data-msg-time className={`t-p3 text-[var(--tsr-text-subtle)] transition-opacity duration-150 ${latest ? 'opacity-0 group-hover/turn:opacity-100' : ''}`}>{t}</span>}
        </div>
      )}
    </div>
  )
}

// A note in the thread that is neither side speaking: something the workspace did. After the collapsed Reasoning
// line of the file: a 16 icon, the words in P2 in the tertiary text colour, and what is secondary to them (here
// the time) after a dot in the subtle colour. `after`: it follows another note, 8 under it.
export function ChatNote({ tone, t, after = false, children }: { tone?: 'ok' | 'warn'; t?: string; after?: boolean; children: ReactNode }) {
  return (
    <div data-note={tone ?? 'ok'} className={`flex items-start gap-1.5 t-p2 text-[var(--tsr-text-tertiary)] first:mt-0 ${after ? 'mt-2' : 'mt-8'}`}>
      <Fa name={tone === 'warn' ? 'o-exclamation-circle' : 'o-check-circle'} size={16} className={`mt-0.5 shrink-0 ${tone === 'warn' ? 'text-[var(--tsr-warning-strong)]' : 'text-[var(--tsr-text-tertiary)]'}`} />
      <span>
        {children}
        {t && <span className="text-[var(--tsr-text-subtle)]"> · {t}</span>}
      </span>
    </div>
  )
}

// Under a line of Ivy's that the candidate stopped from the composer: the file's "Stopped label", a stop glyph
// and the words in the subtle colour. The line itself is kept whole.
export function ChatStopped() {
  return (
    <p data-stopped className="flex items-center gap-1.5 text-[var(--tsr-text-subtle)]">
      <span aria-hidden className="h-3.5 w-3.5 shrink-0 rounded-[3px] bg-[var(--tsr-text-subtle)]" />
      You stopped this response
    </p>
  )
}

// Ivy is about to answer: the three dots of the file's typing indicator (Loading tier 1), where her reply will be.
export function ChatTyping() {
  return (
    <div data-typing role="status" aria-label="Ivy is about to answer" className="chat-typing mt-8 flex h-[33px] items-center gap-1.5 first:mt-0">
      <i />
      <i />
      <i />
    </div>
  )
}

function SendGlyph() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <path d="M2.25 1.39844C0.902344 0.804688 -0.441406 2.24219 0.238281 3.55078L2.69922 8.28516C2.87109 8.61328 3.19141 8.83594 3.55859 8.88281L10.3906 9.73828C10.5234 9.75391 10.625 9.86719 10.625 10C10.625 10.1328 10.5234 10.2461 10.3906 10.2617L3.55859 11.1172C3.19141 11.1641 2.87109 11.3867 2.69922 11.7148L0.238281 16.4492C-0.441406 17.7578 0.902344 19.1914 2.25391 18.6016L19.2539 11.1445C20.25 10.707 20.25 9.29297 19.2539 8.85547L2.25 1.39844Z" />
    </svg>
  )
}

// The composer (Livy / Chat input): a box of its own, a hairline round it, radius 8, 16 inside. The text is on
// top; under it a row with what the session has to say at the left (that Ivy is listening) and, at the right,
// the count once something is typed and the buttons. Send is a 36 button: outlined and at half strength with
// nothing to send (Idle), filled when there is (Typing). While Ivy speaks, Stop is there (Running), and beside
// Send once something is typed (Running + typing). The box takes the primary colour when the text has the
// focus (Focused). Enter sends, Shift and Enter makes a new line; the text grows to five lines and then scrolls
// (Multiline). The stop glyph is in the subtle text colour, as in the file's "You stopped this response" line:
// the file's button has it in the border colour, which is hard to see.
export const CHAT_MAX = 500
export function ChatInput({ onSend, placeholder = 'Ask Ivy anything', speaking = false, onStop, disabled = false, status }: { onSend: (text: string) => void; placeholder?: string; speaking?: boolean; onStop?: () => void; disabled?: boolean; status?: ReactNode }) {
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
  const stop = speaking && !!onStop
  return (
    <div data-chat-input data-state={disabled ? 'disabled' : stop ? (ready ? 'running-typing' : 'running') : ready ? 'typing' : 'idle'} className={`flex cursor-text flex-col gap-4 rounded-lg border p-4 transition-[border-color,box-shadow] duration-150 focus-within:border-[var(--tsr-interactive-primary)] focus-within:shadow-[0_0_0_0.5px_var(--tsr-interactive-primary)] ${disabled ? 'border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-muted)]' : 'border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]'}`} onClick={(e) => e.target === e.currentTarget && box.current?.focus()}>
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
        <span className="flex shrink-0 items-center gap-2">
          {ready && (
            <span data-chat-count className="t-p3 tabular mr-1 text-[var(--tsr-text-subtle)]">
              {text.length}/{CHAT_MAX}
            </span>
          )}
          {stop && (
            <button type="button" data-act="chat-stop" title="Stop Ivy speaking" aria-label="Stop Ivy speaking" onClick={onStop} className="t-focus-gray flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--tsr-border-primary)] transition-colors duration-150 hover:bg-[var(--tsr-bg-muted)] active:bg-[var(--tsr-bg-elevated)]">
              <span aria-hidden className="h-3.5 w-3.5 rounded-sm bg-[var(--tsr-text-subtle)]" />
            </button>
          )}
          {(!stop || ready) && (
            <button type="button" data-act="chat-send" title="Send" aria-label="Send" disabled={!ready || disabled} onClick={send} className={`t-focus flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 ${ready && !disabled ? 'bg-[var(--tsr-interactive-primary)] text-[var(--tsr-text-on-primary)] hover:brightness-110 active:brightness-95' : 'pointer-events-none border border-[var(--tsr-border-primary)] text-[var(--tsr-interactive-primary)] opacity-50'}`}>
              <SendGlyph />
            </button>
          )}
        </span>
      </div>
    </div>
  )
}

// Where things are. When the candidate asks where something is (or cannot find it, or asks to be shown it), Ivy
// says where and points at it: her pointer goes to it and it is ringed while she speaks. `at` is the thing to
// point at, as selectors in order of preference: the first one that is on screen is used (a tab may be closed,
// a pane hidden). The narrower things come first.
const PLACES: { match: RegExp; say: string; at: string[] }[] = [
  { match: /run (the )?tests?|test button|run button/, say: 'Run tests is here, in the bar at the bottom.', at: ['[data-act="run"]'] },
  { match: /submit|hand ?in|finish|done button/, say: 'Submit is here, at the bottom right. It asks you to confirm.', at: ['[data-act="submit"]'] },
  { match: /terminal|command line|console|shell|npm|install|where do i type/, say: 'The Terminal is this tab. Commands go on its prompt.', at: ['[data-act="tab:terminal:1"]', '[data-spot="editor"]'] },
  { match: /test results?|tests? tab|failing tests?|which tests?|test output/, say: 'The Tests tab is here. It shows every test and why a failing one fails.', at: ['[data-act="tab:tests"]', '[data-act="run"]'] },
  { match: /test file|app\.test|write (a|my) test|add (a|my) test/, say: 'The tests are in App dot test dot jsx, here. Yours go in the same file.', at: ['[data-spot="file:src/App.test.jsx"]', '[data-spot="dir:src"]'] },
  { match: /app\.jsx|the code|source|which file|where do i (code|edit|work|write)|editor/, say: 'You work in App dot jsx, here.', at: ['[data-act="tab:src/App.jsx"]', '[data-spot="file:src/App.jsx"]', '[data-spot="dir:src"]'] },
  { match: /preview|the app|running app|browser|bookshelf|see (it|my changes)/, say: 'The Preview is this tab. It shows the app from your code, and reloads when you save.', at: ['[data-act="tab:preview"]', '[data-spot="editor"]'] },
  { match: /readme|brief|instructions?|task (description|list|details)|the tasks?|requirements?|what to do/, say: 'The brief is the README, here. Every task is written out in it.', at: ['[data-act="tab:README.md"]', '[data-spot="file:README.md"]'] },
  { match: /help( pages?)?|guide|how-?to/, say: 'The help pages are in this folder: installing, running, the Preview, the tests and submitting.', at: ['[data-spot="dir:help"]', '[data-spot="files"]'] },
  { match: /files?|folders?|project tree|explorer/, say: 'The project files are here, on the left.', at: ['[data-spot="files"]'] },
  { match: /progress|checklist|steps?|map|how far|what is left|what's left/, say: 'Progress is here, under the files. It ticks off as you work.', at: ['[data-spot="tasks"]'] },
  { match: /camera|my (video|picture)|microphone|\bmic\b|mute|settings|speaker|sound/, say: 'Your camera, microphone and settings are here.', at: ['[data-self-card]', '[data-self-view]'] },
  { match: /timer|clock|time( left)?|recording/, say: 'The clock is here, at the top left. The session is recorded while it runs.', at: ['[data-recording]'] },
  { match: /leave|exit|quit|end (the )?(session|call)|close/, say: 'Leave is here, at the top right. It ends the session without submitting.', at: ['[data-leave]'] },
  { match: /chat|message|talk to you|ask you/, say: 'We talk here. Type in the box at the foot, or just say it when I am listening.', at: ['[data-chat-input]', '[data-thread]'] },
]
// A line that asks where something is: "where is...", "I cannot find...", "show me...", "which tab...".
const asksWhere = (q: string) => /\bwhere\b|\bwhere's\b|can ?not find|can't find|cannot see|can't see|\bfind\b|\blocate\b|show me|point (me )?(to|at)|which (tab|button|file|pane|one)|how do i (open|get to|see|find)/.test(q)

// What Ivy says to something typed or said that is not an answer to her own question. She explains the project
// and how the workspace works; she does not give the fix. A question about where something is gets it pointed at
// (`point`); a how-to question opens its help page (`open`). The first match wins, so the narrower ones come first.
export function ivyAnswer(text: string): { say: string; open?: string; point?: string[] } {
  const q = text.toLowerCase()
  if (asksWhere(q)) {
    const place = PLACES.find((p) => p.match.test(q))
    if (place) return { say: place.say, point: place.at }
  }
  if (/\bhint\b|\bstuck\b|the answer|solution|solve it|fix it for|do it for|what is wrong|what's wrong/.test(q)) return { say: 'I cannot give you the fix. Run the tests: the name of each failing test says what is expected, and the task in the README says the same in words.' }
  if (/how long|how much time|time left|\bminutes\b|deadline|\bclock\b|\btimer\b/.test(q)) return { say: `The session is ${INVITE.minutes} minutes. The clock is at the top left.` }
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
