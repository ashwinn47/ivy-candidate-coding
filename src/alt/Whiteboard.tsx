import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react'
import { BriefTab, KeptPane, WorkTabs } from './WorkTabs'
import { AltShell, type Ctl } from './AltShell'
import { answerFrom } from './answers'
import type { BoardApi } from './Board'
import { Fa, TsrButton, TsrSpinner } from '../tessera'
import { CANDIDATE, COMPANY } from '../task'
import { track } from '../analytics'

// Version 2: a whiteboard round in Excalidraw, with Ivy's voice (UX-1341's whiteboard section, in the coding
// UI's layout family). The task is on the left in three parts, the board in the middle, Ivy's chat on the right.
// For each part Ivy says what to draw; the candidate draws and talks it through (what they say while drawing is
// kept in the chat; she does not reply to it), and tells her when they are done (there is no Done button since
// v231; if the board has something on it and is left alone for 30 seconds, she asks once whether they are done).
// She then reads the board (how many shapes and arrows were added for the part, the words written on it), says
// what she sees, and asks one question about it. A part with almost nothing drawn gets a nudge first.
// The board loads on its own (Excalidraw is large): a loading state while it does, and an error state with
// Try again if it fails.
const Board = lazy(() => import('./Board'))
const PARTS = [
  {
    name: 'Screens and flow',
    ask: 'Draw the main screens of a bookshelf app: the list of books, a book’s own page, and favourites. Then show how a reader moves between them.',
    question: 'Which of these screens does a reader see first, and why that one?',
    noArrows: 'I do not see arrows between the screens yet. How does a reader get from one screen to the next?',
    demo: ['Book list', 'Book page', 'Favourites'],
    demoAnswer: 'The book list, because most readers come to browse, and every other screen starts from a book in it.',
  },
  {
    name: 'Components and data',
    ask: 'Now take the book list screen. Break it into components, and show which component owns which data.',
    question: 'Which component holds the list of books, and how does a child tell it that a book was picked?',
    noArrows: 'Show me with arrows which way the data goes between these components.',
    demo: ['BookList', 'SearchBar', 'BookCard'],
    demoAnswer: 'BookList holds the books and the filter. BookCard gets a callback, and calls it with the book when it is picked.',
  },
  {
    name: 'Data from the server',
    ask: 'Last part. Show how a book gets from the server onto the screen: the request, any caching, and what the reader sees while it loads or when it fails.',
    question: 'What does the reader see while the books are loading, and what if the request fails?',
    noArrows: 'Draw the path of the request with arrows, from the screen to the server and back.',
    demo: ['Screen', 'Cache', 'API /books'],
    demoAnswer: 'Grey placeholder cards while it loads. If it fails, a short message with a Try again button, and the cached list if there is one.',
  },
]
const NUDGE = 'I cannot see much on the board for this part yet. Draw the main pieces as boxes, label them, and tell me when you are done.'
const STILL = 'Are you done with this part? Say so when you are, and I will take a look.'
const STILL_MS = 30000

type Seen = { shapes: number; arrows: number; words: string[] }
function read(api: BoardApi | null, before: Set<string>): Seen {
  const all = (api?.getSceneElements() ?? []).filter((e) => !e.isDeleted && !before.has(e.id))
  return {
    shapes: all.filter((e) => ['rectangle', 'ellipse', 'diamond', 'freedraw', 'frame'].includes(e.type)).length,
    arrows: all.filter((e) => e.type === 'arrow' || e.type === 'line').length,
    words: all.flatMap((e) => (e.type === 'text' && 'text' in e && e.text.trim() ? [e.text.trim().replace(/\s+/g, ' ')] : [])),
  }
}
const list = (w: string[]) => (w.length < 2 ? w[0] ?? '' : `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}`)
const number = (n: number) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n)
function said(s: Seen) {
  const parts = [`${number(s.shapes)} shape${s.shapes === 1 ? '' : 's'}`]
  if (s.arrows) parts.push(`${number(s.arrows)} arrow${s.arrows === 1 ? '' : 's'}`)
  const named = s.words.slice(0, 3).map((w) => (w.length > 28 ? w.slice(0, 28) : w))
  return `I can see ${parts.join(' and ')}${named.length ? `, labelled ${list(named)}` : ''}.`
}

// Loading and error states of the board.
class BoardError extends Component<{ children: ReactNode; onRetry: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div data-wb-error className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
        <Fa name="o-exclamation-triangle" size={24} className="text-[var(--tsr-warning-strong)]" />
        <p className="t-h4 text-[var(--tsr-text-primary)]">The whiteboard did not load</p>
        <p className="t-p2 max-w-[360px] text-[var(--tsr-text-body)]">Check your connection, then try again. Your time is not counted while it loads.</p>
        <TsrButton onClick={() => (this.setState({ failed: false }), this.props.onRetry())}>Try again</TsrButton>
      </div>
    )
  }
}

