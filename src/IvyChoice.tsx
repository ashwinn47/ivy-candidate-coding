import { useEffect, useState } from 'react'
import { IVYS, type IvyId } from './ivys'
import { Fa } from './tessera'

// A few seconds of each Ivy's voice (v327: "when I click on each avatar play a sample audio of each"). The audio is
// the sound of the face's own Tavus preview clip (thumbnail_video_url), cut to mono AAC in public/ivys/voice. The
// clips were recorded at different levels, so each has its own volume to sound alike.
const SAMPLE_MS = 7000
const LEVEL: Record<IvyId, number> = { ivy: 0.55, olivia: 1, anna: 0.7, raj: 0.85, benjamin: 0.5 }
let playing: { el: HTMLAudioElement; stop: number } | null = null
function stopSample() {
  if (!playing) return
  window.clearTimeout(playing.stop)
  playing.el.pause()
  playing = null
}
function playSample(id: IvyId, onEnd: () => void) {
  stopSample()
  const el = new Audio(`/ivys/voice/${id}.m4a`)
  el.volume = LEVEL[id]
  const end = () => (playing?.el === el ? stopSample() : el.pause(), onEnd())
  el.onended = end
  el.play().catch(end)
  playing = { el, stop: window.setTimeout(end, SAMPLE_MS) }
}

// The Ivys to choose from (v322, UX-1356 item 6), a card each: her picture filling it and the name on its foot, as
// the candidate's own avatar cards are drawn (Intro.tsx AvatarPane). The chosen one is ringed. Used on the landing
// page before the call (Landing.tsx, the 'ivy' view) and, on a double click on Ivy, in the session's dialog.
// `sample`: a press also plays that Ivy's voice (the landing page; not in the session, where she is already talking).
export function IvyCards({ chosen, onPick, cols = 3, sample = false }: { chosen: IvyId; onPick: (id: IvyId) => void; cols?: 2 | 3; sample?: boolean }) {
  const [heard, setHeard] = useState<IvyId | null>(null)
  useEffect(() => () => stopSample(), [])
  return (
    <ul data-ivy-cards role="radiogroup" aria-label="Choose your Ivy" className={`grid gap-3 ${cols === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
      {IVYS.map((v, i) => {
        const on = chosen === v.id
        const speaking = heard === v.id
        return (
          <li key={v.id} className="intro-in" style={{ animationDelay: `${i * 60}ms` }}>
            <button
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={v.name}
              data-act={`ivy-${v.id}`}
              data-sample={speaking ? 'playing' : undefined}
              onClick={() => {
                onPick(v.id)
                if (sample) (setHeard(v.id), playSample(v.id, () => setHeard((h) => (h === v.id ? null : h))))
              }}
              className={`t-focus group relative block aspect-[5/4] w-full overflow-hidden rounded-xl transition-shadow duration-150 ${on ? 'ring-2 ring-[var(--tsr-interactive-primary)] ring-offset-2 ring-offset-[var(--tsr-bg-surface)]' : 'ring-1 ring-[var(--tsr-border-subtle)] hover:ring-[var(--tsr-border-primary)]'}`}
            >
              <img src={`/ivys/card/${v.id}.jpg`} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]" />
              <span className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/60 to-transparent px-3 pb-2 pt-6 text-left">
                <span className="t-l2 text-white">{v.name}</span>
                {speaking && <Fa name="o-speaker-wave" solid size={14} className="text-white" />}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
