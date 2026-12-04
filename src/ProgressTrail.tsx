import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { MapGroup } from './task'
import type { MapMark } from './ProjectMap'
import { TsrAvatar, TsrChip, TsrIconTabs, type ChipColor } from './tessera'

// Coding 4's progress (v304, Aswin: a zigzag path "the big one will be the candidate avatar, the small ones will be
// each subtasks, the current task will be shown above the flow by default, and the current task will change to
// tasks of respective small circles when hovered on them, as the avatar moves the flow and circles become green").
// A trail that snakes down the card: a row per group, a circle per subtask, rounded turns between rows. The
// candidate's avatar starts above the trail and stands on the subtask in hand; behind it the trail and the circles
// are green. Above the trail, the subtask in hand (its group, its words, its state); a circle pointed at shows its
// own instead, and leaving it brings the one in hand back. Nothing happens on a click.
type Spot = { id: string; title: string; group: string; row: number; x: number; y: number; at: number }
type State = 'done' | 'now' | 'todo' | MapMark
// v306 (Aswin: "status should be only to-do, in-progress and done"): three words only. A subtask passed by or no
// longer needed is not done, so it says To do (its circle still shows the dash); an off-path notice rings its circle
// but does not change the word.
const SAYS: Record<State, string> = { done: 'Done', now: 'In progress', todo: 'To do', skipped: 'To do', na: 'To do' }
// v306 (Aswin: "use tessera colors for status chips"): Tessera's Chip (Small, Primary, Rounded), as the app's other
// status chips: Done green, In progress blue, To do gray.
const CHIP: Record<State, ChipColor> = { done: 'green', now: 'blue', todo: 'gray', skipped: 'gray', na: 'gray' }

// The trail's drawing, in its own units (it scales to the card's width): the left and right edges, the radius of a
// turn, where the avatar waits, the first row and the gap between rows. v305 (Aswin: "no need to show the whole path.
// can show current and the next task zoomed in. which can be scrolled to view the remaining. add shadow to show
// there's a scroll"): drawn larger, and the card shows two rows at a time (VIEW high), the one in hand at the top;
// the rest is a scroll away, with a shade at the edge that has more.
const W = 300, L = 28, R = 272, TURN = 22, START = 26, TOP = 80, GAP = 76, SLOTS = 5
const VIEW = 2 * GAP + 24
const slotX = (k: number) => L + 36 + (k * (R - L - 72)) / (SLOTS - 1)
const QUARTER = (Math.PI * TURN) / 2

function layout(map: MapGroup[]) {
  const spots: Spot[] = []
  let d = `M ${L} ${START} V ${TOP - TURN} A ${TURN} ${TURN} 0 0 0 ${L + TURN} ${TOP}`
  let run = TOP - TURN - START + QUARTER
  map.forEach((g, row) => {
    const ltr = row % 2 === 0
    const y = TOP + row * GAP
    const from = ltr ? L + TURN : R - TURN
    g.items.forEach((it, k) => {
      const x = slotX(ltr ? k : SLOTS - 1 - k)
      // v306 (Aswin: "replace get set up with Task"): the first group is called Task here.
      spots.push({ id: it.id, title: it.title, group: g.id === 'setup' ? 'Task' : g.title, row, x, y, at: run + Math.abs(x - from) })
    })
    if (row === map.length - 1) {
      const last = spots[spots.length - 1]
      d += ` H ${last?.x ?? from}`
      return
    }
    const ny = y + GAP
    const to = ltr ? R - TURN : L + TURN
    const edge = ltr ? R : L
    const sweep = ltr ? 1 : 0
    d += ` H ${to} A ${TURN} ${TURN} 0 0 ${sweep} ${edge} ${y + TURN} V ${ny - TURN} A ${TURN} ${TURN} 0 0 ${sweep} ${ltr ? R - TURN : L + TURN} ${ny}`
    run += Math.abs(to - from) + QUARTER + (GAP - 2 * TURN) + QUARTER
  })
  const height = TOP + (map.length - 1) * GAP + 40
  return { spots, d, height }
}

