import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { IvyLive, IvyVideo } from './IvyVideo'
import { LiveTimer, PAGE_HEADER, PageHeader, VideoTile, avatarSize } from './RealTime'
import { Body, Heading, sections } from './Markdown'
import { CANDIDATE, COMPANY, ROLE, STARTER } from './task'

// The session opens as a call. Ivy is on video in the middle of the screen, the candidate's own camera sits in
// the corner, and they talk: Ivy's words run in the chat beside her, and the candidate answers there. When the
// conversation turns to the code, Ivy's tile moves up to the corner and the brief takes the middle; when the
// workspace comes up, her tile shrinks into her place in the channel on the right, so she is on screen the whole
// way from the first hello to the first line of code.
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

// Where the two tiles of the call sit. Neither floats over anything: each has a place of its own in the layout.
// On the call: Ivy fills the stage, and the candidate's own picture sits over the bottom right corner of her
// tile; her words run in the chat beside the stage. From the workspace on: both small, side by side at the foot of the
// channel, under Progress and over the controls, exactly where the call sits once the workspace is up (the channel is 328 wide, 300 on a
// narrow window; its header is as high as the workspace's top strip, 45; the tiles share its width with 12 around and 8 between), so nothing moves
// when the workspace comes up.
type IvyMode = 'call' | 'dock'
const HEADER = PAGE_HEADER
// The controls row at the foot of the channel.
const CONTROLS = 52
type Rect = { left: number; top: number; right: number; width: number; height: number }
type TileBox = { left: number; top: number; width: number; height: number; radius: number }
const TILE = 172 / 284
// The channel's width follows the same rule as its CSS (`max-[1000px]:w-[300px]`, that is, under 1000 wide).
export const chatWidth = () => (window.innerWidth < 1000 ? 300 : 328)
function callBoxes(mode: IvyMode, R: Rect, cam: number, waiting = false): { ivy: TileBox; self: TileBox } {
  if (mode === 'dock') {
    const chat = chatWidth()
    const w = (chat - 1 - 24 - 8) / 2
    const left = R.right - chat + 1 + 12
    // The tiles sit at the foot of the channel, 12 over its controls row (52 high).
    const h = w * TILE
    const top = R.top + R.height - CONTROLS - 12 - h
    // Ivy is voice only in the workspace: her video closes in on her face and lands as the round avatar in the
    // middle of her Video Tile there (camera off; the avatar is 40 on a tile this small).
    const d = avatarSize(h)
    return { ivy: { left: left + (w - d) / 2, top: top + (h - d) / 2, width: d, height: d, radius: d / 2 }, self: { left: left + w + 8, top, width: w, height: h, radius: 8 } }
  }
  // The call fills the stage: the Tessera Page Header across the top (60), and under it Ivy's tile across the
  // whole width, 8 from every edge. Her words and the candidate's answer are in the chat beside the stage, so
  // nothing sits under her. The candidate's own picture sits over the bottom right corner of Ivy's tile, in the
  // shape of their camera's picture (`cam`, height over width), as in any one-to-one call. Ivy's picture is never
  // stretched past about 2.4 to 1 or squeezed under 1.45 to 1; past those her tile is centred instead.
  const pad = 8
  const inset = 16
  const availH = Math.max(200, R.height - HEADER - pad * 2)
  let w = R.width - pad * 2
  const h = Math.min(availH, w / 1.45)
  w = Math.min(w, h * 2.4)
  const left = R.left + (R.width - w) / 2
  const top = R.top + HEADER + pad + (availH - h) / 2
  const sw = Math.max(160, Math.min(240, R.width * 0.16))
  const sh = Math.min(h - inset * 2, sw * cam)
  // While Ivy is still joining (the Tavus call takes a moment to connect) the candidate is alone on the stage: their
  // own picture in the middle, which then moves to the corner as she appears.
  if (waiting) {
    const cw = Math.min(w * 0.55, (availH * 0.8) / cam, 720)
    const ch = cw * cam
    return { ivy: { left, top, width: w, height: h, radius: 8 }, self: { left: left + (w - cw) / 2, top: top + (availH - ch) / 2, width: cw, height: ch, radius: 8 } }
  }
  return { ivy: { left, top, width: w, height: h, radius: 8 }, self: { left: left + w - inset - sw, top: top + h - inset - sh, width: sw, height: sh, radius: 8 } }
}

