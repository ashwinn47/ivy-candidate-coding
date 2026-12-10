import { useEffect, useRef, useState } from 'react'
import { api } from './api'
import { Fa } from './tessera'

// The candidate's avatar from their camera (v322, UX-1356 item 5; Mani on 4 Dec: "generate the candidate's avatar
// from their camera photo in a few styles ... 5 or 6 variations. Use the ChatGPT image model"; Aswin chose the image
// model only, no drawing in the page). One still from the camera goes to /api/avatar once per style (the server
// holds the prompts and the key, api/_avatar.js); the six pictures come in as they are made. Light customising only
// (Mani: "customise rather than build your own"): pick a style, nothing more to tune.
export const STYLES = [
  { id: 'anime', name: 'Anime' },
  { id: 'cartoon', name: 'Cartoon' },
  { id: 'woodcut', name: 'Woodcut' },
  { id: 'comic', name: 'Comic' },
  { id: 'watercolour', name: 'Watercolour' },
  { id: 'clay', name: 'Clay' },
] as const
export type StyleId = (typeof STYLES)[number]['id']
// What a spoken or typed answer names among the styles, if any.
export const styleFrom = (said: string) => STYLES.find((s) => new RegExp(`\\b${s.id.slice(0, 5)}`, 'i').test(said))?.id ?? null

// Off: no camera. Unset: the image model has no key. Ready: can be made. Making: on its way. Made: the pictures are in
// (a style that failed has none). Failed: none came.
export type CamState = 'checking' | 'off' | 'unset' | 'ready' | 'making' | 'made' | 'failed'
export type CamAvatars = { state: CamState; pics: Partial<Record<StyleId, string | null>>; make: () => void; stream: MediaStream | null }
// Shown only when it can be used (v326: the greyed "Not set up yet" card looked broken): no camera, no key, no card.
export const camUsable = (s: CamState) => s === 'ready' || s === 'making' || s === 'made' || s === 'failed'

// One square still from the middle of the camera's picture, as a JPEG, 512 across.
async function still(stream: MediaStream): Promise<string | null> {
  const v = document.createElement('video')
  v.muted = true
  v.playsInline = true
  v.srcObject = stream
  try {
    await v.play()
  } catch {
    return null
  }
  await new Promise((r) => window.setTimeout(r, 200))
  const W = v.videoWidth
  const H = v.videoHeight
  if (!W || !H) return null
  const side = Math.min(W, H) * 0.85
  const c = document.createElement('canvas')
  c.width = c.height = 512
  c.getContext('2d')!.drawImage(v, (W - side) / 2, (H - side) / 2.6, side, side, 0, 0, 512, 512)
  v.pause()
  v.srcObject = null
  return c.toDataURL('image/jpeg', 0.86)
}
// A made picture, made small for the page (256 across): the avatar is never shown larger.
async function small(src: string): Promise<string> {
  const img = new Image()
  img.src = src
  await img.decode()
  const c = document.createElement('canvas')
  c.width = c.height = 256
  c.getContext('2d')!.drawImage(img, 0, 0, 256, 256)
  return c.toDataURL('image/jpeg', 0.88)
}

