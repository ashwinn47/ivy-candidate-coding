import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Fa } from './tessera'
import { Body, Heading, sections } from './Markdown'
import { CANDIDATE, COMPANY, ROLE, STARTER } from './task'

// The brief is the project's README, and nothing else: objective, tasks, checklist, how to start, guidelines,
// test data and files all live in that one file. Ivy walks through it in the middle of the screen. What shows,
// in what order and how is decided by the cue she sets as she speaks: a section appears when she reaches it, the
// one in focus is lit, zoomed and scrolled to, the line she is on gets a band,
// and at the end the view zooms out to the whole file. Then the same README moves into the editor's place and
// the workspace comes up around it.
export type Cue = {
  section: 'intro' | 'readme' | 'workspace'
  // The README section in focus (its id, see SECTIONS), or 'all' for the zoom out.
  readme?: string
  // A line in that section to band; a plain substring of the markdown source.
  line?: string
}
type IvyState = 'speaking' | 'listening' | 'quiet'
// The candidate's turn on the stage: the question Ivy asked, and the box the answer goes in. Spoken words land
// in the box (where the browser can do speech to text); the candidate can also type, and sends when done.
// The box takes the keyboard focus unless the presenter's bar is open, whose n and p keys must keep working.
export type Answer = { question: string; value: string; onChange: (v: string) => void; onSend: () => void; hearing: boolean; micOn: boolean; onMic: () => void; played: boolean; focus: boolean }

const README = STARTER.find((f) => f.name === 'README.md')!.value
// README split into its sections, by its headings. The title block is 'top'; the rest take their heading as an id.
const SECTIONS = sections(README)
const ORDER = SECTIONS.map((s) => s.id)

type Box = { left: number; top: number; width: number; height: number; go: boolean }

