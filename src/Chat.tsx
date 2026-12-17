import { agentName } from './ivys'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Fa } from './tessera'
import { SHELL } from './kind'
// Where Progress is: under the files, or under the chat in Coding 3 (v289).
const MAP_UNDER = SHELL ? 'chat' : 'files'
import { HELP_TOPICS, INVITE, STARTER } from './task'
import { IvyOrb, ORB_MARK } from './alt/IvyOrb'

// The chat with Ivy, after the agentic chat of the Tessera Chat file (page V3 Agentic, node 3276:43806, the pane
// of the frames 00.2 to 00.24; the parts are on the pages Bubbles, Headers, Inputs and Cards as "Livy / ...").
// The file's other pages were read for it too: V1 Basic, V2 Proctoring and V5 Interview Rooms are chats between
// people (a bubble for each side, Alvy in the AI gradient), V4 Assessment Engine is an authoring assistant, and
// the Mobile pages are the same parts at phone width. V3 is the one where an agent leads, so Ivy follows V3.
// The pane is one white surface: a Chat Header (a hairline under it, the spark and the name in H5), the thread
// 16 in from the sides with 32 between turns, and the composer at the foot under a hairline.
// What the agent says is plain text across the pane, P2, with no bubble and no name over it. What the candidate
// says is the Sender bubble at the right (bg-accent-elevated, radius 12, 10 of padding). The time of a turn
// shows on hover only, under it, where the file has its row of message actions.
// Left out: the message actions themselves. Copy was there in v157 and Aswin took it out ("No need for copy
// here"); Retry and the thumbs have nothing behind them (the candidate does not rate or regenerate the
// interviewer), nor has Edit on a sent message (Ivy has already taken it). Also the suggestion chips and the cards, the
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

// One turn of the conversation: everything one side says before the other does, a paragraph a line. `t` is the
// time: as in the file it shows on hover only, in the row under the turn where the file has its message actions.
// The row is drawn in the 32 between two turns and takes no room of its own, so nothing in the thread moves.
// `speaking`: the one Ivy is on (the word she is on is marked inside it); it has no row. `follows`: the turn
// before it is the same side's (Ivy stopped to wait and nobody spoke), so it sits 16 under it, not 32; the time
// then goes under the last turn of the run.
// `avatar` (v298): the candidate's chosen avatar, small, beside their bubble, so the choice they made stays with them.
export function ChatLine({ who, t, speaking = false, follows = false, avatar, children }: { who: 'ivy' | 'you'; t?: string; speaking?: boolean; follows?: boolean; avatar?: ReactNode; children: ReactNode }) {
  const mine = who === 'you'
  return (
    <div data-msg={who} {...(speaking ? { 'data-speaking': '' } : {})} className={`group/turn relative flex flex-col first:mt-0 ${follows ? 'mt-4' : 'mt-8'} ${mine ? 'items-end' : 'items-start'}`}>
      {mine ? (
        <div className="flex items-end gap-1.5">
        <div className="max-w-[min(298px,92%)] rounded-xl bg-[var(--tsr-bg-accent-elevated)] p-2.5 text-[var(--tsr-text-primary)]">
          <div className="t-p2 flex min-w-14 flex-col gap-2 [overflow-wrap:anywhere]">{children}</div>
        </div>
          {avatar && !follows && <span data-msg-avatar className="h-5 w-5 shrink-0 overflow-hidden rounded-full">{avatar}</span>}
          {avatar && follows && <span aria-hidden className="w-5 shrink-0" />}
        </div>
      ) : (
        <div className="t-p2 flex w-full flex-col gap-2 text-[var(--tsr-text-primary)] [overflow-wrap:anywhere]">{children}</div>
      )}
      {t && !speaking && (
        <span data-msg-time className="t-p3 pointer-events-none absolute right-0 top-full flex h-8 items-center text-[var(--tsr-text-subtle)] opacity-0 transition-opacity duration-150 group-hover/turn:opacity-100">
          {t}
        </span>
      )}
    </div>
  )
}

