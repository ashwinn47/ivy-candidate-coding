import type { CSSProperties, ReactNode } from 'react'
import { Fa } from './tessera'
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
// The Page Header's height, and the height of the workspace's top strip (45: a 36 button with 4 above and below, and the hairline);
// the chat's header matches whichever is beside it.
export const PAGE_HEADER = 60
export const WORKSPACE_STRIP = 45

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

// Push Pane Header: 8 left, 4 right, a hairline under it. Title in H5, an optional gray chip 8 after it, actions at
// the right end 4 apart (four at most). The library draws it 44 high; here its height follows the header beside
// it (`height`), so the two hairlines meet in one line, and it eases between heights when the neighbour changes.
export function PushPaneHeader({ title, chip, actions, height = 44, className = '' }: { title: string; chip?: string; actions?: ReactNode; height?: number; className?: string }) {
  return (
    <div className={`flex shrink-0 items-center gap-1 border-b border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] pl-2 pr-1 transition-[height] duration-300 ease-out ${className}`} style={{ height }}>
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className="t-h5 min-w-0 truncate text-[var(--tsr-text-primary)]">{title}</span>
        {chip && <span className="t-l2 inline-flex shrink-0 items-start rounded-2xl bg-[var(--tsr-gray-fill)] px-2 py-0.5 text-[var(--tsr-gray-text)]">{chip}</span>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </div>
  )
}
