import { CompanyLogo } from './Brand'
import { useEffect, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { Fa, TsrIconButton, type FaName, TsrButton } from './tessera'
import { track } from './analytics'
import icLive from './assets/realtime/timer-live.svg'
// The name tag's own microphone glyph is drawn about 5 px tall inside its 20 slot, too small to read. These are the
// microphone glyphs from the lobby design instead, shown white at 14: solid when on, slashed when muted.
import icMicOn from './assets/lobby/microphone-solid.svg'
import icMicOff from './assets/lobby/microphone-lines-slash-regular.svg'

// Tessera Real-Time components, from the Figma file Tessera Real-Time (hDZvTUpnoVwhLDLafSN9GE):
// Video Tile (atoms, node 4:503), its Name Tag (molecules, node 64:145), the Timer (molecules, node 13:440,
// which is the Tessera Candidate Timer/Real Time, Size sm, Type Live-MM:SS), the Page Header (878:411) and the
// Push Pane Header (878:412).

// The avatar on a tile with the camera off grows with the tile: 64 on the S tile (172 high), 96 on the M tile
// (250 high). Tiles smaller than S, which the library does not draw, take 40.
export const avatarSize = (tileHeight: number) => (tileHeight >= 250 ? 96 : tileHeight >= 172 ? 64 : 40)

// Avatar: purple surface, initials in purple primary; H1 on the 96, H2 on the 64.
function Avatar({ size, initials }: { size: number; initials: string }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full bg-[var(--tsr-purple-surface)] text-[var(--tsr-purple-primary)] ${size >= 96 ? 't-h1' : size >= 64 ? 't-h2' : 't-l1 font-semibold'}`} style={{ width: size, height: size }}>
      {initials}
    </span>
  )
}

// Name Tag, Size Medium: 24 high, radius 4, on Zinc 900 at 80%. Icon None is the name alone; Icon Right-One adds
// the 20 icon slot with the microphone after it.
export function NameTag({ name, mic, hand }: { name: string; mic?: 'on' | 'off'; hand?: boolean }) {
  return (
    <span className={`flex h-6 items-center gap-0.5 rounded bg-[rgb(24_24_27/0.8)] py-0.5 pl-1.5 ${mic ? 'pr-1' : 'pr-1.5'}`}>
      <span className="t-l2 whitespace-nowrap text-[var(--tsr-text-on-primary)]">{name}</span>
      {/* A raised hand shows on the tag, as in the Real-Time layouts. */}
      {hand && (
        <span data-hand className="flex h-5 w-5 items-center justify-center text-[var(--tsr-text-on-primary)]" title="Hand raised">
          <Fa name="o-hand-raised" size={14} />
        </span>
      )}
      {mic && (
        <span className="flex h-5 w-5 items-center justify-center" title={mic === 'on' ? 'Microphone on' : 'Muted'}>
          <img src={mic === 'on' ? icMicOn : icMicOff} alt="" width={14} height={14} className="brightness-0 invert" />
        </span>
      )}
    </span>
  )
}

// Video Tile. Radius 8, 1 border-subtle; the speech indicator is a 2 interactive-link border while the person
// speaks. Camera on: the picture fills the tile. Camera off: bg-muted with the avatar (initials, or a picture
// passed as `avatar`) in the middle. The name tag sits 8 from the bottom left corner.
// The border is drawn over the picture as an inset ring, so the picture does not shift when the ring thickens.
export function VideoTile({
  on,
  speaking,
  name,
  mic,
  hand,
  initials = '',
  avatar,
  avatarPx = 64,
  bare,
  className = '',
  style,
  children,
  ...rest
}: {
  // Camera on: `children` is the picture. Off: the avatar shows.
  on: boolean
  speaking?: boolean
  name?: string
  mic?: 'on' | 'off'
  hand?: boolean
  initials?: string
  avatar?: ReactNode
  avatarPx?: number
  // No border and no name tag: for the moment a tile is travelling into another shape.
  bare?: boolean
  className?: string
  style?: CSSProperties
  children?: ReactNode
} & Record<`data-${string}`, string | undefined>) {
  return (
    <div className={`overflow-hidden rounded-lg bg-[var(--tsr-bg-muted)] ${className.includes('fixed') || className.includes('absolute') ? '' : 'relative'} ${className}`} style={style} {...rest}>
      {on ? children : <span className="absolute inset-0 flex items-center justify-center">{avatar ?? <Avatar size={avatarPx} initials={initials} />}</span>}
      <span aria-hidden className={`pointer-events-none absolute inset-0 rounded-[inherit] transition-[box-shadow,opacity] duration-200 ${bare ? 'opacity-0' : 'opacity-100'}`} style={{ boxShadow: speaking ? 'inset 0 0 0 2px var(--tsr-interactive-link)' : 'inset 0 0 0 1px var(--tsr-border-subtle)' }} />
      {name && (
        <span className={`absolute bottom-2 left-2 transition-opacity duration-150 ${bare ? 'opacity-0' : 'opacity-100'}`}>
          <NameTag name={name} mic={mic} hand={hand} />
        </span>
      )}
    </div>
  )
}

// Timer, Live MM:SS, size sm: the live glyph (18), then the time in P1, 12 apart, 4 around.
export function LiveTimer({ time, label }: { time: string; label: string }) {
  return (
    <span role="timer" aria-label={label} title={label} className="flex items-center gap-3 p-1">
      <img src={icLive} alt="" width={18} height={18} className="shrink-0" />
      <span className="t-p1 tabular text-[var(--tsr-text-primary)]">{time}</span>
    </span>
  )
}

// Page Header: bg-surface with a hairline under it, 16 left, 12 right, 12 top and bottom (60 high with a 36 row).
// The live timer comes first, then the session title in H4, 24 apart; the title cuts off with an ellipsis.
// Actions sit at the right end (four at most).
// The Page Header's height, and the height of the workspace's top strip (53: a 36 button with 8 above and below, and the hairline);
// the chat's header matches whichever is beside it.
export const PAGE_HEADER = 60
// 53 since v285 (Aswin: "increase the height of these headers in a way that it adds 8px padding to the run test and
// submit button"): a 36 button, 8 above and under, and the strip's 1 hairline.
export const WORKSPACE_STRIP = 53

export function PageHeader({ timer, title, actions, className = '', style }: { timer?: ReactNode; title: string; actions?: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <header className={`flex h-15 shrink-0 items-center gap-2 border-b border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] py-3 pl-4 pr-3 ${className}`} style={style}>
      <div className="flex min-w-0 flex-1 items-center gap-6">
        {timer}
        <h1 className="t-h4 min-w-0 flex-1 truncate text-[var(--tsr-text-primary)]" title={title}>
          {title}
        </h1>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
    </header>
  )
}

// The session's top bar: the top bar of the existing candidate experience (Figma: V8 | Test Taker Experience,
// Top Nav, State With timer, Device Web), which Aswin gave as a picture and asked for in place of the bar this
// app had. 64 high, 24 at the sides (the file has 60 on a wide window; Aswin asked for 24), a hairline under it. The logo at the left, the
// timer in the middle, and at the right what the candidate can do. There the right has the language menu and
// "Chat with Alvy"; here both are left out and the session's one action, Leave, is at the end, with the
// candidate's own picture and its controls (`media`) before it while there is no chat to hold them.
// It is the same bar on the opening call and over the workspace.
export const SESSION_BAR = 64
export function SessionBar({ timer, media, actions, className = '', ...rest }: { timer?: ReactNode; media?: ReactNode; actions?: ReactNode; className?: string; inert?: boolean }) {
  return (
    <header data-session-bar className={`grid shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 border-b border-[var(--tsr-border-subtle)] px-6 py-2 ${className}`} style={{ height: SESSION_BAR }} {...rest}>
      <div data-bar-logo className="flex min-w-0 items-center justify-self-start">
        <CompanyLogo size={32} />
      </div>
      <div className="flex items-center justify-self-center">{timer}</div>
      <div className="flex min-w-0 max-w-full items-center gap-3 justify-self-end">
        {media}
        {actions}
      </div>
    </header>
  )
}

// Leave, the bar's one action, on every page of the flow from the landing page to the workspace.
export function LeaveButton({ onClick }: { onClick: () => void }) {
  return (
    <span data-leave className="flex">
      <TsrButton type="primary-destructive" icon="o-phone-down" onClick={onClick}>
        Leave
      </TsrButton>
    </span>
  )
}

// The candidate's own picture and its controls, as one strip: a small picture (64 by 36), then settings. It is
// in the top bar, before Leave, for the whole session. No microphone (it is always on) and no camera button (it
// is on the tile in the corner: Aswin, "no need to show camera icon in collapsed view").
// Pointing at the small picture (or reaching it with the keyboard) shows it large under the bar, for as long as
// the pointer is on it. Pressing it takes the picture, with its controls and its notices, out of the bar and
// keeps them in the corner of the window as a tile of their own (`SelfCard`); the bar then shows nothing of it
// (Aswin, of the mark it used to hold: "no need to show this"), and the button on the tile puts it all back.
// `notice` is what the session has to say about the picture or the sound, beside the controls: a camera that is
// off, a microphone that is muted while an answer is waited for, and later what integrity checks find.
export type CallNotice = { tone: 'warning' | 'error'; icon: FaName; text: string }

// Whether the picture is kept in the corner. One choice for the session: made on Ivy's screen, it holds beside
// the workspace.
let pinnedSelf = false
const pinSubs = new Set<() => void>()
export const pinSelf = (v: boolean) => ((pinnedSelf = v), pinSubs.forEach((f) => f()))
export const useSelfPinned = () => useSyncExternalStore((f) => (pinSubs.add(f), () => void pinSubs.delete(f)), () => pinnedSelf)

// `recording`: the session is being recorded, said by a red mark on the picture that is being recorded.
// `pinnable` false: a room with no column to keep the picture in (the conversation version): it stays in the bar.
// `up` (Coding 3, v277): the strip is at the foot of a column, so the larger picture opens above it, to the right.
export function SelfView({ thumb, preview, controls, notice, recording, pinnable = true, up = false, label, className = '' }: { thumb: ReactNode; preview: ReactNode; controls?: ReactNode; notice?: CallNotice | null; recording?: boolean; pinnable?: boolean; up?: boolean; label?: ReactNode; className?: string }) {
  const pinned = useSelfPinned() && pinnable
  const [peek, setPeek] = useState(false)
  useEffect(() => {
    if (!peek) return
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setPeek(false)
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [peek])
  // In the corner, it is all on the tile there: the bar keeps nothing of it.
  if (pinned) return null
  return (
    <div data-self-view={notice ? notice.tone : 'calm'} data-spot="call" className={`relative flex min-w-0 items-center gap-1 ${className}`}>
      <button
        type="button"
        data-act="self-view"
        title={pinnable ? 'Keep your camera in the corner' : 'Your camera'}
        onMouseEnter={() => setPeek(true)}
        onMouseLeave={() => setPeek(false)}
        onFocus={() => setPeek(true)}
        onBlur={() => setPeek(false)}
        onClick={() => (pinnable ? (setPeek(false), track('Camera Kept In Corner', { by: 'bar' }), pinSelf(true)) : setPeek((v) => !v))}
        className="t-focus-gray relative flex shrink-0 rounded-md"
      >
        {recording && <span data-recording role="img" aria-label="Recording" title="Recording" className="pointer-events-none absolute left-1 top-1 z-10 h-2 w-2 rounded-full bg-[var(--tsr-destructive-primary)] ring-2 ring-[var(--tsr-bg-surface)]" />}
        {thumb}
      </button>
      {label}
      {controls && (
        <div data-call-controls data-spot="controls" className="flex shrink-0 items-center gap-1">
          {controls}
        </div>
      )}
      {notice && (
        <p data-self-notice role="status" className={`order-first mr-1 flex min-w-0 items-center gap-1.5 t-p3 ${notice.tone === 'error' ? 'text-[var(--tsr-error-strong)]' : 'text-[var(--tsr-warning-strong)]'}`}>
          <Fa name={notice.icon} size={13} className="shrink-0" />
          <span className="min-w-0 truncate text-[var(--tsr-text-primary)]">{notice.text}</span>
        </p>
      )}
      {peek && (
        <div data-self-preview role="tooltip" className={`tsr-tip pointer-events-none absolute z-50 w-[300px] rounded-xl border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] p-2 shadow-lg ${up ? 'left-0 bottom-[calc(100%+8px)]' : 'right-0 top-[calc(100%+8px)]'}`}>
          {preview}
        </div>
      )}
    </div>
  )
}

// The picture kept in the corner: a tile of its own with its controls under it, the card it was before it went
// into the bar. 12 in from the edges of its column, 8 round the picture, which comes out at Tessera's S tile (284
// by 172) in a 328 column; under it a row shaped like the Dock (52 high, 8 around) with microphone, camera and
// settings, and at its end the button that puts it all back in the bar. A notice lies over the top of the
// picture, so nothing moves when it comes.
// `recording`: the red mark of the bar's picture comes with it to the tile.
export function SelfCard({ children, controls, notice, recording }: { children: ReactNode; controls?: ReactNode; notice?: CallNotice | null; recording?: boolean }) {
  return (
    <div data-self-card={notice ? notice.tone : 'calm'} className={`m-3 overflow-hidden rounded-xl border bg-[var(--tsr-bg-surface)] shadow-sm transition-colors duration-200 ${notice ? (notice.tone === 'error' ? 'border-[var(--tsr-error-strong)]' : 'border-[var(--tsr-warning-strong)]') : 'border-[var(--tsr-border-subtle)]'}`}>
      <div className="relative p-2 pb-0">
        {recording && <span data-recording role="img" aria-label="Recording" title="Recording" className="pointer-events-none absolute left-4 top-4 z-10 h-2 w-2 rounded-full bg-[var(--tsr-destructive-primary)] ring-2 ring-[var(--tsr-bg-surface)]" />}
        {children}
        {notice && (
          <p data-self-notice role="status" className={`absolute inset-x-4 top-4 flex items-center gap-2 rounded-lg px-2 py-1.5 t-p3 shadow-sm ${notice.tone === 'error' ? 'bg-[var(--tsr-error-surface)] text-[var(--tsr-error-strong)]' : 'bg-[var(--tsr-warning-surface)] text-[var(--tsr-warning-strong)]'}`}>
            <Fa name={notice.icon} size={13} className="shrink-0" />
            <span className="min-w-0 text-[var(--tsr-text-primary)]">{notice.text}</span>
          </p>
        )}
      </div>
      <div data-call-controls data-spot="controls" className="flex h-13 items-center justify-between gap-1 p-2">
        <div className="flex items-center gap-1">{controls}</div>
        <span data-act="self-unpin" className="flex">
          <TsrIconButton icon="o-arrows-pointing-in" title="Put your camera back" onClick={() => (track('Camera Put Back In Bar', { by: 'tile' }), pinSelf(false))} />
        </span>
      </div>
    </div>
  )
}

// Push Pane Header: 8 left, 4 right, a hairline under it. Title in H5, an optional gray chip 8 after it, actions at
// the right end 4 apart (four at most). The library draws it 44 high; here its height follows the header beside
// it (`height`), so the two hairlines meet in one line, and it eases between heights when the neighbour changes.
export function PushPaneHeader({ title, icon, chip, actions, height = 44, quiet = false, className = '' }: { title: string; icon?: ReactNode; chip?: string; actions?: ReactNode; height?: number; quiet?: boolean; className?: string }) {
  // `quiet`: the pane is not in yet. Its title and its hairline are held back; its actions are there.
  return (
    <div className={`flex shrink-0 items-center gap-1 border-b bg-[var(--tsr-bg-surface)] pl-3 pr-1 transition-[height,border-color] duration-300 ease-out ${quiet ? 'border-transparent' : 'border-[var(--tsr-border-subtle)]'} ${className}`} style={{ height }}>
      <div data-pane-title className={`flex min-w-0 flex-1 items-center gap-2 transition-opacity duration-300 ${quiet ? 'invisible opacity-0' : ''}`}>
        {icon}
        <span className="t-h5 min-w-0 truncate text-[var(--tsr-text-primary)]">{title}</span>
        {chip && <span className="t-l2 inline-flex shrink-0 items-start rounded-2xl bg-[var(--tsr-gray-fill)] px-2 py-0.5 text-[var(--tsr-gray-text)]">{chip}</span>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </div>
  )
}
