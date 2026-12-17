import { PaneClose } from './IvyChoice'
import { useEffect, useRef, useState } from 'react'
import { api } from './api'
import { LIVE } from './mode'
import { Fa, TsrButton, TsrChip } from './tessera'
import { numberFrom } from './YouAvatars'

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

// Off: no camera. Unset: the image model has no key (the live application only; the prototype shows samples then).
// Ready: can be made. Making: on its way. Made: the pictures are in (a style that failed has none). Failed: none came.
export type CamState = 'checking' | 'off' | 'unset' | 'ready' | 'making' | 'made' | 'failed'
// v337 (Aswin: "go ahead and build it with sample pictures"): the steps of it, each a view of the pane. Closed: the
// characters. Ready: their camera, large, and Take photo. Count: three, two, one. Review: the photo, to use or take
// again; nothing is sent before that. Styles: the drawings as they come, to try on; closing the pane keeps the one tried (v341).
export type CamStep = 'closed' | 'ready' | 'count' | 'review' | 'styles'
export type CamAvatars = {
  state: CamState
  step: CamStep
  // The sample run (no key yet): an invented person's drawings, and their photo where there is no camera.
  sample: boolean
  photo: string | null
  pics: Partial<Record<StyleId, string | null>>
  stream: MediaStream | null
  open: () => void
  close: () => void
  retake: () => void
  count: () => void
  shoot: () => Promise<boolean>
  use: () => void
}
// Shown only when it can be used (v326: the greyed "Not set up yet" card looked broken): no camera, no key, no card.
export const camUsable = (s: CamState) => s === 'ready' || s === 'making' || s === 'made' || s === 'failed'

