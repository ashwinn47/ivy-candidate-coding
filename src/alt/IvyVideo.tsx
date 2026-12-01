import { useEffect, useRef, useSyncExternalStore } from 'react'
import { onTavus, tavusStream } from '../tavus'
import { OrbBall, type OrbTurn } from './IvyOrb'

// Ivy as a live Tavus video (v255), in the orb's box at the orb's sizes, so she shows wherever the orb did. Her voice
// plays elsewhere (one audio element for the call), so the picture here is silent.
// v257 ("center the face in the circle and add pulsating orb in the background"): the orb is behind her, pulsing as
// it always does (with her voice while she speaks, with the candidate's microphone while she listens, in the turn's
// colours), and her face sits in a disc in front of it, the head in the middle: the picture is zoomed 1.3 times and
// moved down 11% of its height, since in Tavus's frame her head is centred at about 39% from the top. Before her
// picture arrives the orb shows alone.
type Props = { turn: OrbTurn; speaking: boolean; size: number; level?: number; nod?: number; pulse?: boolean }
export function IvyVideo(p: Props) {
  const stream = useSyncExternalStore(onTavus, tavusStream)
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current
    if (v && stream && v.srcObject !== stream) v.srcObject = stream
  })
  const small = p.pulse ?? p.size <= 40
  const face = Math.round(p.size * (small ? 0.66 : 0.74))
  const live = !!stream?.getVideoTracks().length
  return (
    <span data-ivy-video={live ? p.turn : 'waiting'} className="relative flex shrink-0 items-center justify-center">
      <OrbBall {...p} />
      {live && (
        <span className="intro-in absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full bg-[var(--tsr-bg-muted)]" style={{ width: face, height: face }}>
          <video ref={ref} autoPlay muted playsInline aria-label={p.turn === 'ivy' ? 'Ivy is speaking' : p.turn === 'you' ? 'Ivy is listening' : 'Done'} className="h-full w-full object-cover" style={{ transform: 'scale(1.3) translateY(11%)' }} />
        </span>
      )}
    </span>
  )
}
