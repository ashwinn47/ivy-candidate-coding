import { IVYS, type IvyId, type IvyOption } from './ivys'
import { OrbBall } from './alt/IvyOrb'
import { TsrButton } from './tessera'

// The looks Ivy can take (v330), offered on the call after she has introduced herself, and again on a double click on
// her. Two groups: people (her own face first, then a woman and a man) and her voice alone. No
// names on the cards: every one of them is Ivy (Mani, 8 Dec). The chosen one is ringed.
const GROUPS: { title: string; kind: IvyOption['kind'] }[] = [
  { title: 'People', kind: 'video' },
  { title: 'Voice only', kind: 'voice' },
]

export function IvyCards({ chosen, onPick }: { chosen: IvyId; onPick: (id: IvyId) => void }) {
  return (
    <div data-ivy-cards role="radiogroup" aria-label="How Ivy looks" className="flex flex-col gap-4">
      {GROUPS.map((g) => (
        <section key={g.title} className="flex flex-col gap-2">
          <h3 className="t-l2 text-[var(--tsr-text-body)]">{g.title}</h3>
          <ul className="grid grid-cols-3 gap-3">
            {IVYS.filter((v) => v.kind === g.kind).map((v) => {
              const on = chosen === v.id
              const i = IVYS.indexOf(v)
              return (
                <li key={v.id} className={`intro-in ${v.kind === 'voice' ? 'col-span-3' : ''}`} style={{ animationDelay: `${i * 40}ms` }}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={v.what}
                    title={v.what}
                    data-act={`ivy-${v.id}`}
                    onClick={() => onPick(v.id)}
                    className={`t-focus group relative flex w-full items-center justify-center overflow-hidden rounded-xl transition-shadow duration-150 ${v.kind === 'voice' ? 'h-14 gap-2' : 'aspect-square'} ${v.kind === 'voice' ? 'bg-[var(--tsr-bg-muted)]' : ''} ${on ? 'ring-2 ring-[var(--tsr-interactive-primary)] ring-offset-2 ring-offset-[var(--tsr-bg-surface)]' : 'ring-1 ring-[var(--tsr-border-subtle)] hover:ring-[var(--tsr-border-primary)]'}`}
                  >
                    {v.kind === 'video' && <img src={v.pic} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.04]" />}
                    {v.kind === 'voice' && (
                      <>
                        {/* v335: the orb, as she looks in voice only. */}
                        <OrbBall turn="ivy" speaking={false} size={30} />
                        <span className="t-l2 text-[var(--tsr-text-primary)]">Just my voice</span>
                      </>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}

// The same, as a push pane on the call (as the candidate's own avatar pane, Intro.tsx AvatarPane), with its heading.
// v336 (Aswin: "add confirm button ... the Ivy avatar in the flow should switch without disrupting the conversation"):
// a press tries the look on Ivy at once, while she goes on; Confirm keeps it.
export function IvyPane({ chosen, onPick, onConfirm }: { chosen: IvyId; onPick: (id: IvyId) => void; onConfirm: () => void }) {
  return (
    <div data-ivy-pane className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-5 pb-3 pt-5">
        <h2 className="t-h5 text-[var(--tsr-text-primary)]">How I look</h2>
        <p className="t-p3 mt-1 text-[var(--tsr-text-body)]">Try one, then confirm. Or say keep.</p>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-auto px-5 pb-5">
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