// What the candidate said aloud, in their bubble (v273, Mani on 3 Dec: "you don't need to put my text on the
// screen"): that they answered, or asked, by voice, and not the words as speech to text heard them, which can be
// wrong and make them think that is why something went wrong. What they type shows as typed.
export function SpokenNote({ text }: { text: string }) {
  return (
    <p data-voice-note className="flex items-center gap-1.5 text-[var(--tsr-text-tertiary)]">
      <Fa name="o-microphone" size={14} className="shrink-0" />
      {isQuestion(text) ? 'Asked by voice' : 'Answered by voice'}
    </p>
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

// About to answer: the three dots of the file's typing indicator (Loading tier 1), where her reply will be.
export function ChatTyping() {
  return (
    <div data-typing role="status" aria-label="About to answer" className="chat-typing mt-8 flex h-[33px] items-center gap-1.5 first:mt-0">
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

// The composer, after Livy / Chat input, without its box: Aswin took the outline off ("remove the input outline
// and just add a divider between the chats and the input"), so in the pane it is the foot of the surface with a
// hairline over it, which the pane draws. 16 inside. The text is on top; under it a row with what the session
// has to say at the left (that Ivy is listening) and, at the right, the count once something is typed and the
// button. Send is Tessera's secondary button, 36 square (Aswin: "the send and mic button in chat input use
// secondary button"): at half strength with nothing to send, at full strength when there is.
// Enter sends, Shift and Enter makes a new line; the text grows to five lines and then scrolls (Multiline).
// There is no Stop: the candidate cannot cut Ivy short (Aswin: "don't let the user stop any response"); what is
// typed while she speaks is answered when her line ends. Once something is asked, the whole input is off until
// she has answered it (`waiting`). There is no microphone button either: the microphone is always on and the
// candidate cannot turn it off (Aswin: "lets keep the mic on and not let the user turn if off"). `hearing` is
// that she hears them now; the session puts what it says about it at the left (`status`).
export const CHAT_MAX = 500
// `orb` false: no orb on the left (Coding 2's panel has its own); `autoFocus`: the cursor in the box at once;
// `onLeaveEmpty`: the box was left (or Escape pressed) with nothing in it (v240).
// `before`: something at the left end of the row, across from Send (Coding 3's chat history, v286; it was after
// Send, `after`, in v284). `tight`: the row of buttons 8 from the sides, not 16 (Coding 3, v287).
export function ChatInput({ onSend, placeholder = 'Ask anything', speaking = false, disabled = false, waiting = false, status, hearing = false, orb = true, autoFocus = false, onLeaveEmpty, before, after, tight = false }: { onSend: (text: string) => void; placeholder?: string; speaking?: boolean; disabled?: boolean; waiting?: boolean; status?: ReactNode; hearing?: boolean; orb?: boolean; autoFocus?: boolean; onLeaveEmpty?: () => void; before?: ReactNode; after?: ReactNode; tight?: boolean }) {
  const [text, setText] = useState('')
  const box = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 100)}px`
  }, [text])
  const ready = text.trim().length > 0
  // `waiting`: Ivy is answering what was just asked, and nothing more can be asked until she has. The field and
  // Send are off for that time; the input keeps its place and its colour. If the candidate was typing
  // when it went off, the cursor is back in the field when it comes on again.
  const typing = useRef(false)
  const send = () => {
    if (!ready || disabled || waiting) return
    typing.current = true
    onSend(text.trim())
    setText('')
  }
  useEffect(() => {
    if (waiting || !typing.current) return
    typing.current = false
    box.current?.focus()
  }, [waiting])
  return (
    <div data-chat-input data-state={disabled ? 'disabled' : waiting ? 'waiting' : speaking ? (ready ? 'running-typing' : 'running') : ready ? 'typing' : hearing ? 'hearing' : 'idle'} className={`flex cursor-text flex-col gap-4 px-4 pb-2 pt-4 ${disabled ? 'bg-[var(--tsr-bg-muted)]' : 'bg-[var(--tsr-bg-surface)]'}`} onClick={(e) => e.target === e.currentTarget && box.current?.focus()}>
      <textarea
        ref={box}
        id="chat-text"
        rows={1}
        value={text}
        maxLength={CHAT_MAX}
        disabled={disabled || waiting}
        placeholder={placeholder}
        aria-label="Your message"
        onChange={(e) => setText(e.target.value)}
        autoFocus={autoFocus}
        onBlur={() => !text.trim() && onLeaveEmpty?.()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) (e.preventDefault(), send())
          if (e.key === 'Escape' && !text.trim()) onLeaveEmpty?.()
        }}
        className="t-p2 block w-full resize-none bg-transparent text-[var(--tsr-text-primary)] outline-none placeholder:text-[var(--tsr-text-subtle)]"
      />
      <div data-chat-row className={`flex h-9 items-center justify-between gap-3 ${tight ? '-mx-2' : ''}`}>
        {/* Ivy's orb at 32 on the left (v236): orange while she speaks, blue and moving with the microphone while she
            listens; Send on the right as before, on once something is typed. The row sits 8 from the foot, so it
            is level with Submit in the workspace's bar beside it (52 high, its button in the middle). */}
        <span className="flex min-w-0 flex-1 items-center gap-3">
          {before}
          {orb && (
            <span data-chat-orb={speaking || waiting ? 'ivy' : hearing ? 'you' : 'ivy'} className="-ml-1 flex h-9 w-9 shrink-0 items-center justify-center">
              <IvyOrb turn={speaking || waiting || !hearing ? 'ivy' : 'you'} speaking={speaking} size={ORB_MARK} />
            </span>
          )}
          {status}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {ready && (
            <span data-chat-count className="t-p3 tabular mr-1 text-[var(--tsr-text-subtle)]">
              {text.length}/{CHAT_MAX}
            </span>
          )}
          <button type="button" data-act="chat-send" title="Send" aria-label="Send" disabled={!ready || disabled || waiting} onClick={send} className={`t-focus-gray flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--tsr-border-primary)] text-[var(--tsr-text-primary)] transition-colors duration-150 ${ready && !disabled ? 'hover:bg-[var(--tsr-bg-muted)] active:bg-[var(--tsr-bg-elevated)]' : 'pointer-events-none opacity-50'}`}>
            <SendGlyph />
          </button>
          {after}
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
  { match: /run (the )?tests?|test button|run button/, say: 'Run tests is here, at the right end of the editor tabs.', at: ['[data-act="run"]'] },
  { match: /submit|hand ?in|finish|done button|leave|quit|exit|end (the )?session/, say: 'Submit is here, at the top right. It asks you to confirm.', at: ['[data-act="submit"]'] },
  { match: /terminal|command line|console|shell|npm|install|where do i type/, say: 'The Terminal is this tab. Commands go on its prompt.', at: ['[data-act="tab:terminal:1"]', '[data-spot="editor"]'] },
  { match: /test results?|tests? tab|failing tests?|which tests?|test output/, say: 'The Tests tab is here. It shows every test and why a failing one fails.', at: ['[data-act="tab:tests"]', '[data-act="run"]'] },
  { match: /test file|app\.test|write (a|my) test|add (a|my) test/, say: 'The tests are in App dot test dot jsx, here. Yours go in the same file.', at: ['[data-spot="file:src/App.test.jsx"]', '[data-spot="dir:src"]'] },
  { match: /app\.jsx|the code|source|which file|where do i (code|edit|work|write)|editor/, say: 'You work in App dot jsx, here.', at: ['[data-act="tab:src/App.jsx"]', '[data-spot="file:src/App.jsx"]', '[data-spot="dir:src"]'] },
  { match: /preview|the app|running app|browser|bookshelf|see (it|my changes)/, say: 'The Preview is this tab. It shows the app from your code, and reloads when you save.', at: ['[data-act="tab:preview"]', '[data-spot="editor"]'] },
  { match: /readme|brief|instructions?|task (description|list|details)|the tasks?|requirements?|what to do/, say: 'The brief is the README, here. Every task is written out in it.', at: ['[data-act="tab:README.md"]', '[data-spot="file:README.md"]'] },
  { match: /help( pages?)?|guide|how-?to/, say: 'The help pages are in this folder: installing, running, the Preview, the tests and submitting.', at: ['[data-spot="dir:help"]', '[data-spot="files"]'] },
  { match: /files?|folders?|project tree|explorer/, say: 'The project files are here, on the left.', at: ['[data-spot="files"]'] },
  { match: /progress|checklist|steps?|map|how far|what is left|what's left/, say: `Progress is here, under the ${MAP_UNDER}. It ticks off as you work.`, at: ['[data-spot="tasks"]'] },
  { match: /microphone|\bmic\b|mute/, say: 'Your microphone is always on. Just speak, and I hear you whenever I am not speaking myself.', at: ['[data-listening]', '[data-chat-input]'] },
  { match: /camera|my (video|picture)|settings|speaker|sound/, say: 'Your camera and its settings are here.', at: ['[data-self-card]', '[data-self-view]'] },
  { match: /timer|clock|time( left)?/, say: 'The timer is here, in the middle of the top bar. It counts up from the start. The switch beside it hides it.', at: ['[data-timer]'] },
  { match: /record(ed|ing)?/, say: 'The red mark on your picture, here, shows while the session is being recorded. It starts when the walkthrough is over.', at: ['[data-self-view]', '[data-self-card]'] },
  { match: /leave|exit|quit|end (the )?(session|call|assessment)|close/, say: 'Leave is here, at the top right. It ends the session without submitting.', at: ['[data-leave]'] },
  { match: /chat|message|talk to you|ask you/, say: 'We talk here. Type in the box at the foot, or just say it.', at: ['[data-chat-input]', '[data-thread]'] },
]
// A line that asks where something is: "where is...", "I cannot find...", "show me...", "point it out",
// "which tab...".
const asksWhere = (q: string) => /\bwhere\b|\bwhere's\b|\bwheres\b|can ?not find|can't find|cannot see|can't see|\bfind\b|\blocate\b|show (me|us|it|that|this|where)|\bpoint\b|highlight|which (tab|button|file|pane|one)|how do i (open|get to|see|find)/.test(q)

const onScreen = (sel: string) => {
  const r = document.querySelector(sel)?.getBoundingClientRect()
  return !!r && r.width > 0 && r.height > 0
}

// A file of the project, asked for by its name ("where is BookCard", "show me books.js"). Its row in the files
// is pointed at; if its folder is shut, the folder is, and she says to open it. The three files the list above
// has its own words for are left to it.
const OWN_WORDS = new Set(['README.md', 'src/App.jsx', 'src/App.test.jsx'])
function findFile(q: string): { say: string; point: string[] } | null {
  if (typeof document === 'undefined') return null
  for (const f of STARTER) {
    if (OWN_WORDS.has(f.name)) continue
    const base = f.name.split('/').pop()!
    const stem = base.replace(/\.[^.]+$/, '').toLowerCase()
    // Said or typed loosely, the way a name is spoken: "the book js file" is books.js, "search bar jsx" is
    // SearchBar.jsx, "app dot test dot jsx" is App.test.jsx. The name's words, with or without its last s, and
    // then its ending or the word "file", so that "a book" alone is not taken for books.js.
    const ext = base.split('.').pop()!.toLowerCase()
    const spoken = base
      .replace(/\.[^.]+$/, '')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .toLowerCase()
      .replace(/s$/, '')
      .split(/[ .]/)
      .map((w) => w.replace(/[^a-z0-9]/g, ''))
      .join('(?:\\s*(?:\\.|dot)\\s*|\\s*)')
    const loose = new RegExp(`\\b${spoken}s?(?:\\s*(?:\\.|dot)?\\s*${ext}\\b|\\s+file\\b)`).test(q)
    if (!q.includes(base.toLowerCase()) && !(stem.length >= 4 && new RegExp(`\\b${stem}\\b`).test(q)) && !loose) continue
    const row = `[data-spot="file:${f.name}"]`
    if (onScreen(row)) return { say: `${base} is here, in the files.`, point: [row] }
    const parts = f.name.split('/').slice(0, -1)
    while (parts.length) {
      const dir = `[data-spot="dir:${parts.join('/')}"]`
      if (onScreen(dir)) return { say: `${base} is in the ${parts[parts.length - 1]} folder, here. Open the folder to see it.`, point: [dir] }
      parts.pop()
    }
    return { say: `${base} is in the project files, on the left.`, point: ['[data-spot="files"]'] }
  }
  return null
}

// Anything else that is on the screen and has a name: a button, a tab, a field. The words of the question that
// say what is asked for (not "where", "the", "button") are looked for in the names the things on screen carry
// (their label, their tooltip, their placeholder, their own text), and the best match is pointed at. This is
// how she can point at what the list above has no entry for, and at things added later.
const SKIP = new Set('where wheres is are was the a an can could would you please show me us point out to at find locate i cannot cant can not see which one how do does did open get it its my your this that these those of in on for and or button buttons tab tabs pane panel icon thing things located there here what look like want need go have has be exactly again screen page window workspace editor'.split(' '))
let pointNo = 0
function findOnScreen(q: string): { say: string; point: string[] } | null {
  if (typeof document === 'undefined') return null
  const words = q.replace(/[^a-z0-9.\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !SKIP.has(w))
  if (!words.length) return null
  let best: { el: HTMLElement; label: string; score: number } | null = null
  for (const el of document.querySelectorAll<HTMLElement>('button, [role="tab"], a[href], input, textarea, select, [data-spot]')) {
    if (el.closest('[data-thread], [data-presenter], [role="dialog"], .monaco-editor, [aria-hidden="true"]')) continue
    const r = el.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0 || r.bottom < 0 || r.top > window.innerHeight) continue
    const label = (el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('placeholder') || (el.innerText || '').split('\n')[0] || '').trim()
    if (!label || label.length > 48) continue
    const names = label.toLowerCase().replace(/[^a-z0-9.\s-]/g, ' ').split(/\s+/).filter(Boolean)
    let score = 0
    for (const w of words) {
      if (names.includes(w)) score += 2
      else if (w.length >= 4 && names.some((n) => n.startsWith(w) || (n.length >= 4 && w.startsWith(n)))) score += 1
    }
    // A name made of few words that are all asked for is a better answer than a long one that has one of them.
    if (score > 0 && (!best || score > best.score || (score === best.score && label.length < best.label.length))) best = { el, label, score }
  }
  if (!best) return null
  document.querySelectorAll('[data-ivy-point]').forEach((e) => e.removeAttribute('data-ivy-point'))
  best.el.setAttribute('data-ivy-point', String(++pointNo))
  return { say: `It is here: ${best.label}.`, point: [`[data-ivy-point="${pointNo}"]`] }
}

// What Ivy says to something typed or said that is not an answer to her own question. She explains the project
// and how the workspace works; she does not give the fix. A question about where something is gets it pointed at
// (`point`); a how-to question opens its help page (`open`). The first match wins, so the narrower ones come first.
export function ivyAnswer(text: string): { say: string; open?: string; point?: string[] } {
  const q = text.toLowerCase()
  // Where something is: a file by its name, then the places she has her own words for. Anything else on the
  // screen that carries the name asked for comes last, after the questions she has answers to.
  const where = asksWhere(q)
  if (where) {
    const file = findFile(q)
    if (file) return file
    const place = PLACES.find((p) => p.match.test(q))
    if (place) return { say: place.say, point: place.at }
  }
  if (/\bhint\b|\bstuck\b|the answer|solution|solve it|fix it for|do it for|what is wrong|what's wrong/.test(q)) return { say: 'I cannot give you the fix. Run the tests: the name of each failing test says what is expected, and the task in the README says the same in words.' }
  if (/how long|how much time|time left|\bminutes\b|deadline|\bclock\b|\btimer\b/.test(q)) return { say: `The session is ${INVITE.minutes} minutes. The timer in the middle of the top bar shows how much of it has gone.` }
  if (/\bgoogle\b|\bsearch the web\b|\bdocs?\b|\bmdn\b|stack ?overflow|look (it|things) up/.test(q)) return { say: 'Yes. The browser, the console, the React docs and MDN are all fine to use.' }
  // v344: she gives her name and is never called an AI agent, so asked outright what she is, she says it plainly.
  if (/\bare you (an? |really |actually )*(real|human|person|ai|bot|robot|machine|computer|software)\b|\bam i (talking|speaking) (to|with)\b|\bwhat are you\b(?! (doing|looking|asking|waiting))/.test(q)) return { say: `I am ${agentName()}. I am not a person: I am software that takes you through this assessment.` }
  if (/\bwho are you\b|\bwhat('s| is) your name\b|\byour name\b/.test(q)) return { say: `I am ${agentName()}. I take you through this assessment.` }
  if (/chatgpt|copilot|\bclaude\b|\bgemini\b|\bai\b|assistant/.test(q)) return { say: 'Work it out yourself here. At the end I will ask whether you used any tool, and what you kept from it.' }
  // Turning the microphone off: it cannot be, and she says so (it stays on for the whole assessment).
  if (/\b(un)?mute\b|(turn|switch|shut) (off|on) (my |the )?(mic|microphone)|(mic|microphone) (off|on)|(turn|switch|shut) (my |the )?(mic|microphone) (off|on)/.test(q)) return { say: 'Your microphone stays on for the whole assessment, and it cannot be turned off. I hear you whenever I am not speaking myself.' }
  if (/record|camera|microphone|\bmic\b|who (sees|watches)|privacy/.test(q)) return { say: 'From the end of the walkthrough the session is recorded: your screen here, your camera and your voice. It goes to the hiring team and nobody else.' }
  if (/which task|what (do i|should i) do|what now|what next|where do i start|next step/.test(q)) return { say: `Progress, under the ${MAP_UNDER}, shows the step you are on. The tasks go in order, and each one is in the README.` }
  // Asked where something is: whatever on the screen has that name is pointed at, before a help page is opened.
  const seen = where ? findOnScreen(q) : null
  if (seen) return seen
  const topic = HELP_TOPICS.find((t) => t.match.test(text))
  if (topic) return { say: `I have opened the help page on ${topic.topic}.`, open: topic.file }
  // Asked where something is, and nothing on the screen has that name.
  if (where) return { say: 'I cannot see that on the screen. Tell me the name it has there, or what you want to do, and I will point at it.' }
  return { say: 'I have noted that for the team. If it is about the project, the README has the brief, and I can explain any part of it.' }
}

// A typed line that asks something, as against one that answers what Ivy asked.
// A request to be shown something counts as one ("point out the terminal", "show me the tests").
export const isQuestion = (text: string) => /\?\s*$/.test(text) || /^(how|what|where|when|why|which|who|can|could|do|does|is|are|should|may|point|show|find|locate|highlight)\b/i.test(text.trim())
