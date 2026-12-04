import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { MapGroup } from './task'
import type { MapMark } from './ProjectMap'

// Coding 4's progress (v304, Aswin: a zigzag path "the big one will be the candidate avatar, the small ones will be
// each subtasks, the current task will be shown above the flow by default, and the current task will change to
// tasks of respective small circles when hovered on them, as the avatar moves the flow and circles become green").
// A trail that snakes down the card: a row per group, a circle per subtask, rounded turns between rows. The
// candidate's avatar starts above the trail and stands on the subtask in hand; behind it the trail and the circles
// are green. Above the trail, the subtask in hand (its group, its words, its state); a circle pointed at shows its
// own instead, and leaving it brings the one in hand back. Nothing happens on a click.
type Spot = { id: string; title: string; group: string; x: number; y: number; at: number }
type State = 'done' | 'now' | 'todo' | MapMark
const SAYS: Record<State, string> = { done: 'Done', now: 'In progress', todo: 'To do', skipped: 'Skipped', na: 'Not needed' }
const CHIP: Record<State, string> = {
  done: 'bg-[var(--tsr-success-surface)] text-[var(--tsr-green-text)]',
  now: 'bg-[var(--tsr-yellow-surface)] text-[var(--tsr-yellow-text)]',
  todo: 'bg-[var(--tsr-bg-muted)] text-[var(--tsr-text-body)]',
  skipped: 'bg-[var(--tsr-bg-muted)] text-[var(--tsr-text-subtle)]',
  na: 'bg-[var(--tsr-bg-muted)] text-[var(--tsr-text-subtle)]',
}

// The trail's drawing, in its own units (it scales to the card's width): the left and right edges, the radius of a
// turn, where the avatar waits, the first row and the gap between rows.
const W = 300, L = 24, R = 276, TURN = 14, START = 20, TOP = 58, GAP = 44, SLOTS = 5
const slotX = (k: number) => L + 32 + (k * (R - L - 64)) / (SLOTS - 1)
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
      spots.push({ id: it.id, title: it.title, group: g.title, x, y, at: run + Math.abs(x - from) })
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
  const height = TOP + (map.length - 1) * GAP + 26
  return { spots, d, height }
}

