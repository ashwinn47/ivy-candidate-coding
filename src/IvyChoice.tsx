import { IVYS, type IvyId } from './ivys'

// The Ivys to choose from (v322, UX-1356 item 6), a card each: her picture filling it and the name on its foot, as
// the candidate's own avatar cards are drawn (Intro.tsx AvatarPane). The chosen one is ringed. Used on the landing
// page before the call (Landing.tsx, the 'ivy' view) and, on a double click on Ivy, in the session's dialog.
export function IvyCards({ chosen, onPick, cols = 3 }: { chosen: IvyId; onPick: (id: IvyId) => void; cols?: 2 | 3 }) {
  return (
    <ul data-ivy-cards role="radiogroup" aria-label="Choose your Ivy" className={`grid gap-3 ${cols === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
      {IVYS.map((v, i) => {
        const on = chosen === v.id
        return (
          <li key={v.id} className="intro-in" style={{ animationDelay: `${i * 60}ms` }}>
            <button
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={v.name}
              data-act={`ivy-${v.id}`}
              onClick={() => onPick(v.id)}
              className={`t-focus group relative block aspect-[5/4] w-full overflow-hidden rounded-xl transition-shadow duration-150 ${on ? 'ring-2 ring-[var(--tsr-interactive-primary)] ring-offset-2 ring-offset-[var(--tsr-bg-surface)]' : 'ring-1 ring-[var(--tsr-border-subtle)] hover:ring-[var(--tsr-border-primary)]'}`}
            >
              <img src={`/ivys/card/${v.id}.jpg`} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-3 pb-2 pt-6 text-left">
                <span className="t-l2 text-white">{v.name}</span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