export function Stage({ cue, ivy, caption, stream, handoff, answer, heard }: { cue: Cue | null; ivy: IvyState; caption: string; stream: MediaStream | null; handoff?: boolean; answer?: Answer | null; heard?: string }) {
  // What is on screen lags the cue by one fade when the title gives way to the README: the title fades out,
  // then the file fades in. Changes inside the README apply at once. The move into the workspace keeps the
  // README as it is and only changes where it sits.
  const [view, setView] = useState<Cue | null>(cue)
  const [leaving, setLeaving] = useState(false)
  const latest = useRef(cue)
  latest.current = cue
  const key = JSON.stringify(cue)
  const moving = cue?.section === 'workspace'
  useEffect(() => {
    if (cue?.section === 'workspace') return
    if ((cue?.section ?? 'intro') === (view?.section ?? 'intro')) {
      setView(cue)
      return
    }
    setLeaving(true)
    const t = window.setTimeout(() => {
      if (latest.current?.section !== 'workspace') setView(latest.current)
      setLeaving(false)
    }, 200)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const cur = view?.section ?? 'intro'
  const lineRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const [cardH, setCardH] = useState<number | null>(null)
  const viewKey = JSON.stringify(view)
  const zoomOut = view?.readme === 'all'
  // Scroll to what Ivy is on; on the zoom out, back up to the top of the file.
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (zoomOut) cardRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
      else lineRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      setCardH(zoomOut && innerRef.current ? innerRef.current.offsetHeight * 0.74 : null)
    }, 90)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey])

  // The move into the workspace: the README card is lifted out of the page where it stands and travels to the
  // place the editor pane takes (right of the files, under the tab strip, left of the chat, above the status
  // row and the dock). The workspace then comes up underneath and the card fades away over the editor.
  const [box, setBox] = useState<Box | null>(null)
  useLayoutEffect(() => {
    if (!moving || !cardRef.current || !rootRef.current) return
    const r = cardRef.current.getBoundingClientRect()
    const R = rootRef.current.getBoundingClientRect()
    setBox({ left: r.left, top: r.top, width: r.width, height: r.height, go: false })
    const chat = window.innerWidth <= 1000 ? 300 : 328
    const filesW = window.innerWidth < 1100 ? 0 : 264
    let b = 0
    const a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => setBox({ left: R.left + filesW, top: R.top + 40, width: R.width - chat - filesW, height: R.height - 40 - 32 - 52, go: true }))
    })
    return () => (cancelAnimationFrame(a), cancelAnimationFrame(b))
  }, [moving])

  const rAt = zoomOut ? ORDER.length : Math.max(0, ORDER.indexOf(view?.readme ?? 'top'))
  const away = `transition-opacity duration-200 ${moving ? 'opacity-0' : 'opacity-100'}`
  const cardStyle: CSSProperties = box
    ? { position: 'fixed', zIndex: 30, left: box.left, top: box.top, width: box.width, height: box.height, borderRadius: box.go ? 0 : 8, transition: box.go ? 'left 300ms ease-out, top 300ms ease-out, width 300ms ease-out, height 300ms ease-out, border-radius 300ms ease-out' : 'none' }
    : { height: cardH ?? undefined }

  return (
    <div ref={rootRef} className={`relative flex min-h-0 flex-1 flex-col transition-colors duration-300 ${moving ? 'bg-transparent' : 'bg-[var(--tsr-bg-muted)]'}`}>
      {/* One column, centred: the title, then the README. No contents list and no side panel. */}
      <div className="min-h-0 flex-1 overflow-auto px-10 pb-[45vh] pt-10">
        <div className="mx-auto max-w-[780px]">
          {cur === 'intro' ? (
            <div className={`py-24 text-center ${leaving ? 'fade-out' : 'slide-in'}`}>
              <div className="mb-3 t-p2 font-medium text-[var(--tsr-interactive-link)]">{COMPANY}</div>
              <h1 className="t-h1">{ROLE} project task</h1>
              <p className="mt-4 t-h4 text-[var(--tsr-text-body)]">with Ivy, for {CANDIDATE.name}</p>
            </div>
          ) : (
            <>
              <div className={`fold-in mb-4 flex items-baseline gap-3 ${away}`}>
                <h1 className="t-h2">{ROLE} project task</h1>
                <span className="t-p2 text-[var(--tsr-text-body)]">{COMPANY} · {CANDIDATE.name}</span>
              </div>
              <div
                ref={cardRef}
                className={`scroll-mt-4 overflow-hidden rounded-lg border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] shadow-md ${box ? '' : 'slide-in transition-[height] duration-300 ease-out'} ${handoff ? 'card-out' : ''}`}
                style={cardStyle}
              >
                <div ref={innerRef} className="origin-top transition-transform duration-300 ease-out" style={{ transform: zoomOut && !moving ? 'scale(0.74)' : 'scale(1)' }}>
                  <div className="flex h-9 items-center gap-2 border-b border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-muted)] px-4 t-p3 text-[var(--tsr-text-body)]">
                    <span className="mono rounded bg-[var(--tsr-bg-elevated)] px-1 t-p4 font-medium text-[var(--tsr-blue-text)]">MD</span> README.md
                    <span className={`ml-auto text-[var(--tsr-text-subtle)] ${away}`}>{zoomOut ? 'the whole file' : `section ${Math.min(rAt + 1, ORDER.length)} of ${ORDER.length}`}</span>
                  </div>
                  <div className="px-8 py-4">
                    {SECTIONS.map((s) => {
                      const idx = ORDER.indexOf(s.id)
                      if (idx > rAt) return null
                      const on = idx === rAt
                      return (
                        <div key={s.id} ref={on ? lineRef : undefined} className={`slide-in origin-left rounded-lg px-3 py-1 transition-all duration-300 ease-out ${zoomOut ? 'opacity-100' : on ? 'scale-[1.03] bg-[var(--tsr-bg-muted)]/60 opacity-100' : 'opacity-25'}`}>
                          <Heading s={s} />
                          <Body lines={s.body} hl={on ? view?.line : undefined} />
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Ivy and her words, together, under the document. */}
      {/* The candidate's turn: Ivy's question stays above the box the answer goes in. */}
      {!handoff && answer && (
        <div className="slide-in absolute bottom-8 left-1/2 z-40 w-[min(720px,70%)] -translate-x-1/2 rounded-lg border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] shadow-md focus-within:border-[var(--tsr-interactive-primary)]">
          <div className="flex items-center gap-3 border-b border-[var(--tsr-border-subtle)] px-4 py-3 t-p1">
            <span className="ivy-orb flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--tsr-text-on-primary)]">
              <Fa name="o-sparkles" size={14} />
            </span>
            <span className="min-w-0 flex-1">{answer.question}</span>
          </div>
          <textarea
            autoFocus={answer.focus}
            value={answer.value}
            onChange={(e) => answer.onChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), answer.onSend())}
            placeholder={answer.played ? 'Listening' : answer.hearing ? 'Listening. Your words appear here as you speak.' : 'Type your answer'}
            aria-label="Your answer"
            rows={3}
            className="block w-full resize-none bg-transparent px-4 pt-3 t-p2 outline-none placeholder:text-[var(--tsr-text-subtle)]"
          />
          <div className="flex h-11 items-center gap-2 px-2">
            <button type="button" onClick={answer.onMic} title={!answer.micOn ? 'Muted. Click to unmute' : answer.hearing ? 'Listening. Click to mute' : 'Mic on. Click to mute'} aria-label={answer.micOn ? 'Mute the mic' : 'Unmute the mic'} className={`relative flex h-9 w-9 items-center justify-center rounded-lg ${answer.hearing || !answer.micOn ? 'bg-[var(--tsr-error-surface)] text-[var(--tsr-error-strong)]' : 'border border-[var(--tsr-border-subtle)] text-[var(--tsr-text-body)] hover:bg-[var(--tsr-bg-muted)]'}`}>
              <Fa name={answer.micOn ? 'o-microphone' : 'o-microphone-slash'} size={14} />
              {answer.hearing && <span className="pulse-dot absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[var(--tsr-destructive-primary)]" />}
            </button>
            <span className="t-p3 text-[var(--tsr-text-subtle)]">Send when you are done</span>
            <button type="button" onClick={answer.onSend} aria-label="Send" disabled={!answer.value.trim()} className="t-focus ml-auto flex h-9 w-9 items-center justify-center rounded-lg text-[var(--tsr-interactive-link)] transition-colors duration-150 hover:bg-[var(--tsr-bg-accent)] active:bg-[var(--tsr-bg-accent-elevated)] disabled:opacity-50 disabled:hover:bg-transparent">
              <Fa name="o-paper-airplane" size={16} />
            </button>
          </div>
        </div>
      )}
      {/* What the candidate said, for a moment, before Ivy goes on. */}
      {!handoff && !answer && heard && ivy !== 'speaking' && (
        <div className="slide-in pointer-events-none absolute bottom-8 left-1/2 z-40 flex w-[min(720px,70%)] -translate-x-1/2 items-start gap-3 rounded-lg bg-[var(--tsr-bg-surface)]/90 px-4 py-3 t-p1 shadow-md backdrop-blur">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--tsr-bg-elevated)] t-p3 font-medium text-[var(--tsr-text-body)]">{CANDIDATE.initials}</span>
          <span className="min-w-0 flex-1 pt-1">{heard}</span>
        </div>
      )}
      {!handoff && !answer && !(heard && ivy !== 'speaking') && (ivy === 'speaking' || caption) && (
        <div className="pointer-events-none absolute bottom-8 left-1/2 z-40 flex w-[min(720px,70%)] -translate-x-1/2 items-center gap-3 rounded-lg bg-[var(--tsr-bg-surface)]/90 px-4 py-3 t-p1 shadow-md backdrop-blur">
          <span className={`ivy-orb flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--tsr-text-on-primary)] ${ivy === 'speaking' ? 'is-speaking' : ''}`}>
            <Fa name="o-sparkles" size={14} />
          </span>
          <span className="caret min-w-0 flex-1">{caption || ' '}</span>
        </div>
      )}
      {/* The candidate's video tile, small: the Tessera 284:172 shape and radius 8, with a name tag. */}
      <div className={`absolute bottom-6 right-6 aspect-[284/172] w-[176px] overflow-hidden rounded-lg bg-[var(--tsr-bg-elevated)] shadow-md ${away}`}>
        <SelfVideo stream={stream} />
        <span className="absolute bottom-1 left-1 flex h-5 items-center rounded bg-[var(--tsr-bg-overlay-primary)] px-1 t-p4 text-[var(--tsr-text-on-primary)]">{CANDIDATE.name}</span>
      </div>
    </div>
  )
}

export function SelfVideo({ stream }: { stream: MediaStream | null }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (ref.current && stream) ref.current.srcObject = stream
  }, [stream])
  if (!stream) return <div className="flex h-full w-full items-center justify-center t-p1 font-medium text-[var(--tsr-text-body)]">{CANDIDATE.initials}</div>
  return <video ref={ref} autoPlay muted playsInline className="h-full w-full object-cover [transform:scaleX(-1)]" />
}
