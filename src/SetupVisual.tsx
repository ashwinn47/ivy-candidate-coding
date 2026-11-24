import type { ReactNode } from 'react'
import { Fa, type FaName } from './tessera'

// What the split set-up shows in its frame, one picture per step. Each is alive in its own way and shows the
// real thing where there is one: the notes ripple out of the speaker as they play, the candidate's own voice
// draws a waveform as they speak, and the camera's frame waits with a figure in it until their picture arrives.
// The frame is the same size for all of them, on a soft field in Ivy's colours.

export function VisualFrame({ children, ...rest }: { children: ReactNode } & Record<`data-${string}`, string | undefined>) {
  return (
    <div data-setup-frame className="setup-stage relative flex aspect-[16/10] w-full flex-col items-center justify-center gap-6 overflow-hidden rounded-lg border border-[var(--tsr-border-subtle)]" {...rest}>
      {children}
    </div>
  )
}

// A device as a round sign: white on the field, with a small mark on its corner when it is done or missing.
function Disc({ icon, size = 72, tone = 'idle', badge }: { icon: FaName; size?: number; tone?: 'idle' | 'live' | 'done'; badge?: FaName }) {
  return (
    <span className={`relative z-10 flex shrink-0 items-center justify-center rounded-full border bg-[var(--tsr-bg-surface)] shadow-sm transition-colors duration-200 ${tone === 'done' ? 'border-[var(--tsr-success-strong)] text-[var(--tsr-success-strong)]' : tone === 'live' ? 'border-[var(--tsr-border-accent-subtle)] text-[var(--tsr-interactive-link)]' : 'border-[var(--tsr-border-subtle)] text-[var(--tsr-text-body)]'}`} style={{ width: size, height: size }}>
      <Fa name={icon} size={Math.round(size * 0.4)} />
      {badge && (
        <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--tsr-success-strong)] text-[var(--tsr-text-on-primary)] ring-2 ring-[var(--tsr-bg-surface)]">
          <Fa name={badge} size={12} />
        </span>
      )}
    </span>
  )
}

// What is coming: the three checks as stops on a line. `done` is how many are behind the candidate, `now` the
// one in hand (-1 before the start). The line fills as far as they have got.
export function ComingVisual({ done, now }: { done: number; now: number }) {
  const stops: [FaName, string][] = [
    ['o-speaker-wave', 'Sound'],
    ['o-microphone', 'Microphone'],
    ['o-video-camera', 'Camera'],
  ]
  return (
    <VisualFrame data-visual="coming">
      <div className="relative flex items-start gap-12">
        {/* The line behind the stops, and how much of it is done. */}
        <span className="absolute left-9 right-9 top-8 h-0.5 -translate-y-1/2 bg-[var(--tsr-border-primary)]" />
        <span className="absolute left-9 top-8 h-0.5 -translate-y-1/2 bg-[var(--tsr-success-strong)] transition-[width] duration-300" style={{ width: `calc((100% - 72px) * ${Math.min(done, 2) / 2})` }} />
        {stops.map(([icon, label], i) => (
          <span key={label} className={`setup-stop flex w-[72px] flex-col items-center gap-2 ${now < 0 ? 'is-waiting' : ''}`} style={{ animationDelay: `${i * 0.5}s` }}>
            <Disc icon={icon} size={64} tone={i < done ? 'done' : i === now ? 'live' : 'idle'} badge={i < done ? 'o-check' : undefined} />
            <span className={`t-p3 ${i === now ? 'font-medium text-[var(--tsr-text-primary)]' : 'text-[var(--tsr-text-body)]'}`}>{label}</span>
          </span>
        ))}
      </div>
    </VisualFrame>
  )
}