export function useCameraAvatars(stream: MediaStream | null): CamAvatars {
  const live = !!stream?.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled)
  const [unset, setUnset] = useState<boolean | null>(null)
  const [state, setState] = useState<'idle' | 'making' | 'made' | 'failed'>('idle')
  const [pics, setPics] = useState<Partial<Record<StyleId, string | null>>>({})
  const streamRef = useRef(stream)
  streamRef.current = stream
  useEffect(() => {
    let on = true
    fetch(api('/api/avatar'))
      .then((r) => r.json() as Promise<{ ready?: boolean }>)
      .then((j) => on && setUnset(!j.ready))
      .catch(() => on && setUnset(true))
    return () => void (on = false)
  }, [])
  const make = async () => {
    const s = streamRef.current
    if (!s || state === 'making') return
    const photo = await still(s)
    if (!photo) return setState('failed')
    setPics({})
    setState('making')
    const got = await Promise.all(
      STYLES.map(async ({ id }) => {
        try {
          const r = await fetch(api('/api/avatar'), { method: 'POST', headers: { 'content-type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ image: photo, style: id }) })
          const j = (await r.json()) as { image?: string }
          const pic = j.image ? await small(j.image) : null
          setPics((p) => ({ ...p, [id]: pic }))
          return !!pic
        } catch {
          setPics((p) => ({ ...p, [id]: null }))
          return false
        }
      }),
    )
    setState(got.some(Boolean) ? 'made' : 'failed')
  }
  const shown: CamState = unset === null ? 'checking' : !live ? 'off' : unset ? 'unset' : state === 'idle' ? 'ready' : state
  return { state: shown, pics, make: () => void make(), stream: live ? stream : null }
}

// The block over the characters in the avatar pane: one wide card to make them, then a row of six as they come.
// A picture is chosen by a press (or by its style's name, said).
export function CameraAvatars({ cam, chosen, onPick }: { cam: CamAvatars; chosen: string | null; onPick: (pic: string) => void }) {
  const { state, pics } = cam
  const off = state === 'off' || state === 'unset' || state === 'checking'
  const note = state === 'off' ? 'Turn your camera on to use it' : state === 'unset' ? 'Not set up yet' : state === 'failed' ? 'Could not make them. Try again.' : state === 'making' ? 'Drawing you in six styles, about half a minute' : state === 'made' ? 'Pick a style below' : 'Drawn in six styles, from one picture'
  const tiles = state === 'making' || state === 'made'
  return (
    <div data-camera-avatars={state} className="flex flex-col gap-3">
      <button
        type="button"
        data-act="avatar-camera"
        disabled={off || state === 'making'}
        onClick={cam.make}
        title={state === 'unset' ? 'Needs the image model key (OPENAI_API_KEY) on the server' : undefined}
        className="t-focus group flex items-center gap-3 rounded-xl p-3 text-left ring-1 ring-[var(--tsr-border-subtle)] transition-shadow duration-150 enabled:hover:ring-[var(--tsr-border-primary)] disabled:cursor-default"
      >
        {cam.stream && state !== 'failed' ? (
          <Thumb stream={cam.stream} />
        ) : (
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${off ? 'bg-[var(--tsr-bg-muted)] text-[var(--tsr-text-subtle)]' : 'bg-[var(--tsr-bg-accent)] text-[var(--tsr-interactive-link)]'}`}>
            <Fa name={state === 'failed' ? 'o-arrow-path' : 'o-video-camera'} size={16} />
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={`t-l1 ${off ? 'text-[var(--tsr-text-subtle)]' : 'text-[var(--tsr-text-primary)]'}`}>{state === 'made' ? 'Draw me again' : 'Draw me from my camera'}</span>
          <span className={`t-p3 ${state === 'failed' ? 'text-[var(--tsr-destructive-primary)]' : 'text-[var(--tsr-text-body)]'}`}>{note}</span>
        </span>
      </button>
      {tiles && (
        <ul data-camera-styles className="grid grid-cols-3 gap-2">
          {STYLES.map((s, i) => {
            const pic = pics[s.id]
            const on = !!pic && chosen === pic
            return (
              <li key={s.id} className="intro-in" style={{ animationDelay: `${i * 40}ms` }}>
                <button
                  type="button"
                  data-act={`avatar-style-${s.id}`}
                  data-style={pic ? 'made' : pic === null ? 'failed' : 'making'}
                  disabled={!pic}
                  aria-pressed={on}
                  onClick={() => pic && onPick(pic)}
                  className={`t-focus relative block aspect-square w-full overflow-hidden rounded-xl transition-shadow duration-150 ${on ? 'ring-2 ring-[var(--tsr-interactive-primary)] ring-offset-2 ring-offset-[var(--tsr-bg-surface)]' : 'ring-1 ring-[var(--tsr-border-subtle)] enabled:hover:ring-[var(--tsr-border-primary)]'}`}
                >
                  {pic ? <img src={pic} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" /> : <span className={`absolute inset-0 ${pic === undefined ? 'animate-pulse bg-[var(--tsr-bg-elevated)]' : 'bg-[var(--tsr-bg-muted)]'}`} />}
                  <span className={`absolute inset-x-0 bottom-0 px-2 pb-1.5 pt-5 text-left ${pic ? 'bg-gradient-to-t from-black/60 to-transparent' : ''}`}>
                    <span className={`t-l3 ${pic ? 'text-white' : 'text-[var(--tsr-text-subtle)]'}`}>{pic === null ? `${s.name}, failed` : s.name}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

// The candidate's own camera, live and mirrored, where the card's icon would be: the card is plainly about them.
function Thumb({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream
  }, [stream])
  return <video ref={ref} autoPlay muted playsInline disablePictureInPicture className="h-10 w-10 shrink-0 rounded-lg object-cover [transform:scaleX(-1)]" />
}
