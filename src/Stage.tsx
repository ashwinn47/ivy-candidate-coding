import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { IvyMark, VoiceBars } from './Ivy'
import { LiveTimer, PAGE_HEADER, PageHeader } from './RealTime'
import { Body, Heading, sections } from './Markdown'
import { CANDIDATE, COMPANY, ROLE, STARTER } from './task'

// The session opens as a call. Ivy's words stand in large type on the stage, with her mark over them; the
// candidate's own picture is not on the stage. It sits in the chat beside it, at the foot of the channel, in the
// same place and at the same size it has beside the workspace, so it never moves from the first hello to the
// first line of code.
//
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
const README = STARTER.find((f) => f.name === 'README.md')!.value
// README split into its sections, by its headings. The title block is 'top'; the rest take their heading as an id.
const SECTIONS = sections(README)
const ORDER = SECTIONS.map((s) => s.id)

type Box = { left: number; top: number; width: number; height: number; go: boolean }

const HEADER = PAGE_HEADER
type Rect = { left: number; top: number; right: number; width: number; height: number }
// The channel's width follows the same rule as its CSS (`max-[1000px]:w-[300px]`, that is, under 1000 wide).
export const chatWidth = () => (window.innerWidth < 1000 ? 300 : 328)

// `line` is what Ivy is saying, as far as she has got, or the last thing she said.
export function Stage({ cue, ivy, handoff, clock, line = '' }: { cue: Cue | null; ivy: IvyState; handoff?: boolean; clock?: string; line?: string }) {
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
  // The call gives way at once when the conversation turns to the brief.
  const mode: 'call' | 'dock' = handoff || cue?.section === 'workspace' || cue?.section === 'readme' ? 'dock' : 'call'
  const [R, setR] = useState<Rect | null>(null)
  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    const read = () => {
      const r = el.getBoundingClientRect()
      setR({ left: r.left, top: r.top, right: r.right, width: r.width, height: r.height })
    }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    window.addEventListener('resize', read)
    return () => (ro.disconnect(), window.removeEventListener('resize', read))
  }, [])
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
    const chat = chatWidth()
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
      {/* The Tessera Real-Time Page Header: the live timer (the session is recorded from Join) and the session title.
          It goes when the workspace comes. */}
      <PageHeader
        className={`absolute inset-x-0 top-0 z-10 transition-opacity duration-200 ${mode === 'call' && !leaving ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        timer={clock ? <span data-recording className="flex"><LiveTimer time={clock} label="Recording" /></span> : undefined}
        title={`${ROLE} assessment · ${COMPANY}`}
      />
      {/* Ivy on the call. She is an agent, so there is no face and no video: a soft field in her colours that
          stirs while she speaks, her mark with the bars of her voice, and her words in large type, typed as she
          says them. It goes when the workspace comes; beside the workspace she has a box of her own. */}
      <div data-ivy-call={ivy} className={`absolute inset-0 overflow-hidden transition-opacity duration-300 ${mode === 'call' && !leaving ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
        <span className={`ivy-ambient left-[4%] top-[18%] h-[46%] w-[38%] bg-[var(--tsr-bg-accent-elevated)] ${ivy === 'speaking' ? 'is-speaking' : ''}`} />
        <span className={`ivy-ambient bottom-[6%] left-[30%] h-[40%] w-[34%] bg-[var(--tsr-purple-surface)] [animation-delay:-6s] ${ivy === 'speaking' ? 'is-speaking' : ''}`} />
        {/* Ivy stays where she is: her mark hangs at a fixed height, a third of the way down the stage, and her
            line grows down from there, so nothing moves as the words are typed or when a line is longer than
            the last. */}
        <div className="relative flex h-full flex-col justify-start px-12" style={{ paddingTop: R ? Math.round(HEADER + (R.height - HEADER) * 0.34) : HEADER + 280 }}>
          <div className="mb-5 flex items-center gap-3">
            <IvyMark size={44} state={ivy} />
            <span className="flex flex-col">
              <span className="t-l1 text-[var(--tsr-text-primary)]">Ivy</span>
              <span className="t-p3 text-[var(--tsr-text-body)]">AI agent</span>
            </span>
            <VoiceBars on={ivy === 'speaking'} className="ml-2" />
          </div>
          <p data-ivy-line className={`t-h1 max-w-[720px] text-[var(--tsr-text-primary)] ${ivy === 'speaking' ? 'caret' : ''}`}>{line}</p>
        </div>
      </div>
      {/* One column, centred: the README. No contents list and no side panel. */}
      {/* The brief keeps clear of the call at the top right: it takes the width the files and the editor will have. */}
      <div className="min-h-0 flex-1 overflow-auto pb-[45vh] pl-10 pt-10 transition-[padding] duration-300" style={{ paddingRight: mode === 'dock' ? chatWidth() + 24 : 40 }}>
        <div className="mx-auto max-w-[780px]">
          {cur === 'intro' ? null : (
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

    </div>
  )
}

export function SelfVideo({ stream }: { stream: MediaStream | null }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (ref.current && stream) ref.current.srcObject = stream
  }, [stream])
  if (!stream) return <div className="flex h-full w-full items-center justify-center t-p1 font-medium text-[var(--tsr-text-body)]">{CANDIDATE.initials}</div>
  return <video ref={ref} autoPlay muted playsInline disablePictureInPicture disableRemotePlayback className="h-full w-full object-cover [transform:scaleX(-1)]" />
}
