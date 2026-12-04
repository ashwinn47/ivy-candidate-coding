import { useEffect, useState, type ReactNode } from 'react'
import { Fa, TsrTooltip } from './tessera'
import type { MapGroup } from './task'

// The project map: the whole task as a checklist, always on screen at the top of the chat pane.
// Groups fold: the one the candidate is in is open, the ones behind it show as done, the ones ahead as a line
// each, so the whole map is there without a long flat list. Any group can be opened or closed by hand.
// In an open group the items are numbered 1.1, 1.2; the first one not done is the one in progress.
// `wanted` is where an off-path notice sends the candidate back to: an item, or a group (its item in progress).
// That row carries an exclamation mark at its end; `wantedTip` is what its tooltip says to do.
// While Ivy walks through the brief the map fills a group at a time: `fresh` is the group that has just landed,
// which comes in with a short fade and is the one open.
// `marks` are the items that will not be done: `skipped` (the candidate went past it) and `na` (it no longer
// applies, such as moving on to a task that was never opened). Neither counts as done; both count as settled.
// `folded` leaves only the grey line at the top (the whole task in one line); a click on that line folds the map
// down to it or opens it again (`onFold`). Without `onFold` the line is not a control.
export type MapMark = 'skipped' | 'na'
// `badge` (v298): the candidate's avatar at the head of the Progress line, in place of the word (v299).
// `hand` (v313, Coding 4's list view, Aswin: "when a task is in progress, show the candidate avatar to its icon"):
// the candidate's avatar in place of the in-progress mark of the subtask in hand, and on its group's ring while that
// group is closed. `word={false}`: no Progress word on the line (the card says it already).
export function ProjectMap({ map, done, marks = {}, wanted, wantedTip = 'Do this first', fresh, folded = false, onFold, className = '', badge, hand, word = true, line = true, ...rest }: { map: MapGroup[]; done: Record<string, boolean>; marks?: Record<string, MapMark>; wanted?: string | null; wantedTip?: string; fresh?: string | null; folded?: boolean; onFold?: (folded: boolean) => void; className?: string; badge?: ReactNode; hand?: ReactNode; word?: boolean; line?: boolean } & Record<`data-${string}`, string | undefined>) {
  const all = map.flatMap((g) => g.items)
  const count = all.filter((it) => done[it.id]).length
  const settled = (id: string) => !!done[id] || !!marks[id]
  const groupDone = (g: MapGroup) => g.items.every((it) => settled(it.id))
  // The group in hand: the first one with something left. With everything settled there is none.
  const current = map.find((g) => !groupDone(g)) ?? null
  const nowOf = (g: MapGroup) => g.items.find((it) => !settled(it.id))?.id
  const wantedGroup = wanted ? (map.find((g) => g.id === wanted || g.items.some((it) => it.id === wanted)) ?? null) : null
  const wantedItem = wanted && wantedGroup ? (wantedGroup.id === wanted ? nowOf(wantedGroup) : wanted) : null
  // What the candidate opened or closed by hand; it is forgotten when the work moves to another group.
  const [picked, setPicked] = useState<Record<string, boolean>>({})
  useEffect(() => setPicked({}), [current?.id])
  const isOpen = (g: MapGroup) => picked[g.id] ?? (fresh ? g.id === fresh : g.id === current?.id || g.id === wantedGroup?.id)
  // Where the avatar stands on the line (v302, Aswin: "build 4", the avatar walks the task track): on the piece of
  // the group in hand, as far into it as that group has got; at the end when all is settled. It moves on as work
  // is done, and hops when a whole group is passed.
  const at = map.length ? (current ? map.indexOf(current) + current.items.filter((it) => settled(it.id)).length / current.items.length : map.length) / map.length : 0
  const passed = current ? map.indexOf(current) : map.length

  return (
    <div data-map {...(folded ? { 'data-folded': '' } : {})} className={`flex min-h-0 flex-col bg-[var(--tsr-bg-surface)] ${className}`} {...rest}>
      {/* The whole task in one line: a piece per group, filled as far as that group has got. The line is also the
          handle: a click folds the map down to it, another opens the map again. */}
      {/* `line={false}` (v315, Coding 4's list, Aswin: "no need for this"): no line at the top, the list alone. */}
      {line && <Bar onFold={onFold} folded={folded} label={all.length ? `Progress: ${count} of ${all.length} done` : 'Progress'}>
        {/* The candidate's avatar in place of the word (v299, Aswin: "replace progress text with candidate avatar");
            the word when no avatar was chosen. The line's label still says Progress for screen readers. */}
        {!badge && word && <span className="font-medium">Progress</span>}
        <span className={`relative flex min-w-0 flex-1 items-center gap-0.5 ${badge ? 'mx-3' : ''}`} aria-hidden>
          {map.map((g) => {
            const part = g.items.filter((it) => done[it.id]).length / g.items.length
            return (
              <span key={g.id} className="h-2 min-w-0 flex-1 overflow-hidden rounded-sm bg-[var(--tsr-border-primary)]">
                <span className={`block h-full transition-[width] duration-300 ${wantedGroup?.id === g.id ? 'bg-[var(--tsr-warning-strong)]' : 'bg-[var(--tsr-success-strong)]'}`} style={{ width: wantedGroup?.id === g.id && part === 0 ? '100%' : `${part * 100}%` }} />
              </span>
            )
          })}
          {/* The avatar on the line (v302), in place of the word at its head (v299): it stands where the work is. */}
          {badge && (
            <span data-map-badge data-at={Math.round(at * 100)} className="map-walk absolute top-1/2 z-[1] -translate-x-1/2 -translate-y-1/2" style={{ left: `${at * 100}%` }}>
              <span key={passed} className={`block h-6 w-6 overflow-hidden rounded-full ring-2 ring-[var(--tsr-bg-elevated)] ${passed > 0 ? 'map-hop' : ''}`}>{badge}</span>
            </span>
          )}
        </span>
      </Bar>}
      {!folded && (
      <ol className="min-h-0 flex-1 overflow-auto">
        {map.map((g, gi) => {
          const finished = groupDone(g)
          const here = g.id === current?.id
          const open = isOpen(g)
          const got = g.items.filter((it) => done[it.id]).length
          const now = nowOf(g)
          const whole = finished && got === g.items.length
          return (
            <li key={g.id} data-group={g.id} data-state={finished ? 'done' : here ? 'now' : 'ahead'} data-part={`${got}/${g.items.length}`} className={`border-t border-[var(--tsr-border-subtle)] first:border-t-0 ${g.id === fresh ? 'map-land' : ''}`}>
              <button type="button" aria-expanded={open} onClick={() => setPicked((p) => ({ ...p, [g.id]: !open }))} className="flex h-8 w-full items-center gap-2 px-3 text-left t-p3 transition-colors duration-150 hover:bg-[var(--tsr-bg-muted)]">
                {/* How far the group has got, as a ring that fills: no count beside it. Whole: a tick. */}
                {hand && here && !open && !finished ? <Hand of="group">{hand}</Hand> : <Donut part={got / g.items.length} whole={whole} label={`${got} of ${g.items.length} done`} />}
                <span className={`min-w-0 flex-1 truncate ${here ? 'font-medium text-[var(--tsr-text-primary)]' : 'text-[var(--tsr-text-body)]'}`} title={g.title}>
                  {g.title}
                </span>
              </button>
              {open && (
                <ol className="pb-1.5">
                  {g.items.map((it, ii) => {
                    const isDone = !!done[it.id]
                    const mark = isDone ? null : (marks[it.id] ?? null)
                    const doing = !isDone && !mark && it.id === now && here
                    const want = !isDone && !mark && it.id === wantedItem
                    const state: ItemState = isDone ? 'done' : mark ? mark : doing ? 'now' : 'todo'
                    return (
                      <li key={it.id} data-item={it.id} data-state={isDone ? 'done' : mark ? mark : doing ? 'now' : 'todo'} {...(want ? { 'data-wanted': '' } : {})} className={`flex min-h-7 items-center gap-2 py-1 ${hand ? 'pl-2' : 'pl-4'} pr-3 t-p3 ${want ? 'bg-[var(--tsr-warning-surface)]' : ''}`}>
                        {/* Coding 4 (v314, Aswin: "align the numbers with top icon"): the number centred under the group's ring. */}
                        <span className={`tabular w-6 shrink-0 ${hand ? 'text-center' : 'text-right'} text-[var(--tsr-text-subtle)]`}>
                          {gi + 1}.{ii + 1}
                        </span>
                        {hand && doing ? <Hand key={it.id} of="item">{hand}</Hand> : <Status state={state} />}
                        <span className={`min-w-0 flex-1 ${isDone || mark ? 'text-[var(--tsr-text-subtle)]' : doing || want ? 'font-medium text-[var(--tsr-text-primary)]' : 'text-[var(--tsr-text-body)]'} ${mark === 'na' ? 'line-through' : ''}`}>{it.title}</span>
                        {/* Asked for first: a mark at the end of the row; what to do is in its tooltip. */}
                        {want && (
                          <TsrTooltip text={wantedTip} className="shrink-0">
                            <span data-wanted-mark role="img" aria-label={wantedTip} className="flex h-5 w-5 items-center justify-center text-[var(--tsr-warning-strong)]">
                              <Fa name="o-exclamation-circle" size={14} />
                            </span>
                          </TsrTooltip>
                        )}
                        {mark && <span className="shrink-0 text-[var(--tsr-text-subtle)]">{mark === 'skipped' ? 'Skipped' : 'Not needed'}</span>}
                      </li>
                    )
                  })}
                </ol>
              )}
            </li>
          )
        })}
      </ol>
      )}
    </div>
  )
}