// Sound: rings go out from the speaker and the bars under it move while the two notes play.
export function SoundVisual({ playing }: { playing: boolean }) {
  return (
    <VisualFrame data-visual="sound" data-playing={playing ? 'yes' : 'no'}>
      <span className="relative flex items-center justify-center">
        {[0, 1, 2].map((i) => (
          <span key={i} className={`setup-ring absolute h-[72px] w-[72px] rounded-full border-2 border-[var(--tsr-interactive-link)] ${playing ? 'is-on' : ''}`} style={{ animationDelay: `${i * 0.35}s` }} />
        ))}
        <Disc icon="o-speaker-wave" tone={playing ? 'live' : 'idle'} />
      </span>
      <span className={`setup-eq flex h-10 items-center gap-1 ${playing ? 'is-on' : ''}`}>
        {Array.from({ length: 32 }, (_, i) => (
          <span key={i} style={{ animationDelay: `${((i * 7) % 11) / 14}s`, animationDuration: `${0.55 + ((i * 5) % 7) / 14}s` }} />
        ))}
      </span>
    </VisualFrame>
  )
}

// Microphone: the candidate's own voice. A glow behind the microphone grows with how loud they are, and the last
// few seconds of it are drawn as a waveform. `wave` holds the recent levels, each 0 to 1, oldest first.
export function MicVisual({ state, level, wave }: { state: 'ask' | 'none' | 'listen' | 'heard'; level: number; wave: number[] }) {
  const live = state === 'listen'
  const bars = [...Array.from({ length: Math.max(0, 48 - wave.length) }, () => 0), ...wave.slice(-48)]
  return (
    <VisualFrame data-visual="mic" data-level={String(Math.round(level * 23))}>
      <span className="relative flex items-center justify-center">
        <span className="absolute h-[72px] w-[72px] rounded-full bg-[var(--tsr-bg-accent-elevated)] transition-transform duration-150 ease-out" style={{ transform: `scale(${live ? 1 + level * 1.1 : 1})`, opacity: live ? 0.9 : 0 }} />
        <Disc icon={state === 'none' ? 'o-microphone-slash' : 'o-microphone'} tone={state === 'heard' ? 'done' : live && level > 0.15 ? 'live' : 'idle'} badge={state === 'heard' ? 'o-check' : undefined} />
      </span>
      <span aria-hidden className="flex h-14 items-center gap-[3px]">
        {bars.map((v, i) => (
          <span key={i} className={`w-[5px] rounded-full transition-[height,background-color] duration-100 ${state === 'heard' ? 'bg-[var(--tsr-success-strong)]' : v > 0.1 ? 'bg-[var(--tsr-interactive-link)]' : 'bg-[var(--tsr-border-primary)]'}`} style={{ height: 4 + Math.round(v * 52) }} />
        ))}
      </span>
    </VisualFrame>
  )
}

// Camera, before there is a picture: the frame the picture will fill, with its corners marked and a figure
// standing in for the candidate.
export function CameraVisual({ state }: { state: 'ask' | 'none' }) {
  const corner = 'absolute h-6 w-6 border-[var(--tsr-interactive-link)]'
  return (
    <VisualFrame data-visual="camera">
      <span className={`${corner} left-5 top-5 rounded-tl-lg border-l-2 border-t-2`} />
      <span className={`${corner} right-5 top-5 rounded-tr-lg border-r-2 border-t-2`} />
      <span className={`${corner} bottom-5 left-5 rounded-bl-lg border-b-2 border-l-2`} />
      <span className={`${corner} bottom-5 right-5 rounded-br-lg border-b-2 border-r-2`} />
      {/* A head and shoulders, where the candidate will be. */}
      <span className="setup-figure absolute bottom-0 flex flex-col items-center">
        <span className="h-16 w-16 rounded-full bg-[var(--tsr-bg-elevated)]" />
        <span className="mt-2 h-20 w-40 rounded-t-full bg-[var(--tsr-bg-elevated)]" />
      </span>
      {/* No camera found: the sign says so, over the figure. */}
      {state === 'none' && <Disc icon="o-video-camera-slash" size={56} />}
    </VisualFrame>
  )
}