export function Stage({ cue, ivy, stream, handoff, clock, micOn = true, hand, live, waiting = false, youSpeaking = false }: { cue: Cue | null; ivy: IvyState; stream: MediaStream | null; handoff?: boolean; clock?: string; micOn?: boolean; hand?: boolean; live?: MediaStream | null; waiting?: boolean; youSpeaking?: boolean }) {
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
  // Ivy's tile follows the cue at once (it starts to move as the brief fades in), and the size of the stage.
  // Once the conversation turns to the brief the call takes its place for the rest of the session.
  const mode: IvyMode = handoff || cue?.section === 'workspace' || cue?.section === 'readme' ? 'dock' : 'call'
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
  // The shape of the candidate's camera picture, height over width: from the stream once it is there, else the
  // Tessera tile's 284 by 172.
  const [cam, setCam] = useState(TILE)
  useEffect(() => {
    const st = stream?.getVideoTracks()[0]?.getSettings()
    if (st?.width && st?.height) setCam(st.height / st.width)
    else if (st?.aspectRatio) setCam(1 / st.aspectRatio)
  }, [stream])
  const boxes = R ? callBoxes(mode, R, cam, waiting && mode === 'call') : null
  // Ivy's tile is not there until she has joined; the picture of her that stood in for her is gone.
  const tile = waiting ? null : (boxes?.ivy ?? null)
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
        title={`${ROLE} interview · ${COMPANY}`}
      />
      {/* Ivy, on video, for the call: a Tessera Video Tile, camera on, with the blue speech border while she speaks.
          Into the workspace she is voice only: the tile closes in on her face and shrinks to the round avatar on
          her tile at the foot of the channel, where it gives way to the real one. */}
      {tile && (
        <VideoTile
          on
          data-ivy-tile={mode}
          speaking={ivy === 'speaking'}
          name="Ivy · AI interviewer"
          bare={mode === 'dock'}
          className={`ivy-tile fixed z-30 bg-[var(--tsr-bg-elevated)]! ${handoff ? 'card-out' : ''}`}
          style={{ left: tile.left, top: tile.top, width: tile.width, height: tile.height, borderRadius: tile.radius }}
        >
          {live && mode !== 'dock' ? <IvyLive stream={live} className="absolute inset-0" /> : <IvyVideo speaking={ivy === 'speaking'} face={mode === 'dock'} className="absolute inset-0" />}
        </VideoTile>
      )}
      {/* The candidate's own Video Tile: over the corner of Ivy's tile on the call, then in its own place beside her
          at the foot of the channel. Camera off shows the avatar with their initials. */}
      {boxes && (
        <VideoTile
          on={!!stream}
          data-self-tile={mode}
          speaking={youSpeaking}
          name={CANDIDATE.name}
          mic={micOn ? 'on' : 'off'}
          hand={hand}
          initials={CANDIDATE.initials}
          avatarPx={avatarSize(boxes.self.height)}
          className={`ivy-tile fixed z-30 ${handoff ? 'card-out' : ''}`}
          style={{ left: boxes.self.left, top: boxes.self.top, width: boxes.self.width, height: boxes.self.height, borderRadius: boxes.self.radius }}
        >
          <SelfVideo stream={stream} />
        </VideoTile>
      )}
      {waiting && boxes && (
        <div className="fixed z-30 flex justify-center t-p2 text-[var(--tsr-text-body)]" style={{ left: boxes.self.left, width: boxes.self.width, top: boxes.self.top + boxes.self.height + 12 }}>
          Ivy is joining…
        </div>
      )}
      {/* One column, centred: the README. No contents list and no side panel. */}
      {/* The brief keeps clear of the call at the top right: it takes the width the files and the editor will have. */}
      <div className="min-h-0 flex-1 overflow-auto pb-[45vh] pl-10 pt-10 transition-[padding] duration-300" style={{ paddingRight: mode === 'dock' ? chatWidth() + 24 : 40 }}>
        <div className="mx-auto max-w-[780px]">
          {cur === 'intro' ? null : (
            <>
              <div className={`fold-in mb-4 flex items-baseline gap-3 ${away}`}>
                <h1 className="t-h2">{ROLE} project task</h1>
                <span className="t-p2 text-[var(--tsr-text-body)]">{COMPANY}</span>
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