// The candidate's avatar where a mark would be: a little larger than the mark, its overflow taken back by the margin,
// so the words beside it stay where they are. It hops in when it arrives.
function Hand({ of, children }: { of: 'item' | 'group'; children: ReactNode }) {
  return (
    <span data-map-hand={of} aria-label="You are here" role="img" className={`map-hop block h-6 w-6 shrink-0 overflow-hidden rounded-full ring-2 ring-[var(--tsr-bg-surface)] shadow-[0_1px_3px_rgba(0,0,0,0.2)] ${of === 'item' ? '-mx-[5px] -my-1' : '-m-1'}`}>
      {children}
    </span>
  )
}

// The grey line at the top of the map. With `onFold` it is a button that folds the map and opens it.
function Bar({ onFold, folded, label, children }: { onFold?: (folded: boolean) => void; folded: boolean; label: string; children: ReactNode }) {
  const cls = 'flex h-9 w-full shrink-0 items-center gap-2 bg-[var(--tsr-bg-elevated)] px-3 text-left t-p3'
  if (!onFold) return <div aria-label={label} className={cls}>{children}</div>
  return (
    <button type="button" data-map-bar aria-expanded={!folded} aria-label={label} title={folded ? 'Show progress' : 'Hide progress'} onClick={() => onFold(!folded)} className={`${cls} t-focus transition-colors duration-150 hover:bg-[var(--tsr-border-subtle)]`}>
      {children}
    </button>
  )
}