export function ProgressTrail({ map, done, marks = {}, wanted, wantedTip = 'Do this first', avatar, initials, waiting = false }: { map: MapGroup[]; done: Record<string, boolean>; marks?: Record<string, MapMark>; wanted?: string | null; wantedTip?: string; avatar?: ReactNode; initials: string; waiting?: boolean }) {
  const { spots, d, height } = layout(map)
  const settled = (id: string) => !!done[id] || !!marks[id]
  const inHand = spots.findIndex((s) => !settled(s.id))
  const allDone = spots.length > 0 && inHand < 0
  // Where the avatar is going: above the trail before the work starts, on the subtask in hand, on the last circle
  // when everything is settled.
  const goal = allDone ? spots[spots.length - 1].at : waiting && inHand === 0 ? 0 : (spots[inHand]?.at ?? 0)
  // An off-path notice points at a step: that row's subtask in hand, or the item itself.
  const wantedId = wanted ? (map.find((g) => g.id === wanted)?.items.find((it) => !settled(it.id))?.id ?? wanted) : null

  // The avatar walks along the trail to its goal (600 ms), and the green follows it: the distance is animated, and
  // the point on the trail is read from the drawn path.
  const pathRef = useRef<SVGPathElement>(null)
  const [dist, setDist] = useState(goal)
  const [point, setPoint] = useState({ x: L, y: START })
  const from = useRef(goal)
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    const a = from.current
    let raf = 0
    const step = (t: number) => {
      const k = reduce ? 1 : Math.min(1, (t - start) / 600)
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
      const v = a + (goal - a) * e
      from.current = v
      setDist(v)
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [goal])
  useLayoutEffect(() => {
    const p = pathRef.current
    if (!p) return
    const total = p.getTotalLength()
    const q = p.getPointAtLength(Math.max(0, Math.min(total, dist)))
    setPoint({ x: q.x, y: q.y })
  }, [dist, d])

  const [hover, setHover] = useState<number | null>(null)
  const stateOf = (i: number): State => {
    const s = spots[i]
    if (done[s.id]) return 'done'
    if (marks[s.id]) return marks[s.id]
    return i === inHand && !waiting ? 'now' : 'todo'
  }
  const shown = hover ?? (allDone ? null : Math.max(0, inHand))
  const want = shown !== null && hover === null && spots[shown]?.id === wantedId

  return (
    <div data-trail className="flex min-h-0 flex-col">
      {/* What the trail is on: the subtask in hand, or the one pointed at. */}
      <div data-trail-head={hover !== null ? 'hover' : 'current'} className="shrink-0 px-4 pb-1 pt-3" aria-live="polite">
        {shown === null ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="t-p3 truncate text-[var(--tsr-text-tertiary)]">All tasks</span>
              <span className={`t-l3 shrink-0 rounded-full px-2 py-px ${CHIP.done}`}>{done.submit ? 'Submitted' : 'Done'}</span>
            </div>
            <div className="t-l1 mt-0.5 text-[var(--tsr-text-primary)]">{done.submit ? 'Well done, your work is in' : 'Everything passes'}</div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="t-p3 truncate text-[var(--tsr-text-tertiary)]">{spots[shown].group}</span>
              <span data-trail-state={want ? 'wanted' : stateOf(shown)} className={`t-l3 shrink-0 rounded-full px-2 py-px ${want ? 'bg-[var(--tsr-warning-surface)] text-[var(--tsr-amber-text)]' : CHIP[stateOf(shown)]}`}>{want ? wantedTip : SAYS[stateOf(shown)]}</span>
            </div>
            <div className="t-l1 mt-0.5 text-[var(--tsr-text-primary)]">{spots[shown].title}</div>
          </>
        )}
      </div>
      <div className="min-h-0 overflow-auto px-2 pb-2">
        <div className="relative">
        <svg data-trail-map viewBox={`0 0 ${W} ${height}`} className="block h-auto w-full" role="list" aria-label="Your progress">
          <path ref={pathRef} d={d} fill="none" stroke="var(--tsr-border-subtle)" strokeWidth={5} strokeLinecap="round" />
          {dist > 0 && <path d={d} fill="none" stroke="var(--tsr-success-strong)" strokeWidth={5} strokeLinecap="round" strokeDasharray={`${dist} 100000`} />}
          {spots.map((s, i) => {
            const st = stateOf(i)
            const passed = s.at <= dist + 0.5 && (st === 'done' || !!marks[s.id])
            const green = passed && st === 'done'
            const under = Math.abs(point.x - s.x) < 10 && Math.abs(point.y - s.y) < 10
            return (
              <g key={s.id} role="listitem" aria-label={`${s.group}: ${s.title}, ${SAYS[st]}`} data-trail-item={s.id} data-state={st} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover((h) => (h === i ? null : h))} className="cursor-default">
                <circle cx={s.x} cy={s.y} r={16} fill="transparent" />
                {hover === i && !under && <circle cx={s.x} cy={s.y} r={13} fill="none" stroke="var(--tsr-interactive-primary)" strokeWidth={2} />}
                {s.id === wantedId && !under && <circle cx={s.x} cy={s.y} r={13} fill="none" stroke="var(--tsr-warning-strong)" strokeWidth={2} />}
                {passed && !green ? (
                  <circle cx={s.x} cy={s.y} r={8} fill="var(--tsr-bg-surface)" stroke="var(--tsr-border-primary)" strokeWidth={2} />
                ) : (
                  <circle cx={s.x} cy={s.y} r={9} fill={green ? 'var(--tsr-success-strong)' : 'var(--tsr-border-primary)'} className="transition-colors duration-150" />
                )}
                {green && <path d={`M${s.x - 3.5} ${s.y} l2.5 2.5 l4.5 -5`} stroke="var(--tsr-text-on-primary)" strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
                {passed && !green && <path d={`M${s.x - 3} ${s.y} h6`} stroke="var(--tsr-text-subtle)" strokeWidth={1.6} strokeLinecap="round" />}
              </g>
            )
          })}
        </svg>
        {/* The avatar, over the trail, where the walk has got to. */}
        <span data-trail-avatar data-at={Math.round(dist)} aria-hidden className="pointer-events-none absolute flex h-[34px] w-[34px] -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden rounded-full bg-[var(--tsr-bg-muted)] shadow-[0_0_0_3px_var(--tsr-bg-surface),0_1px_4px_rgba(0,0,0,0.25)]" style={{ left: `${(point.x / W) * 100}%`, top: `${(point.y / height) * 100}%` }}>
          {avatar ?? <span className="t-l3 text-[var(--tsr-text-body)]">{initials}</span>}
        </span>
        </div>
      </div>
    </div>
  )
}