// The sample run's pictures (public/avatars/sample): an invented person. The photo, anime, woodcut, comic and clay are
// from an image model, the last four with the styles' own prompts (api/_avatar.js); cartoon is drawn by hand and
// watercolour is a filter over the anime one.
const SAMPLE = '/avatars/sample'
export const SAMPLE_PHOTO = `${SAMPLE}/photo.jpg`
export const samplePic = (id: StyleId) => `${SAMPLE}/${id}.jpg`
// What an answer picks among the drawings: the number on it, or the style's name.
export function drawnFrom(said: string): StyleId | null {
  const k = numberFrom(said, STYLES.length)
  return styleFrom(said) ?? (k === null ? null : STYLES[k].id)
}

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
  const [step, setStep] = useState<CamStep>('closed')
  const [photo, setPhoto] = useState<string | null>(null)
  const [pics, setPics] = useState<Partial<Record<StyleId, string | null>>>({})
  const streamRef = useRef(stream)
  streamRef.current = stream
  // Each set of drawings has its number: what comes in late for an earlier photo is dropped.
  const run = useRef(0)
  useEffect(() => {
    let on = true
    fetch(api('/api/avatar'))
      .then((r) => r.json() as Promise<{ ready?: boolean }>)
      .then((j) => on && setUnset(!j.ready))
      .catch(() => on && setUnset(true))
    return () => void (on = false)
  }, [])
  // No key: the prototype shows the whole of it with samples; the application does not offer it.
  const sample = unset === true && !LIVE
  const shoot = async () => {
    const s = live ? streamRef.current : null
    const got = s ? await still(s) : sample ? SAMPLE_PHOTO : null
    setPhoto(got)
    setStep(got ? 'review' : 'ready')
    return !!got
  }
  const use = async () => {
    if (!photo) return
    const mine = ++run.current
    const put = (id: StyleId, pic: string | null) => mine === run.current && setPics((p) => ({ ...p, [id]: pic }))
    setPics({})
    setState('making')
    setStep('styles')
    const got = await Promise.all(
      STYLES.map(async ({ id }, i) => {
        try {
          if (sample) {
            await new Promise((r) => window.setTimeout(r, 2500 + i * 1100))
            put(id, samplePic(id))
            return true
          }
          const r = await fetch(api('/api/avatar'), { method: 'POST', headers: { 'content-type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ image: photo, style: id }) })
          const j = (await r.json()) as { image?: string }
          const pic = j.image ? await small(j.image) : null
          put(id, pic)
          return !!pic
        } catch {
          put(id, null)
          return false
        }
      }),
    )
    if (mine === run.current) setState(got.some(Boolean) ? 'made' : 'failed')
  }
  const shown: CamState = unset === null ? 'checking' : sample ? (state === 'idle' ? 'ready' : state) : !live ? 'off' : unset ? 'unset' : state === 'idle' ? 'ready' : state
  return {
    state: shown,
    step,
    sample,
    photo,
    pics,
    stream: live ? stream : null,
    open: () => setStep(state === 'making' || state === 'made' ? 'styles' : 'ready'),
    close: () => setStep('closed'),
    retake: () => setStep('ready'),
    count: () => setStep('count'),
    shoot,
    use: () => void use(),
  }
}

// The card over the characters that opens it: the candidate's own camera, small, so it is plainly about them.
export function CameraCard({ cam, onOpen }: { cam: CamAvatars; onOpen: () => void }) {
  const note = cam.state === 'made' ? 'Your drawings are ready' : cam.state === 'making' ? 'Drawing you now' : 'Take a photo, then pick a style'
  return (
    <button
      type="button"
      data-act="avatar-camera"
      data-camera-avatars={cam.state}
      onClick={onOpen}
      className="t-focus group flex items-center gap-3 rounded-xl p-3 text-left ring-1 ring-[var(--tsr-border-subtle)] transition-shadow duration-150 hover:ring-[var(--tsr-border-primary)]"
    >
      <span className="block h-10 w-10 shrink-0 overflow-hidden rounded-lg">
        <Live stream={cam.stream} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="t-l1 text-[var(--tsr-text-primary)]">Draw me from my camera</span>
        <span className="t-p3 text-[var(--tsr-text-body)]">{note}</span>
      </span>
      <Fa name="o-chevron-right" size={12} className="text-[var(--tsr-text-subtle)]" />
    </button>
  )
}

const TITLE: Record<Exclude<CamStep, 'closed'>, string> = { ready: 'Take your photo', count: 'Take your photo', review: 'Use this photo?', styles: 'Pick a style' }
export const PRIVACY = 'Your photo goes to OpenAI to draw your avatar. It is not used to assess you.'

// The camera's view of the avatar pane: it takes the characters' place until it is closed or left. `at`: the
// number on the picture in the count. `onClose` (v338): the pane was opened by a double click, so it can be closed.
export type CameraActs = { back: () => void; shoot: () => void; retake: () => void; use: () => void; pick: (pic: string) => void }
export function CameraView({ cam, at, chosen, acts, onClose, onConfirm }: { cam: CamAvatars; at: number; chosen: string | null; acts: CameraActs; onClose?: () => void; onConfirm?: () => void }) {
  const { step, state, pics, sample } = cam
  if (step === 'closed') return null
  const failed = step === 'styles' && state === 'failed'
  return (
    <div data-camera-step={failed ? 'failed' : step} className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2 px-5 pb-3 pt-5">
        <button type="button" data-act="camera-back" aria-label="Back to the characters" title="Back to the characters" onClick={acts.back} className="t-focus -ml-2 flex h-8 w-8 items-center justify-center rounded-lg text-[var(--tsr-text-body)] transition-colors duration-150 hover:bg-[var(--tsr-bg-muted)]">
          <Fa name="o-chevron-left" size={12} />
        </button>
        <h2 className="t-h5 flex-1 text-[var(--tsr-text-primary)]">{failed ? 'That did not work' : TITLE[step]}</h2>
        {sample && step === 'styles' && <TsrChip color="gray">Sample pictures</TsrChip>}
        {onClose && <PaneClose onClose={onClose} />}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto px-5 pb-5 pt-1">
        {step !== 'styles' && (
          <>
            <div className="relative mx-auto aspect-square shrink-0 overflow-hidden rounded-xl bg-[var(--tsr-bg-elevated)] w-full">
              {step === 'review' && cam.photo ? <img data-camera-photo src={cam.photo} alt="Your photo" draggable={false} className="intro-in h-full w-full object-cover" /> : <Live stream={cam.stream} />}
              {/* Where the face goes: a plain oval, gone once the photo is taken. */}
              {step !== 'review' && <span aria-hidden className="absolute left-1/2 top-[11%] h-[70%] w-[52%] -translate-x-1/2 rounded-[50%] border-2 border-dashed border-white/80" />}
              {step === 'count' && (
                <span key={at} data-camera-count={at} className="intro-in absolute inset-0 flex items-center justify-center bg-black/25 text-[96px] font-medium leading-none text-white">{at}</span>
              )}
            </div>
            <p data-camera-privacy className="t-p3 text-[var(--tsr-text-body)]">
              {PRIVACY}
              {sample && ' This is a sample run: nothing is sent.'}
            </p>
          </>
        )}
        {failed && <p className="t-p2 text-[var(--tsr-text-body)]">We could not draw you this time. Try again, or go back and pick a character.</p>}
        {step === 'styles' && !failed && (
          <ul data-camera-styles className="grid grid-cols-2 content-start gap-3">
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
                    aria-label={`${i + 1}, ${s.name}${pic ? '' : pic === null ? ', could not be drawn' : ', being drawn'}`}
                    onClick={() => pic && acts.pick(pic)}
                    className={`t-focus relative block aspect-[5/4] w-full overflow-hidden rounded-xl bg-[var(--tsr-bg-elevated)] transition-shadow duration-150 ${on ? 'ring-2 ring-[var(--tsr-interactive-primary)] ring-offset-2 ring-offset-[var(--tsr-bg-surface)]' : 'ring-1 ring-[var(--tsr-border-subtle)] enabled:hover:ring-[var(--tsr-border-primary)]'}`}
                  >
                    {pic ? (
                      <img src={pic} alt="" draggable={false} className="intro-in absolute inset-0 h-full w-full object-cover object-[50%_30%]" />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center text-[var(--tsr-text-subtle)]">{pic === null ? <Fa name="o-exclamation-circle" size={20} /> : <Spinner />}</span>
                    )}
                    <span data-avatar-number aria-hidden className="t-l2 absolute left-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-[var(--tsr-bg-surface)] px-1.5 text-[var(--tsr-text-primary)] shadow-sm">{i + 1}</span>
                    <span className={`absolute inset-x-0 bottom-0 px-3 pb-2 pt-6 text-left ${pic ? 'bg-gradient-to-t from-black/60 to-transparent' : ''}`}>
                      <span className={`t-l2 ${pic ? 'text-white' : 'text-[var(--tsr-text-body)]'}`}>{pic === null ? `${s.name}, not drawn` : s.name}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <div className="flex shrink-0 justify-end gap-2 border-t border-[var(--tsr-border-subtle)] px-5 py-4">
        {step === 'ready' || step === 'count' ? (
          <TsrButton key="shoot" type="primary" icon="o-viewfinder-circle" data-act="camera-shoot" disabled={step === 'count'} onClick={acts.shoot}>
            Take photo
          </TsrButton>
        ) : step === 'review' ? (
          <>
            <TsrButton key="retake" data-act="camera-retake" onClick={acts.retake}>Retake</TsrButton>
            <TsrButton type="primary" data-act="camera-use" onClick={acts.use}>Use this</TsrButton>
          </>
        ) : failed ? (
          <TsrButton type="primary" icon="o-arrow-path" data-act="camera-use" onClick={acts.use}>Try again</TsrButton>
        ) : (
          <>
            <TsrButton data-act="camera-retake" onClick={acts.retake}>Retake photo</TsrButton>
            {/* On the call the drawings wait for Confirm, as the characters do (v345). */}
            {onConfirm && <TsrButton type="primary" data-act="camera-confirm" disabled={!chosen} onClick={onConfirm}>Confirm</TsrButton>}
          </>
        )}
      </div>
    </div>
  )
}

const Spinner = () => <span aria-hidden className="block h-5 w-5 animate-spin rounded-full border-2 border-[var(--tsr-border-primary)] border-t-[var(--tsr-interactive-primary)]" />

// The candidate's camera, live and mirrored. With no camera (the sample run only) the sample photo stands in.
function Live({ stream }: { stream: MediaStream | null }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream
  }, [stream])
  if (!stream) return <img src={SAMPLE_PHOTO} alt="" draggable={false} className="h-full w-full object-cover" />
  return <video ref={ref} autoPlay muted playsInline disablePictureInPicture className="h-full w-full object-cover [transform:scaleX(-1)]" />
}
