import type { ReactNode } from 'react'
import { CompanyMark } from './Brand'
import { natural } from './natural'
import { Fa, TsrButton, type FaName } from './tessera'
import { IvyOrb, ORB_SMALL } from './alt/IvyOrb'
import { CANDIDATE, COMPANY, ROLE } from './task'
import { AvatarArt, type AvatarId, type AvatarOption } from './YouAvatars'
import { askChange, useAgentName } from './ivys'
import { PaneClose } from './IvyChoice'

// The opening call, built up on screen as Ivy talks (v254, Mani on 1 Dec: "put some visualization in front of
// them ... this is who we are ... take the candidate's photo, make it stylised ... icebreaker ... I have your CV
// with me ... use that input to dynamically change your questions"). Without it the call was an orb and a line, and
// candidates took it for a wizard of fixed prompts rather than someone live. Each card comes in with a short rise
// and fade (300 ms); nothing in it moves after that.

// A card of the intro: one at a time under Ivy's line, keyed so a new one plays its entrance.
export function IntroCard({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div key={id} data-intro={id} className="intro-in w-full rounded-xl border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] p-5 text-left">
      {children}
    </div>
  )
}

// Who they are talking to and what the session holds.
export function IntroCompany({ minutes }: { minutes: number }) {
  const rows: [FaName, string, string][] = [
    ['o-chat-bubble-left-right', 'Getting to know you', 'Three short questions'],
    ['o-code-bracket', 'The project', 'Three tasks in a small React app'],
    ['o-check-circle', 'Wrapping up', 'A few questions about your work'],
  ]
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <CompanyMark size={40} />
        <div className="flex flex-col">
          <span className="t-h5 text-[var(--tsr-text-primary)]">{COMPANY}</span>
          <span className="t-p3 text-[var(--tsr-text-body)]">
            {ROLE} · {minutes} minutes
          </span>
        </div>
      </div>
      <ol className="flex flex-col gap-2">
        {rows.map(([icon, title, text], i) => (
          <li key={title} className="intro-in flex items-center gap-3" style={{ animationDelay: `${150 + i * 150}ms` }}>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--tsr-bg-muted)] text-[var(--tsr-text-body)]">
              <Fa name={icon} size={14} />
            </span>
            <span className="flex flex-col">
              <span className="t-l2 text-[var(--tsr-text-primary)]">{title}</span>
              <span className="t-p3 text-[var(--tsr-text-body)]">{text}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

// Ivy and the candidate side by side: her, and the avatar they chose for themselves (v267; until v266 it was always
// a stylised picture made from their camera).
export function IntroYou({ you, picture }: { you: AvatarId; picture: string | null }) {
  return (
    <div className="flex items-center justify-center gap-8">
      <figure className="flex flex-col items-center gap-2">
        <IvyOrb turn="ivy" speaking={false} size={ORB_SMALL} />
        <figcaption className="t-l2 text-[var(--tsr-text-primary)]">{useAgentName()}</figcaption>
      </figure>
      <Fa name="o-arrows-right-left" size={16} className="text-[var(--tsr-text-subtle)]" />
      <figure className="flex flex-col items-center gap-2">
        <span data-you-avatar={you} data-change="you" title="Double-click to change your avatar" onDoubleClick={() => askChange('you')} className="intro-in flex h-[110px] w-[110px] cursor-pointer items-center justify-center overflow-hidden rounded-full border-[3px] border-[#a5b4fc]">
          <AvatarArt id={you} photo={picture} />
        </span>
        <figcaption className="t-l2 text-[var(--tsr-text-primary)]">You</figcaption>
      </figure>
    </div>
  )
}

// The push pane of avatars (v267): Ivy asks the candidate to choose one for themselves; the pane comes in from the
// right and pushes the call over (it does not cover it), a card per avatar, two to a row. A card is pressed, or its
// name (or place) said. The chosen one is marked.
// v322 (UX-1356 item 5): `camera`, the block that makes an avatar from the candidate's camera, over the characters;
// `view` (v337): the camera's steps, in place of all of it while they are open. `onClose` (v338): opened by a double
// click to change it, so it can be closed. `onConfirm` (v345, Aswin: "add confirm in this tab"): on the call, where
// the pane waits for an answer, a press only rings a card and Confirm takes it.
export function AvatarPane({ options, chosen, onPick, camera, view, onClose, onConfirm }: { options: AvatarOption[]; chosen: AvatarId | null; onPick: (a: AvatarOption) => void; camera?: ReactNode; view?: ReactNode; onClose?: () => void; onConfirm?: () => void }) {
  if (view) return <div data-avatar-pane className="flex min-h-0 flex-1 flex-col">{view}</div>
  return (
    <div data-avatar-pane className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-start gap-2 px-5 pb-3 pt-5">
        <div className="min-w-0 flex-1">
          <h2 className="t-h5 text-[var(--tsr-text-primary)]">{onClose ? 'Change your avatar' : 'Choose your avatar'}</h2>
          <p className="t-p3 mt-1 text-[var(--tsr-text-body)]">{onClose ? 'Click one.' : 'Say its number, or click one.'}</p>
        </div>
        {onClose && <PaneClose onClose={onClose} />}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto px-5 pb-5 pt-1">
      {camera}
      {camera && <h3 className="t-l2 -mb-1 text-[var(--tsr-text-body)]">Characters</h3>}
      <ul className="grid grid-cols-2 content-start gap-3">
        {options.map((a, i) => {
          const on = chosen === a.id
          return (
            <li key={a.id} className="intro-in" style={{ animationDelay: `${i * 60}ms` }}>
              <button
                type="button"
                data-act={`avatar-${a.id}`}
                aria-pressed={on}
                aria-label={`${i + 1}, ${a.name}`}
                onClick={() => onPick(a)}
                className={`t-focus group relative block aspect-[5/4] w-full overflow-hidden rounded-xl transition-shadow duration-150 ${on ? 'ring-2 ring-[var(--tsr-interactive-primary)] ring-offset-2 ring-offset-[var(--tsr-bg-surface)]' : 'ring-1 ring-[var(--tsr-border-subtle)] hover:ring-[var(--tsr-border-primary)]'}`}
              >
                {/* v301 (Aswin: "fill the character image in the card but hide the gemini icon"): the picture fills
                    the card, cut short of the corner mark; the name sits on its foot. */}
                <img src={`/avatars/card/${a.id}.jpg`} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]" />
                {/* v332 (Aswin: "number the characters ... ask the candidate to say a number or click"): each card's
                    number, top left, to say instead of the name. */}
                <span data-avatar-number aria-hidden className="t-l2 absolute left-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-[var(--tsr-bg-surface)] px-1.5 text-[var(--tsr-text-primary)] shadow-sm">{i + 1}</span>
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-3 pb-2 pt-6 text-left">
                  <span className="t-l2 text-white">{a.name}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      </div>
      {onConfirm && (
        <div className="flex shrink-0 justify-end border-t border-[var(--tsr-border-subtle)] px-5 py-4">
          <TsrButton type="primary" data-act="avatar-confirm" disabled={!chosen} onClick={onConfirm}>Confirm</TsrButton>
        </div>
      )}
    </div>
  )
}

// The icebreakers' questions. Since v260 they are only asked, not listed on screen; IntroQuestions (the list and
// the CV card) is kept for the stories but no longer shown in the call.
export const ICEBREAKERS = [
  { ask: 'First, what do you work with day to day? Which languages and frameworks?', demo: 'Mostly React and TypeScript, with Vite, and Testing Library for the tests.' },
  { ask: `I have your CV here. Tell me about the project on it you are proudest of.`, demo: 'The booking flow I rebuilt for a travel product. I split it into small components and moved its tests to Testing Library, and the drop-off went down.' },
  { ask: 'And what would you say is your strongest skill for this role?', demo: 'Breaking a screen into components that are easy to test, and keeping it accessible.' },
]
export function IntroQuestions({ at, cv }: { at: number; cv: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-1.5">
        {ICEBREAKERS.map((q, i) => (
          <li key={i} data-icebreaker={i < at ? 'done' : i === at ? 'now' : 'next'} className={`flex items-start gap-2.5 rounded-lg px-2 py-1.5 ${i === at ? 'bg-[var(--tsr-bg-muted)]' : ''}`}>
            <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${i < at ? 'border-[var(--tsr-success-strong)] bg-[var(--tsr-success-strong)] text-[var(--tsr-text-on-primary)]' : i === at ? 'border-[var(--tsr-interactive-primary)] text-[var(--tsr-interactive-primary)]' : 'border-[var(--tsr-border-primary)] text-[var(--tsr-text-subtle)]'}`}>
              {i < at ? <Fa name="o-check" size={11} /> : <span className="t-l3">{i + 1}</span>}
            </span>
            <span className={`t-p2 ${i === at ? 'text-[var(--tsr-text-primary)]' : 'text-[var(--tsr-text-body)]'}`}>{natural(q.ask.replace(/^(First|And), /, '').replace(/^./, (c) => c.toUpperCase()))}</span>
          </li>
        ))}
      </ol>
      {cv && (
        <div data-intro-cv className="intro-in flex gap-3 rounded-lg border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-muted)] p-3">
          <Fa name="o-document-text" size={16} className="mt-0.5 text-[var(--tsr-text-body)]" />
          <div className="flex min-w-0 flex-col gap-0.5 t-p3 text-[var(--tsr-text-body)]">
            <span className="t-l2 text-[var(--tsr-text-primary)]">{CANDIDATE.name} · Front-end developer, 4 years</span>
            <span>Travelly · Rebuilt the booking flow in React; tests moved to Testing Library</span>
            <span>Shopkit · Design system components, Storybook, accessibility fixes</span>
          </div>
        </div>
      )}
    </div>
  )
}

// What the answers set: the full set with the stretch task, or a focus on the three tasks.
export type Track = 'full' | 'focus'
export function trackFrom(answers: string[]): Track {
  const all = answers.join(' ').toLowerCase()
  const signs = [/typescript/, /\btest/, /performance|profil/, /architect|design system/, /accessib/, /\b([4-9]|1\d) years|four|five|six/, /component/]
  return signs.filter((r) => r.test(all)).length >= 3 ? 'full' : 'focus'
}
export function IntroTrack({ track }: { track: Track }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--tsr-bg-accent)] text-[var(--tsr-interactive-link)]">
        <Fa name={track === 'full' ? 'o-sparkles' : 'o-flag'} size={16} />
      </span>
      <div className="flex flex-col gap-0.5">
        <span className="t-l1 text-[var(--tsr-text-primary)]">{track === 'full' ? 'The full set' : 'Focused on the essentials'}</span>
        <span className="t-p2 text-[var(--tsr-text-body)]">{track === 'full' ? 'Tasks 1 to 3, then task 4 as a stretch if you have time.' : 'Tasks 1 to 3. Task 4 is there only if you have time left.'}</span>
      </div>
    </div>
  )
}

// A stylised picture of the candidate from their camera: one frame, the middle of it, in soft flat colour with dark
// outlines, like a drawn portrait. Made in the page; nothing is sent anywhere. Null without a picture.
export async function stylise(stream: MediaStream | null): Promise<string | null> {
  if (!stream || !stream.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled)) return null
  const v = document.createElement('video')
  v.muted = true
  v.playsInline = true
  v.srcObject = stream
  try {
    await v.play()
  } catch {
    return null
  }
  await new Promise((r) => window.setTimeout(r, 250))
  const W = v.videoWidth
  const H = v.videoHeight
  if (!W || !H) return null
  const S = 220
  const side = Math.min(W, H) * 0.8
  const c = document.createElement('canvas')
  c.width = c.height = S
  const g = c.getContext('2d', { willReadFrequently: true })
  if (!g) return null
  // Soft: drawn small, then up, so the skin and the background go smooth.
  const small = document.createElement('canvas')
  small.width = small.height = 72
  small.getContext('2d')!.drawImage(v, (W - side) / 2, (H - side) / 2.4, side, side, 0, 0, 72, 72)
  g.imageSmoothingQuality = 'high'
  g.drawImage(small, 0, 0, S, S)
  v.pause()
  v.srcObject = null
  const img = g.getImageData(0, 0, S, S)
  const d = img.data
  const lum = new Float32Array(S * S)
  for (let i = 0; i < S * S; i++) lum[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]
  // Flat: each channel held to six levels, colour lifted a little.
  for (let i = 0; i < S * S; i++) {
    for (let k = 0; k < 3; k++) {
      const x = d[i * 4 + k]
      const lifted = lum[i] + (x - lum[i]) * 1.25
      d[i * 4 + k] = Math.max(0, Math.min(255, Math.round(lifted / 51) * 51))
    }
  }
  // Outlined: where the light changes sharply, a dark line.
  for (let y = 1; y < S - 1; y++)
    for (let x = 1; x < S - 1; x++) {
      const i = y * S + x
      const gx = lum[i + 1] - lum[i - 1]
      const gy = lum[i + S] - lum[i - S]
      if (Math.hypot(gx, gy) > 26) {
        d[i * 4] *= 0.35
        d[i * 4 + 1] *= 0.35
        d[i * 4 + 2] *= 0.4
      }
    }
  g.putImageData(img, 0, 0)
  return c.toDataURL('image/png')
}
