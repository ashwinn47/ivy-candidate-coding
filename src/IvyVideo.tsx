import { useEffect, useRef } from 'react'

// Ivy as a person on the call, the same footage the plan builder's preview uses. While Ivy speaks, a talking clip
// plays from a random point so it never repeats the same moves; while she listens, a calm still frame of the same
// clip shows, breathing slightly. The clip has no sound: Ivy's voice comes from the speech engine.
// When the tile is wider than the footage, the crop comes off the bottom first, so her head stays whole.
// `face` crops to her face, for the small round avatar she becomes once the workspace is up; the crop is a
// transform, so the picture closes in on her as the tile shrinks.
const TALK = '/avatars/ivy-talk.mp4'
const IDLE = '/avatars/ivy-idle.jpg'

export function IvyVideo({ speaking, face = false, className = '' }: { speaking: boolean; face?: boolean; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (speaking) {
      if (v.duration) v.currentTime = Math.random() * Math.max(0, v.duration - 6)
      v.play().catch(() => {})
      return
    }
    // Let the fade to the still frame finish before stopping.
    const t = window.setTimeout(() => v.pause(), 300)
    return () => window.clearTimeout(t)
  }, [speaking])
  return (
    <div className={`overflow-hidden bg-[var(--tsr-bg-elevated)] ${className || 'relative'}`}>
      <div className={`ivy-crop absolute inset-0 ${face ? 'is-face' : ''}`}>
        <img src={IDLE} alt="" className="ivy-breathe absolute inset-0 h-full w-full object-cover object-[center_22%]" />
        <video ref={ref} src={TALK} muted loop playsInline disablePictureInPicture disableRemotePlayback preload="auto" aria-hidden className={`absolute inset-0 h-full w-full object-cover object-[center_22%] transition-opacity duration-300 ${speaking ? 'opacity-100' : 'opacity-0'}`} />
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
