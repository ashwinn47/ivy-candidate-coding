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

// One turn of the conversation: everything one side says before the other does, in one bubble, a paragraph a
// line. `head`: the speaker's name goes over it. `t` is the time, under the text. `speaking`: the one Ivy is on
// (the word she is on is marked inside it). `quiet`: a turn of Ivy's that is behind her latest one.
// Ivy's bubble is the page's surface with a hairline round it and the text colour on it, as any text to be read
// is: the gradient of the Alvy bubble made 14 px white text hard to read, and a run of them a wall of colour.
// That it is her is said by her name over the turn and her mark in the header. Her latest turn is at full
// strength and the ones behind it are in the body colour, so the eye goes to what she said last. The size does
// not change, so nothing moves when a new turn comes.
export function ChatLine({ who, t, head = true, speaking = false, quiet = false, children }: { who: 'ivy' | 'you'; t?: string; head?: boolean; speaking?: boolean; quiet?: boolean; children: ReactNode }) {
  const mine = who === 'you'
  return (
    <div data-msg={who} {...(speaking ? { 'data-speaking': '' } : {})} {...(quiet && !mine ? { 'data-quiet': '' } : {})} className={`flex flex-col gap-2 ${head ? 'mt-2 first:mt-0' : 'mt-1'} ${mine ? 'items-end' : 'items-start'}`}>
      {head && <span className="t-l1 text-[var(--tsr-text-primary)]">{mine ? 'You' : 'Ivy'}</span>}
      <div className={`flex max-w-[min(306px,92%)] flex-col gap-1 rounded-xl p-2.5 transition-colors duration-200 ${mine ? 'items-end bg-[var(--tsr-bg-accent-elevated)] text-[var(--tsr-text-primary)]' : `items-start border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] ${quiet ? 'text-[var(--tsr-text-body)]' : 'text-[var(--tsr-text-primary)]'}`}`}>
        <div className="t-p2 flex min-w-14 flex-col gap-2 [overflow-wrap:anywhere]">{children}</div>
        {t && <span className="t-p4 text-[var(--tsr-text-subtle)]">{t}</span>}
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
  { match: /timer|clock|time( left)?/, say: 'The time left is here, in the middle of the top bar. The switch beside it hides it.', at: ['[data-timer]'] },
  { match: /record(ed|ing)?/, say: 'The red mark on your picture, here, says the session is being recorded.', at: ['[data-self-view]', '[data-self-card]'] },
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
  if (/how long|how much time|time left|\bminutes\b|deadline|\bclock\b|\btimer\b/.test(q)) return { say: `The session is ${INVITE.minutes} minutes. The time left is in the middle of the top bar.` }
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
