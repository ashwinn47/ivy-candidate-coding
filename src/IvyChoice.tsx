import { IVYS, type IvyId } from './ivys'
import { OrbBall } from './alt/IvyOrb'
import { TsrButton, TsrIconButton } from './tessera'

// The looks Ivy can take (v330), offered on the call after she has introduced herself, and again on a double click on
// her. One set of squares, two to a row (v338, Aswin: "no need to categorize people and voice. Show voice as an orb in
// a square same as avatars"): her own face first, a woman, a man, and her voice alone as the orb. Each has its name on
// the foot (v340, Aswin and Mani on 16 Dec), as the candidate's own cards do. The chosen one is ringed.
export function IvyCards({ chosen, onPick }: { chosen: IvyId; onPick: (id: IvyId) => void }) {
  return (
    <div data-ivy-cards role="radiogroup" aria-label="Avatars" className="grid grid-cols-2 content-start gap-3">
      {IVYS.map((v, i) => {
        const on = chosen === v.id
        return (
          <button
            key={v.id}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={v.name}
            data-act={`ivy-${v.id}`}
            onClick={() => onPick(v.id)}
            style={{ animationDelay: `${i * 40}ms` }}
            className={`intro-in t-focus group relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl bg-[var(--tsr-bg-muted)] transition-shadow duration-150 ${on ? 'ring-2 ring-[var(--tsr-interactive-primary)] ring-offset-2 ring-offset-[var(--tsr-bg-surface)]' : 'ring-1 ring-[var(--tsr-border-subtle)] hover:ring-[var(--tsr-border-primary)]'}`}
          >
            {v.kind === 'video' ? (
              <img src={v.pic} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.04]" />
            ) : (
              <span className="mb-5 flex">
                <OrbBall turn="ivy" speaking={false} size={72} />
              </span>
            )}
            <span className={`absolute inset-x-0 bottom-0 px-3 pb-2 pt-6 text-left ${v.kind === 'video' ? 'bg-gradient-to-t from-black/60 to-transparent' : ''}`}>
              <span className={`t-l2 ${v.kind === 'video' ? 'text-white' : 'text-[var(--tsr-text-primary)]'}`}>{v.name}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

// The same, as a push pane (as the candidate's own avatar pane, Intro.tsx AvatarPane), with its heading.
// v336 (Aswin: "add confirm button ... the Ivy avatar in the flow should switch without disrupting the conversation"):
// a press tries the look on Ivy at once, while she goes on; Confirm keeps it.
// `onClose` (v338): opened by a double click, so it can be closed, which puts back the look she had. When she offers
// her looks on the call there is none, and "keep" can be said.
export function IvyPane({ chosen, onPick, onConfirm, onClose }: { chosen: IvyId; onPick: (id: IvyId) => void; onConfirm: () => void; onClose?: () => void }) {
  return (
    <div data-ivy-pane className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-start gap-2 px-5 pb-3 pt-5">
        <div className="min-w-0 flex-1">
          <h2 className="t-h5 text-[var(--tsr-text-primary)]">{onClose ? 'Change avatar' : 'How I look'}</h2>
          <p className="t-p3 mt-1 text-[var(--tsr-text-body)]">{onClose ? 'Try one, then confirm.' : 'Try one, then confirm. Or say keep.'}</p>
        </div>
        {onClose && <PaneClose onClose={onClose} />}
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-auto px-5 pb-5 pt-1">
        <IvyCards chosen={chosen} onPick={onPick} />
      </div>
      <div className="flex shrink-0 justify-end border-t border-[var(--tsr-border-subtle)] px-5 py-4">
        <TsrButton type="primary" data-act="ivy-confirm" onClick={onConfirm}>
          Confirm
        </TsrButton>
      </div>
    </div>
  )
}

// The pane's close, at the end of its heading.
export const PaneClose = ({ onClose }: { onClose: () => void }) => (
  <span data-act="pane-close" className="-mr-2 -mt-1.5 flex">
    <TsrIconButton icon="o-x-mark" title="Close" onClick={onClose} />
  </span>
)