// An item's state as a mark, 14 across. None of them is a ring with a dot in it, which reads as a radio button.
// Done: a green tick. In progress: a disc half filled, in the yellow of "in hand". To do: a dashed ring.
// Skipped: two arrows going past, grey. Not applicable: a dash, grey. A row an off-path notice asks for keeps
// the mark of its own state; the exclamation mark at the end of the row is what says it is asked for.
type ItemState = 'done' | 'now' | 'todo' | MapMark
const STATE_SAYS: Record<ItemState, string> = { done: 'Done', now: 'In progress', todo: 'To do', skipped: 'Skipped', na: 'Not needed' }
function Status({ state }: { state: ItemState }) {
  return (
    <svg data-status={state} role="img" aria-label={STATE_SAYS[state]} width="14" height="14" viewBox="0 0 14 14" fill="none" className="shrink-0">
      {state === 'done' && <path d="M2.5 7.4l3 3 6-6.6" stroke="var(--tsr-success-strong)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />}
      {state === 'now' && (
        <>
          <circle cx="7" cy="7" r="5.75" stroke="var(--tsr-yellow-text)" strokeWidth="1.5" />
          <path d="M7 3.5a3.5 3.5 0 0 1 0 7z" fill="var(--tsr-yellow-text)" />
        </>
      )}
      {state === 'todo' && <circle cx="7" cy="7" r="5.75" stroke="var(--tsr-border-primary)" strokeWidth="1.5" strokeDasharray="2.4 2.1" />}
      {state === 'skipped' && <path d="M2.5 3.5L6 7l-3.5 3.5M7.5 3.5L11 7l-3.5 3.5" stroke="var(--tsr-text-subtle)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />}
      {state === 'na' && <path d="M3.5 7h7" stroke="var(--tsr-text-subtle)" strokeWidth="1.5" strokeLinecap="round" />}
    </svg>
  )
}

// How much of a group is done, as a ring that fills clockwise from the top: nothing, a part, or all of it (then a
// tick on green). It stands in place of a count.
function Donut({ part, whole, label }: { part: number; whole: boolean; label: string }) {
  const r = 6
  const round = 2 * Math.PI * r
  if (whole)
    return (
      <span data-donut="whole" role="img" aria-label={label} className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--tsr-success-strong)] text-[var(--tsr-text-on-primary)]">
        <Fa name="o-check" size={10} />
      </span>
    )
  return (
    <svg data-donut={part > 0 ? 'part' : 'none'} role="img" aria-label={label} width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0 -rotate-90">
      <circle cx="8" cy="8" r={r} stroke="var(--tsr-border-primary)" strokeWidth="3" />
      {part > 0 && <circle cx="8" cy="8" r={r} stroke="var(--tsr-success-strong)" strokeWidth="3" strokeDasharray={`${round * part} ${round}`} className="transition-[stroke-dasharray] duration-300" />}
    </svg>
  )
}