// The brief, as the README of the one workspace (v253): what the round is, each part, and a link to the board tab.
const BRIEF = `# Whiteboard round\n\nSketch a small bookshelf app in ${PARTS.length} parts on the [whiteboard](tab:whiteboard), and talk Ivy through it as you go. Boxes, arrows and short labels are enough.\n\n${PARTS.map((p, i) => `## Part ${i + 1}: ${p.name}\n\n${p.ask}`).join('\n\n')}\n`

export function WhiteboardSession() {
  // Which tab of the workspace is open: the board, or the brief (v253).
  const [tab, setTab] = useState('board')
  const [at, setAt] = useState(-1)
  const [doneParts, setDoneParts] = useState(0)
  const [over, setOver] = useState(false)
  const [drawing, setDrawing] = useState(false)
  const api = useRef<BoardApi | null>(null)
  const current = useRef('')
  const finished = useRef<(() => void) | null>(null)
  const done = () => finished.current?.()
  const waitDone = () =>
    new Promise<void>((resolve) => {
      setDrawing(true)
      finished.current = () => ((finished.current = null), setDrawing(false), resolve())
    })
  const answer = answerFrom(
    [
      { match: /how (do|can) i (draw|add|make|write)|which tool|arrow|text|box|shape|undo|erase|delete/, say: 'Pick a tool from the bar at the top of the board: a box, an arrow, text, or the pen. Double-click a box to write in it. Command Z undoes.' },
      { match: /how many parts|parts (left|are there)|which part/, say: () => `There are three parts. We are on part ${Math.max(1, at + 1)}, ${PARTS[Math.max(0, at)].name.toLowerCase()}.` },
      { match: /neat|pretty|how good|does it matter how/, say: 'It does not need to be neat. Boxes, arrows and a few words are enough; what matters is what you show and how you explain it.' },
    ],
    () => current.current,
  )
  // Thinking aloud while drawing is kept in the chat, with no reply; "done" ends the part, and so does a yes once
  // she has asked whether they are done.
  const askedDone = useRef(false)
  const remark = (t: string) => {
    if (!finished.current) return false
    if (/\b(i('| a)?m done|i am done|done|finished|that'?s it|ready|next part|move on)\b/i.test(t) || (askedDone.current && /^(yes|yeah|yep|sure|ok(ay)?)\b/i.test(t.trim()))) {
      track('Board Part Marked Done', { part: at + 1, by: 'voice' })
      done()
    }
    return true
  }
  // While the candidate draws: once there is something on the board for the part and it has not changed for 30
  // seconds, Ivy asks, once a part, whether they are done (in place of the Done button, v231).
  const ivyRef = useRef<Ctl['ivy'] | null>(null)
  useEffect(() => {
    if (!drawing) return
    askedDone.current = false
    let sum = -1
    let since = Date.now()
    const start = new Set((api.current?.getSceneElements() ?? []).filter((e) => !e.isDeleted).map((e) => e.id))
    const id = window.setInterval(() => {
      const els = (api.current?.getSceneElements() ?? []).filter((e) => !e.isDeleted)
      const now = els.reduce((n, e) => n + e.version, 0)
      if (now !== sum) return void ((sum = now), (since = Date.now()))
      const added = els.filter((e) => !start.has(e.id)).length
      if (!askedDone.current && added >= 1 && Date.now() - since >= STILL_MS && ivyRef.current && !ivyRef.current.saying) {
        askedDone.current = true
        track('Board Still Asked', { part: at + 1 })
        void ivyRef.current.say(STILL)
      }
    }, 1000)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawing])
  // The presenter's Next while the candidate draws: a drawing for the part, then Done.
  const onNext = () => {
    if (!finished.current || !api.current || at < 0) return false
    const els = api.current.getSceneElements().filter((e) => !e.isDeleted)
    const below = els.length ? Math.max(...els.map((e) => e.y + e.height)) + 80 : 80
    import('./Board').then((m) => {
      if (!api.current) return
      m.drawFor(api.current, PARTS[at].demo, below)
      window.setTimeout(done, 700)
    })
    return true
  }

  const run = async (ctl: Ctl) => {
    const { ivy } = ctl
    await ivy.say(`[warmly] Hello ${CANDIDATE.first}. This is your whiteboard round with ${COMPANY}, for the front-end developer role. You will sketch a small app in three parts, and talk me through it as you go.`)
    await ctl.walk([
      { sel: '[data-wb-task]', say: 'The task is here, in three parts. The part we are on is open, and each one ticks off when it is done.' },
      { sel: '[data-wb-board]', say: 'This is your whiteboard. Draw anywhere on it; you can move around and zoom.' },
      { sel: '[data-wb-board] .App-toolbar', say: 'The tools are at the top: boxes, arrows, text and a pen. Double-click a box to write in it.' },
      { sel: '[data-wb-task]', say: 'When a part is finished, just tell me you are done, and I will take a look.' },
      { sel: '[data-thread]', say: 'Everything we say is in the chat. Your microphone stays on, so talk me through your thinking as you draw.' },
    ])
    await ctl.begin('The round begins now. The timer and the recording have started. Take your time, and talk me through your thinking.')
    for (let i = 0; i < PARTS.length && ivy.alive.current; i++) {
      const part = PARTS[i]
      setAt(i)
      track('Board Part Started', { part: i + 1 })
      const before = new Set((api.current?.getSceneElements() ?? []).filter((e) => !e.isDeleted).map((e) => e.id))
      current.current = part.ask
      await ivy.say(part.ask)
      let seen = read(api.current, before)
      for (let n = 0; ; n++) {
        await waitDone()
        seen = read(api.current, before)
        if (seen.shapes + seen.words.length >= 2 || n >= 1) break
        await ivy.say(NUDGE)
      }
      track('Board Part Done', { part: i + 1, shapes: seen.shapes, arrows: seen.arrows, words: seen.words.length })
      const q = seen.arrows === 0 ? part.noArrows : part.question
      current.current = q
      await ivy.say(`${said(seen)} ${q}`)
      await ivy.listen(seen.arrows === 0 ? 'The arrows go from the list to a book’s page, and from any page to favourites.' : part.demoAnswer)
      await ivy.say(i < PARTS.length - 1 ? 'Thank you. On to the next part.' : 'Thank you.')
      setDoneParts(i + 1)
    }
    current.current = ''
    setAt(PARTS.length)
    await ivy.say(`[cheerfully] That was the last part, ${CANDIDATE.first}! Your board is saved for the ${COMPANY} team. Press Finish when you are ready.`)
    setOver(true)
  }

  const [boardKey, setBoardKey] = useState(0)
  return (
    <AltShell
      answer={answer}
      remark={remark}
      onNext={onNext}
      run={run}
      step={at < 0 ? 'Opening' : at >= PARTS.length ? 'Closing' : `Part ${at + 1} of ${PARTS.length}`}
      side={(ctl) => {
        // Ivy as she is now, for the still-board check (the `ivy` the script holds is from when it started).
        ivyRef.current = ctl.ivy
        return (
        <div data-wb-task className="flex min-h-0 flex-1 flex-col overflow-auto">
          <div className="flex h-[53px] shrink-0 items-center border-b border-[var(--tsr-border-subtle)] px-4">
            <h2 className="t-h5 text-[var(--tsr-text-primary)]">Task</h2>
            <span className="t-p3 tabular ml-auto text-[var(--tsr-text-subtle)]">
              {doneParts} of {PARTS.length} done
            </span>
          </div>
          <ol className="flex flex-col p-2">
            {PARTS.map((p, i) => {
              const state = i < doneParts ? 'done' : i === at ? 'now' : 'next'
              return (
                <li key={p.name} data-part={state} className={`flex gap-3 rounded-lg p-3 ${state === 'now' ? 'bg-[var(--tsr-bg-muted)]' : ''}`}>
                  <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${state === 'done' ? 'border-[var(--tsr-success-strong)] bg-[var(--tsr-success-strong)] text-[var(--tsr-text-on-primary)]' : state === 'now' ? 'border-[var(--tsr-interactive-primary)] text-[var(--tsr-interactive-primary)]' : 'border-[var(--tsr-border-primary)] text-[var(--tsr-text-subtle)]'}`}>
                    {state === 'done' ? <Fa name="o-check" size={12} /> : <span className="t-l3">{i + 1}</span>}
                  </span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className={`${state === 'now' ? 't-l1' : 't-p2'} ${state === 'next' ? 'text-[var(--tsr-text-body)]' : 'text-[var(--tsr-text-primary)]'}`}>{p.name}</span>
                    {state === 'now' && <p className="t-p3 text-[var(--tsr-text-body)]">{p.ask}</p>}
                  </div>
                </li>
              )
            })}
          </ol>
          {over && (
            <div className="mt-auto border-t border-[var(--tsr-border-subtle)] p-4">
              <TsrButton type="primary" data-act="finish" onClick={ctl.finish}>
                Finish
              </TsrButton>
            </div>
          )}
        </div>
      )
      }}
      main={() => (
        <div className="absolute inset-0 flex flex-col">
          <WorkTabs tabs={[{ id: 'brief', label: 'README.md', tag: 'MD' }, { id: 'board', label: 'Whiteboard', icon: 'o-pencil-square' }]} active={tab} onPick={setTab} />
          <div className="relative min-h-0 flex-1">
          <BriefTab source={BRIEF} hidden={tab !== 'brief'} onLink={(to) => to === 'tab:whiteboard' && setTab('board')} />
          <KeptPane hidden={tab !== 'board'}>
        <div data-wb-board className="absolute inset-0">
          <BoardError key={boardKey} onRetry={() => setBoardKey((k) => k + 1)}>
            <Suspense
              fallback={
                <div data-wb-loading className="flex h-full flex-col items-center justify-center gap-3">
                  <TsrSpinner size={24} />
                  <p className="t-p2 text-[var(--tsr-text-body)]">Loading the whiteboard</p>
                </div>
              }
            >
              <Board onApi={(a) => (api.current = a)} locked={over} />
            </Suspense>
          </BoardError>
        </div>
          </KeptPane>
          </div>
        </div>
      )}
    />
  )
}
