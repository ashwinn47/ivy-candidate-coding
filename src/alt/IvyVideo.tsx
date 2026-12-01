import { useEffect, useRef, useSyncExternalStore } from 'react'
import { onTavus, tavusStream } from '../tavus'
import { IvyAvatar } from './IvyAvatar'
import type { OrbTurn } from './IvyOrb'

// Ivy as a live Tavus video (v255), in the orb's box at the orb's sizes, so she shows wherever the orb did: her face
// in a disc, the ring tinted by whose turn it is (warm while she speaks, blue while she listens, green at the end).
// Her voice plays elsewhere (one audio element for the call), so the picture here is silent. Until her picture
// arrives (a few seconds after the call starts), or if it never does, her drawn avatar stands in.
const RING: Record<OrbTurn, string> = { ivy: '#fdba8c', you: '#a5b4fc', done: '#86efac' }
export function IvyVideo(p: { turn: OrbTurn; speaking: boolean; size: number; level?: number; nod?: number; pulse?: boolean }) {
  const stream = useSyncExternalStore(onTavus, tavusStream)
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current
    if (v && stream && v.srcObject !== stream) v.srcObject = stream
  })
  const small = p.pulse ?? p.size <= 40
  const box = p.size * (small ? 1.35 : 1.1)
  if (!stream?.getVideoTracks().length) return <IvyAvatar {...p} />
  return (
    <span data-ivy-video={p.turn} className="relative flex shrink-0 items-center justify-center" style={{ width: box, height: box }}>
      <span className="relative overflow-hidden rounded-full bg-[var(--tsr-bg-muted)]" style={{ width: p.size, height: p.size, boxShadow: `0 0 0 ${small ? 2 : 3}px ${RING[p.turn]}`, transition: 'box-shadow 300ms' }}>
        <video ref={ref} autoPlay muted playsInline aria-label={p.turn === 'ivy' ? 'Ivy is speaking' : p.turn === 'you' ? 'Ivy is listening' : 'Done'} className="h-full w-full scale-[1.35] object-cover object-[50%_30%]" />
      </span>
    </span>
  )
}
