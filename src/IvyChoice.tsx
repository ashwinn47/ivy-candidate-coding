import { useEffect, useRef, useState } from 'react'
import { IVYS, type IvyId } from './ivys'
import { Fa } from './tessera'

// Each Ivy introduces herself (v327 voice, v328 video, v329 "make it like the avatars are introducing themselves"):
// a 5 s clip made with the Tavus video API from the face itself, saying "Hi, I'm <name>. I'll be with you for your
// coding assessment today. Pick me, and let's get started." (made once, Dec 8 2026; cut to 640 wide with avconvert
// into public/ivys/clip). It plays over her picture in the card, with its sound. Volumes even out the clips' levels.
const LEVEL: Record<IvyId, number> = { ivy: 0.38, olivia: 1, anna: 0.7, raj: 0.74, benjamin: 1 }

// The Ivys to choose from (v322, UX-1356 item 6), a card each: her picture filling it and the name on its foot, as
// the candidate's own avatar cards are drawn (Intro.tsx AvatarPane). The chosen one is ringed. Used on the landing
// page before the call (Landing.tsx, the 'ivy' view) and, on a double click on Ivy, in the session's dialog.
// `sample`: a press also plays that Ivy's voice (the landing page; not in the session, where she is already talking).
export function IvyCards({ chosen, onPick, cols = 3, sample = false }: { chosen: IvyId; onPick: (id: IvyId) => void; cols?: 2 | 3; sample?: boolean }) {
  const [heard, setHeard] = useState<IvyId | null>(null)
  // One video per card, started inside the press itself so the browser lets it play with sound (Safari too).
  const clips = useRef<Partial<Record<IvyId, HTMLVideoElement | null>>>({})
  const stopAll = () => Object.values(clips.current).forEach((el) => el && (el.pause(), (el.currentTime = 0)))
  useEffect(() => () => stopAll(), [])
  const play = (id: IvyId) => {
    stopAll()
    const el = clips.current[id]
    if (!el) return
    el.volume = LEVEL[id]
    setHeard(id)
    el.play().catch(() => setHeard((h) => (h === id ? null : h)))
  }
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
                if (sample) play(v.id)
              }}
              className={`t-focus group relative block aspect-[5/4] w-full overflow-hidden rounded-xl transition-shadow duration-150 ${on ? 'ring-2 ring-[var(--tsr-interactive-primary)] ring-offset-2 ring-offset-[var(--tsr-bg-surface)]' : 'ring-1 ring-[var(--tsr-border-subtle)] hover:ring-[var(--tsr-border-primary)]'}`}
            >
              <img src={`/ivys/card/${v.id}.jpg`} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]" />
              {sample && (
                <video
                  ref={(el) => void (clips.current[v.id] = el)}
                  src={`/ivys/clip/${v.id}.mp4`}
                  preload="metadata"
                  playsInline
                  disablePictureInPicture
                  onEnded={() => setHeard((h) => (h === v.id ? null : h))}
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${speaking ? 'opacity-100' : 'opacity-0'}`}
                />
              )}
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