// v312 (Aswin: "add a switch in progress to switch between trail view and list view, in list view move the avatar the
// same way"): the card's header has a switch, the trail or a list. The list is a line down the left with a circle per
// subtask and its words beside it, under its group; the avatar walks down the line the way it walks the trail, and
// behind it the line and the circles are green. The choice is kept for the next visit.
type View = 'trail' | 'list'
const VIEW_KEY = 'ivy-progress-view'
const VIEWS = [
  { key: 'trail', label: 'Trail view', icon: 'o-trail' },
  { key: 'list', label: 'List view', icon: 'o-list-bullet' },
] as const
function readView(): View {
  try {
    return window.localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'trail'
  } catch {
    return 'trail'
  }
}

// A number that walks to its goal in 600 ms, eased: the distance along the trail, or the height down the list.
function useWalk(goal: number) {
  const [v, setV] = useState(goal)
  const from = useRef(goal)
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    const a = from.current
    let raf = 0
    const step = (t: number) => {
      const k = reduce ? 1 : Math.min(1, (t - start) / 600)
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
      const x = a + (goal - a) * e
      from.current = x
      setV(x)
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [goal])
  return v
}

// The window both views are seen through: two rows of the trail high, scrolled so the part in hand is at the top
// (`top` says where, in pixels, from the window's width), with a shade at the edge that has more.
function Window({ top, at, children }: { top: (width: number) => number; at: unknown; children: ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState({ up: false, down: false })
  const look = () => {
    const el = scroller.current
    if (el) setMore({ up: el.scrollTop > 2, down: el.scrollTop + el.clientHeight < el.scrollHeight - 2 })
  }
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    el.scrollTo({ top: Math.max(0, top(el.clientWidth)), behavior: el.dataset.placed ? 'smooth' : 'auto' })
    el.dataset.placed = '1'
    look()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at])
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const ro = new ResizeObserver(look)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div className="relative min-h-0">
      <div ref={scroller} data-trail-window onScroll={look} className="trail-window overflow-y-auto overflow-x-hidden" style={{ aspectRatio: `${W} / ${VIEW}` }}>
        <div className="relative">{children}</div>
      </div>
      {/* The shades: a soft shadow along the edge that has more of the trail behind it. */}
      <span data-trail-more-up={more.up ? '' : undefined} aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 h-4 bg-gradient-to-b from-black/10 to-transparent transition-opacity duration-150 ${more.up ? 'opacity-100' : 'opacity-0'}`} />
      <span data-trail-more-down={more.down ? '' : undefined} aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-black/10 to-transparent transition-opacity duration-150 ${more.down ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  )
}

// The avatar, where the walk has got to.
function Walker({ avatar, name, initials, size, left, top, at }: { avatar?: ReactNode; name: string; initials: string; size: number; left: string; top: string | number; at: number }) {
  return (
    <span data-trail-avatar data-at={Math.round(at)} aria-hidden className="pointer-events-none absolute z-10 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden rounded-full bg-[var(--tsr-bg-muted)] shadow-[0_0_0_3px_var(--tsr-bg-surface),0_1px_4px_rgba(0,0,0,0.25)]" style={{ left, top, width: size, height: size }}>
      {/* No avatar chosen (v306): Tessera's Avatar, the initials on blue. */}
      {avatar ?? <TsrAvatar name={name} initials={initials} />}
    </span>
  )
}

// The list's drawing, in pixels: the line's x, where the avatar waits, a group's heading, a subtask's row.
const LX = 22, LSTART = 18, LHEAD = 30, LROW = 36
function listLayout(spots: Spot[]) {
  const heads: { group: string; y: number }[] = []
  const ys: number[] = []
  let y = 36
  let group = ''
  spots.forEach((s) => {
    if (s.group !== group) {
      group = s.group
      heads.push({ group, y })
      y += LHEAD
    }
    ys.push(y + LROW / 2)
    y += LROW
  })
  return { heads, ys, height: y + 12 }
}

export function ProgressTrail({ map, done, marks = {}, wanted, avatar, initials, name, waiting = false }: { map: MapGroup[]; done: Record<string, boolean>; marks?: Record<string, MapMark>; wanted?: string | null; avatar?: ReactNode; initials: string; name: string; waiting?: boolean }) {
  const { spots, d, height } = layout(map)
  const settled = (id: string) => !!done[id] || !!marks[id]
  const inHand = spots.findIndex((s) => !settled(s.id))
  const allDone = spots.length > 0 && inHand < 0
  const before = waiting && inHand === 0
  // Where the avatar is going: above the trail before the work starts, on the subtask in hand, on the last circle
  // when everything is settled.
  const goal = allDone ? spots[spots.length - 1].at : before ? 0 : (spots[inHand]?.at ?? 0)
  // An off-path notice points at a step: that row's subtask in hand, or the item itself.
  const wantedId = wanted ? (map.find((g) => g.id === wanted)?.items.find((it) => !settled(it.id))?.id ?? wanted) : null
  const [view, setViewState] = useState<View>(readView)
  const setView = (v: View) => {
    setViewState(v)
    try {
      window.localStorage.setItem(VIEW_KEY, v)
    } catch {
      // A private window may refuse storage.
    }
  }

  const [hover, setHover] = useState<number | null>(null)
  const stateOf = (i: number): State => {
    const s = spots[i]
    if (done[s.id]) return 'done'
    if (marks[s.id]) return marks[s.id]
    return i === inHand && !waiting ? 'now' : 'todo'
  }
  const shown = hover ?? (allDone ? null : Math.max(0, inHand))
  const row = allDone ? map.length - 1 : before ? -1 : (spots[inHand]?.row ?? 0)

  return (
    <div data-trail data-progress-view={view} className="flex min-h-0 flex-col">
      {/* The card's name, and the switch between the trail and the list. */}
      <div data-progress-switch className="flex shrink-0 items-center justify-between gap-2 pl-4 pr-2 pt-2">
        <span className="t-l1 text-[var(--tsr-text-primary)]">Progress</span>
        <TsrIconTabs tabs={VIEWS} value={view} onChange={(k) => setView(k)} label="Progress view" />
      </div>
      {/* What the trail is on: the subtask in hand, or the one pointed at. */}
      <div data-trail-head={hover !== null ? 'hover' : 'current'} className="shrink-0 border-b border-[var(--tsr-border-subtle)] px-4 pb-3 pt-2" aria-live="polite">
        {shown === null ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="t-p3 truncate text-[var(--tsr-text-tertiary)]">All tasks</span>
              <span data-trail-state="done" className="shrink-0"><TsrChip color={CHIP.done}>Done</TsrChip></span>
            </div>
            <div className="t-l1 mt-0.5 text-[var(--tsr-text-primary)]">{done.submit ? 'Well done, your work is in' : 'Everything passes'}</div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="t-p3 truncate text-[var(--tsr-text-tertiary)]">{spots[shown].group}</span>
              <span data-trail-state={stateOf(shown)} className="shrink-0"><TsrChip color={CHIP[stateOf(shown)]}>{SAYS[stateOf(shown)]}</TsrChip></span>
            </div>
            <div className="t-l1 mt-0.5 text-[var(--tsr-text-primary)]">{spots[shown].title}</div>
          </>
        )}
      </div>
      {view === 'trail' ? (
        <TrailView spots={spots} d={d} height={height} goal={goal} row={row} stateOf={stateOf} marks={marks} wantedId={wantedId} hover={hover} setHover={setHover} avatar={avatar} name={name} initials={initials} />
      ) : (
        <ListView spots={spots} goalIndex={allDone ? spots.length - 1 : before ? -1 : inHand} stateOf={stateOf} marks={marks} wantedId={wantedId} hover={hover} setHover={setHover} avatar={avatar} name={name} initials={initials} />
      )}
    </div>
  )
}

type ViewProps = { spots: Spot[]; stateOf: (i: number) => State; marks: Record<string, MapMark>; wantedId: string | null; hover: number | null; setHover: (f: (h: number | null) => number | null) => void; avatar?: ReactNode; name: string; initials: string }

function TrailView({ spots, d, height, goal, row, stateOf, marks, wantedId, hover, setHover, avatar, name, initials }: ViewProps & { d: string; height: number; goal: number; row: number }) {
  // The avatar walks along the trail to its goal, and the green follows it: the distance is animated, and the point
  // on the trail is read from the drawn path.
  const pathRef = useRef<SVGPathElement>(null)
  const dist = useWalk(goal)
  const [point, setPoint] = useState({ x: L, y: START })
  useLayoutEffect(() => {
    const p = pathRef.current
    if (!p) return
    const total = p.getTotalLength()
    const q = p.getPointAtLength(Math.max(0, Math.min(total, dist)))
    setPoint({ x: q.x, y: q.y })
  }, [dist, d])
  // The window on the trail: the row in hand at its top (the start, before the work; the last row at the end).
  return (
    <Window at={row} top={(w) => (row <= 0 ? 0 : (TOP + row * GAP - 44) * (w / W))}>
      <svg data-trail-map viewBox={`0 0 ${W} ${height}`} className="block h-auto w-full" role="list" aria-label="Your progress">
        <path ref={pathRef} d={d} fill="none" stroke="var(--tsr-border-subtle)" strokeWidth={6} strokeLinecap="round" />
        {dist > 0 && <path d={d} fill="none" stroke="var(--tsr-success-strong)" strokeWidth={6} strokeLinecap="round" strokeDasharray={`${dist} 100000`} />}
        {spots.map((s, i) => {
          const st = stateOf(i)
          const passed = s.at <= dist + 0.5 && (st === 'done' || !!marks[s.id])
          const green = passed && st === 'done'
          const under = Math.abs(point.x - s.x) < 14 && Math.abs(point.y - s.y) < 14
          return (
            <g key={s.id} role="listitem" aria-label={`${s.group}: ${s.title}, ${SAYS[st]}`} data-trail-item={s.id} data-state={st} onMouseEnter={() => setHover(() => i)} onMouseLeave={() => setHover((h) => (h === i ? null : h))} className="cursor-default">
              <circle cx={s.x} cy={s.y} r={20} fill="transparent" />
              {hover === i && !under && <circle cx={s.x} cy={s.y} r={17} fill="none" stroke="var(--tsr-interactive-primary)" strokeWidth={2} />}
              {s.id === wantedId && !under && <circle cx={s.x} cy={s.y} r={17} fill="none" stroke="var(--tsr-warning-strong)" strokeWidth={2} />}
              {passed && !green ? (
                <circle cx={s.x} cy={s.y} r={11} fill="var(--tsr-bg-surface)" stroke="var(--tsr-border-primary)" strokeWidth={2.5} />
              ) : (
                <circle cx={s.x} cy={s.y} r={12} fill={green ? 'var(--tsr-success-strong)' : 'var(--tsr-border-primary)'} className="transition-colors duration-150" />
              )}
              {green && <path d={`M${s.x - 4.5} ${s.y} l3.2 3.2 l5.8 -6.4`} stroke="var(--tsr-text-on-primary)" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
              {passed && !green && <path d={`M${s.x - 4} ${s.y} h8`} stroke="var(--tsr-text-subtle)" strokeWidth={1.6} strokeLinecap="round" />}
            </g>
          )
        })}
      </svg>
      <Walker avatar={avatar} name={name} initials={initials} size={44} left={`${(point.x / W) * 100}%`} top={`${(point.y / height) * 100}%`} at={dist} />
    </Window>
  )
}

function ListView({ spots, goalIndex, stateOf, marks, wantedId, hover, setHover, avatar, name, initials }: ViewProps & { goalIndex: number }) {
  const { heads, ys, height } = listLayout(spots)
  const goal = goalIndex < 0 ? LSTART : ys[goalIndex]
  const y = useWalk(goal)
  const end = ys[ys.length - 1] ?? LSTART
  return (
    <Window at={goalIndex} top={() => (goalIndex <= 0 ? 0 : ys[goalIndex] - LROW / 2 - LHEAD - 6)}>
      <div data-progress-list role="list" aria-label="Your progress" className="relative" style={{ height }}>
        {/* The line down the left, gray, and green as far as the avatar has walked. */}
        <span aria-hidden className="absolute w-1.5 -translate-x-1/2 rounded-full bg-[var(--tsr-border-subtle)]" style={{ left: LX, top: LSTART, height: end - LSTART }} />
        <span aria-hidden className="absolute w-1.5 -translate-x-1/2 rounded-full bg-[var(--tsr-success-strong)]" style={{ left: LX, top: LSTART, height: Math.max(0, y - LSTART) }} />
        {heads.map((h) => (
          <div key={h.group} className="t-p3 absolute flex items-end text-[var(--tsr-text-tertiary)]" style={{ left: LX + 22, top: h.y, height: LHEAD - 6 }}>
            {h.group}
          </div>
        ))}
        {spots.map((s, i) => {
          const st = stateOf(i)
          const cy = ys[i]
          const passed = cy <= y + 0.5 && (st === 'done' || !!marks[s.id])
          const green = passed && st === 'done'
          const now = i === goalIndex && st === 'now'
          return (
            <div key={s.id} role="listitem" aria-label={`${s.group}: ${s.title}, ${SAYS[st]}`} data-trail-item={s.id} data-state={st} onMouseEnter={() => setHover(() => i)} onMouseLeave={() => setHover((h) => (h === i ? null : h))} className={`absolute inset-x-1 flex cursor-default items-center rounded-md transition-colors duration-150 ${hover === i ? 'bg-[var(--tsr-bg-muted)]' : ''}`} style={{ top: cy - LROW / 2, height: LROW }}>
              <span aria-hidden className="absolute flex -translate-x-1/2 items-center justify-center" style={{ left: LX - 4 }}>
                {s.id === wantedId && <span className="absolute h-6 w-6 rounded-full border-2 border-[var(--tsr-warning-strong)]" />}
                {passed && !green ? (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-[var(--tsr-border-primary)] bg-[var(--tsr-bg-surface)]"><span className="h-px w-1.5 bg-[var(--tsr-text-subtle)]" /></span>
                ) : (
                  <span className={`flex h-4 w-4 items-center justify-center rounded-full transition-colors duration-150 ${green ? 'bg-[var(--tsr-success-strong)]' : 'bg-[var(--tsr-border-primary)]'}`}>
                    {green && (
                      <svg viewBox="0 0 12 12" width={10} height={10} aria-hidden><path d="M2.5 6.2l2.2 2.2 4.6-4.9" stroke="var(--tsr-text-on-primary)" strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    )}
                  </span>
                )}
              </span>
              <span className={`${now ? 't-l1 text-[var(--tsr-text-primary)]' : st === 'done' ? 't-p2 text-[var(--tsr-text-body)]' : 't-p2 text-[var(--tsr-text-tertiary)]'} truncate`} style={{ paddingLeft: LX + 18 }}>
                {s.title}
              </span>
            </div>
          )
        })}
        <Walker avatar={avatar} name={name} initials={initials} size={32} left={`${LX}px`} top={y} at={y} />
      </div>
    </Window>
  )
}
