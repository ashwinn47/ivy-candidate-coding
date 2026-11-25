import { useEffect, useRef } from 'react'
import { CANDIDATE } from './task'

// The candidate's own camera picture, mirrored, for the tile in the chat. Camera off shows their initials.
export function SelfVideo({ stream }: { stream: MediaStream | null }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (ref.current && stream && ref.current.srcObject !== stream) ref.current.srcObject = stream
  }, [stream])
  if (!stream) return <div className="flex h-full w-full items-center justify-center t-p1 font-medium text-[var(--tsr-text-body)]">{CANDIDATE.initials}</div>
  return <video ref={ref} autoPlay muted playsInline disablePictureInPicture disableRemotePlayback className="h-full w-full object-cover [transform:scaleX(-1)]" />
}
