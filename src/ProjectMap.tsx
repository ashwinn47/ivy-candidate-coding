import { useEffect, useState, type ReactNode } from 'react'
import { Fa } from './tessera'
import type { MapGroup } from './task'

// The project map: the whole task as a checklist, always on screen at the top of the chat pane.
// Groups fold: the one the candidate is in is open, the ones behind it show as done, the ones ahead as a line
// each, so the whole map is there without a long flat list. Any group can be opened or closed by hand.
// In an open group the items are numbered 1.1, 1.2; the first one not done is the one in progress.
// `wanted` is where an off-path notice sends the candidate back to: an item, or a group (its item in progress).
// While Ivy walks through the brief the map fills a group at a time: `fresh` is the group that has just landed,
// which comes in with a short fade and is the one open.
// `folded` leaves only the grey line at the top (the whole task in one line); a click on that line folds the map
// down to it or opens it again (`onFold`). Without `onFold` the line is not a control.
export function ProjectMap({ map, done, wanted, fresh, folded = false, onFold, className = '', ...rest }: { map: MapGroup[]; done: Record<string, boolean>; wanted?: string | null; fresh?: string | null; folded?: boolean; onFold?: (folded: boolean) => void; className?: string } & Record<`data-${string}`, string | undefined>) {
  const all = map.flatMap((g) => g.items)
  const count = all.filter((it) => done[it.id]).length
  const groupDone = (g: MapGroup) => g.items.every((it) => done[it.id])
  // The group in hand: the first one with something left. With everything done there is none.
  const current = map.find((g) => !groupDone(g)) ?? null
  const nowOf = (g: MapGroup) => g.items.find((it) => !done[it.id])?.id
  const wantedGroup = wanted ? (map.find((g) => g.id === wanted || g.items.some((it) => it.id === wanted)) ?? null) : null
  const wantedItem = wanted && wantedGroup ? (wantedGroup.id === wanted ? nowOf(wantedGroup) : wanted) : null
  // What the candidate opened or closed by hand; it is forgotten when the work moves to another group.
  const [picked, setPicked] = useState<Record<string, boolean>>({})
  useEffect(() => setPicked({}), [current?.id])
  const isOpen = (g: MapGroup) => picked[g.id] ?? (fresh ? g.id === fresh : g.id === current?.id || g.id === wantedGroup?.id)

  return (
    <div data-map {...(folded ? { 'data-folded': '' } : {})} className={`flex min-h-0 flex-col bg-[var(--tsr-bg-surface)] ${className}`} {...rest}>
      {/* The whole task in one line: a piece per group, filled as far as that group has got. The line is also the
          handle: a click folds the map down to it, another opens the map again. */}
      <Bar onFold={onFold} folded={folded}>
        <span className="font-medium">Progress</span>
        <span className="flex min-w-0 flex-1 items-center gap-0.5" aria-hidden>
          {map.map((g) => {
            const part = g.items.filter((it) => done[it.id]).length / g.items.length
            return (
              <span key={g.id} className="h-2 min-w-0 flex-1 overflow-hidden rounded-sm bg-[var(--tsr-border-primary)]">
                <span className={`block h-full transition-[width] duration-300 ${wantedGroup?.id === g.id ? 'bg-[var(--tsr-warning-strong)]' : 'bg-[var(--tsr-success-strong)]'}`} style={{ width: wantedGroup?.id === g.id && part === 0 ? '100%' : `${part * 100}%` }} />
              </span>
            )
          })}
        </span>
        <span data-map-count className="shrink-0 tabular text-[var(--tsr-text-body)]">
          {all.length > 0 && `${count} of ${all.length}`}
        </span>
      </Bar>
      {!folded && (
      <ol className="min-h-0 flex-1 overflow-auto">
        {map.map((g, gi) => {
          const finished = groupDone(g)
          const here = g.id === current?.id
          const open = isOpen(g)
          const got = g.items.filter((it) => done[it.id]).length
          const now = nowOf(g)
          return (
            <li key={g.id} data-group={g.id} data-state={finished ? 'done' : here ? 'now' : 'ahead'} className={`border-t border-[var(--tsr-border-subtle)] first:border-t-0 ${g.id === fresh ? 'map-land' : ''}`}>
              <button type="button" aria-expanded={open} onClick={() => setPicked((p) => ({ ...p, [g.id]: !open }))} className="flex h-8 w-full items-center gap-2 px-3 text-left t-p3 transition-colors duration-150 hover:bg-[var(--tsr-bg-muted)]">
                <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full t-p4 ${finished ? 'bg-[var(--tsr-success-strong)] text-[var(--tsr-text-on-primary)]' : here ? 'bg-[var(--tsr-interactive-primary)] text-[var(--tsr-text-on-primary)]' : 'bg-[var(--tsr-bg-elevated)] text-[var(--tsr-text-body)]'}`}>
                  {finished ? <Fa name="o-check" size={10} /> : gi + 1}
                </span>
                <span className={`min-w-0 flex-1 truncate ${here ? 'font-medium text-[var(--tsr-text-primary)]' : 'text-[var(--tsr-text-body)]'}`} title={g.title}>
                  {g.title}
                </span>
                {/* How far the group has got, while it is not finished. */}
                {!finished && (got > 0 || here) && (
                  <span className={`shrink-0 tabular ${here ? 'text-[var(--tsr-interactive-link)]' : 'text-[var(--tsr-text-subtle)]'}`}>
                    {got}/{g.items.length}
                  </span>
                )}
              </button>
              {open && (
                <ol className="pb-1.5">
                  {g.items.map((it, ii) => {
                    const isDone = !!done[it.id]
                    const doing = !isDone && it.id === now && here
                    const want = !isDone && it.id === wantedItem
                    return (
                      <li key={it.id} data-item={it.id} data-state={isDone ? 'done' : doing ? 'now' : 'todo'} {...(want ? { 'data-wanted': '' } : {})} className={`flex min-h-7 items-center gap-2 py-1 pl-4 pr-3 t-p3 ${want ? 'bg-[var(--tsr-warning-surface)]' : ''}`}>
                        <span className="tabular w-6 shrink-0 text-right text-[var(--tsr-text-subtle)]">
                          {gi + 1}.{ii + 1}
                        </span>
                        {/* Done: a tick. In progress: a ring with its centre filled. To do: an empty ring. */}
                        <span aria-hidden className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full ${isDone ? 'text-[var(--tsr-success-strong)]' : want ? 'border-[1.5px] border-[var(--tsr-warning-strong)]' : doing ? 'border-[1.5px] border-[var(--tsr-interactive-primary)]' : 'border-[1.5px] border-[var(--tsr-border-primary)]'}`}>
                          {isDone ? <Fa name="o-check" size={12} /> : doing && !want ? <span className="h-1.5 w-1.5 rounded-full bg-[var(--tsr-interactive-primary)]" /> : null}
                        </span>
                        <span className={`min-w-0 flex-1 ${isDone ? 'text-[var(--tsr-text-subtle)]' : doing || want ? 'font-medium text-[var(--tsr-text-primary)]' : 'text-[var(--tsr-text-body)]'}`}>{it.title}</span>
                        {want && <span className="shrink-0 font-medium text-[var(--tsr-warning-emphasis)]">Do this first</span>}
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

// The grey line at the top of the map. With `onFold` it is a button that folds the map and opens it.
function Bar({ onFold, folded, children }: { onFold?: (folded: boolean) => void; folded: boolean; children: ReactNode }) {
  const cls = 'flex h-9 w-full shrink-0 items-center gap-2 bg-[var(--tsr-bg-elevated)] px-3 text-left t-p3'
  if (!onFold) return <div className={cls}>{children}</div>
  return (
    <button type="button" data-map-bar aria-expanded={!folded} title={folded ? 'Show progress' : 'Hide progress'} onClick={() => onFold(!folded)} className={`${cls} t-focus transition-colors duration-150 hover:bg-[var(--tsr-border-subtle)]`}>
      {children}
    </button>
  )
}
