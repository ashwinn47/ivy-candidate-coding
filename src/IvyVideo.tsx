import { useEffect, useRef } from 'react'

// Ivy as a person on the call. On the Tavus call she is live (see IvyLive below); this is her still picture, the
// Tavus replica's own thumbnail, for when she is not on video: the scripted opening where Tavus is not set up, and the
// moment her tile closes in on her face for the workspace. It breathes slightly; the tile's blue border shows
// when she speaks.
// When the tile is wider than the picture, the crop comes off the bottom first, so her head stays whole.
// `face` crops to her face, for the small round avatar she becomes once the workspace is up; the crop is a
// transform, so the picture closes in on her as the tile shrinks.
const IDLE = '/avatars/ivy-idle.jpg'

export function IvyVideo({ face = false, className = '' }: { speaking?: boolean; face?: boolean; className?: string }) {
  return (
    <div className={`overflow-hidden bg-[var(--tsr-bg-elevated)] ${className || 'relative'}`}>
      <div className={`ivy-crop absolute inset-0 ${face ? 'is-face' : ''}`}>
        <img src={IDLE} alt="" className="ivy-breathe absolute inset-0 h-full w-full object-cover object-[center_22%]" />
      </div>
    </div>
  )
}

// Ivy's face as a small round avatar: beside her words, in the thread, on the Join card. A still picture.
export function IvyFace({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <span aria-hidden className={`relative block shrink-0 overflow-hidden rounded-full bg-[var(--tsr-bg-elevated)] ${className}`} style={{ width: size, height: size }}>
      <span className="ivy-crop is-face absolute inset-0">
        <img src={IDLE} alt="" className="absolute inset-0 h-full w-full object-cover" />
      </span>
    </span>
  )
}

// Ivy live on the Tavus call. The sound comes through its own audio element (see tavus.ts), so the video is muted.
export function IvyLive({ stream, className = '' }: { stream: MediaStream; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream
  }, [stream])
  return (
    <div className={`overflow-hidden bg-[var(--tsr-bg-elevated)] ${className || 'relative'}`}>
      <video ref={ref} autoPlay muted playsInline disablePictureInPicture disableRemotePlayback className="absolute inset-0 h-full w-full object-cover object-[center_22%]" />
    </div>
  )
}
