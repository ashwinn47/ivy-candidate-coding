import { useEffect, useRef, useState } from 'react'
import { TsrMenu, TsrMenuItem } from './tessera'
import icVideo from './assets/lobby/video-regular.svg'
import icMic from './assets/lobby/microphone-regular.svg'
import icVolume from './assets/lobby/volume-regular.svg'
import icChevron from './assets/lobby/chevron-down.svg'

// The candidate's devices: the lists the browser knows, the microphone's live level, a test sound, one field per
// device, and the three together as the session's Settings. Ivy's set-up (Setup.tsx) uses the pieces one at a
// time, when the candidate needs them. The fields come from the Interview Rooms device card in Figma.

// Bars are 8 wide with a 5 gap, as drawn; 23 of them fill the 300 wide device column.
export const BARS = 23

type Kind = 'videoinput' | 'audioinput' | 'audiooutput'
const NAME: Record<Kind, string> = { videoinput: 'Camera', audioinput: 'Microphone', audiooutput: 'Speaker' }

// The devices the browser knows about. Names are blank until the candidate allows the camera or the
// microphone, so the list is read again each time a stream arrives.
export function useDevices(tick: unknown) {
  const [list, setList] = useState<MediaDeviceInfo[]>([])
  useEffect(() => {
    const md = navigator.mediaDevices
    if (!md?.enumerateDevices) return
    const read = () => md.enumerateDevices().then(setList).catch(() => {})
    read()
    md.addEventListener?.('devicechange', read)
    return () => md.removeEventListener?.('devicechange', read)
  }, [tick])
  return list
}

// Whether someone is speaking into the microphone, from its level (`lit` of BARS). A voice counts from a few
// bars up, and is held for a moment after it drops, so a breath between words does not end it.
export function useVoiced(lit: number, on = true) {
  const [voiced, setVoiced] = useState(false)
  const loud = on && lit >= 5
  useEffect(() => {
    if (loud) return setVoiced(true)
    const t = window.setTimeout(() => setVoiced(false), on ? 900 : 0)
    return () => window.clearTimeout(t)
  }, [loud, on])
  return voiced && on
}

// How loud the microphone is right now, as a number of lit bars.
export function useMicLevel(on: boolean, deviceId: string, onStream: () => void) {
  const [lit, setLit] = useState(0)
  useEffect(() => {
    if (!on || !navigator.mediaDevices?.getUserMedia) return setLit(0)
    let stream: MediaStream | undefined
    let ctx: AudioContext | undefined
    let raf = 0
    let dead = false
    const wake = () => ctx?.state === 'suspended' && ctx.resume().catch(() => {})
    navigator.mediaDevices
      .getUserMedia({ audio: deviceId ? { deviceId: { exact: deviceId } } : true, video: false })
      .then((m) => {
        if (dead) return m.getTracks().forEach((t) => t.stop())
        stream = m
        onStream()
        ctx = new AudioContext()
        const an = ctx.createAnalyser()
        an.fftSize = 512
        ctx.createMediaStreamSource(m).connect(an)
        const buf = new Float32Array(an.fftSize)
        let last = 0
        let held = 0
        const loop = (t: number) => {
          raf = requestAnimationFrame(loop)
          if (t - last < 50) return
          last = t
          an.getFloatTimeDomainData(buf)
          let sum = 0
          for (const v of buf) sum += v * v
          const db = 20 * Math.log10(Math.sqrt(sum / buf.length) || 1e-6)
          // -60 dB is silence, -12 dB is a loud voice. The meter falls back slowly so it does not flicker.
          const now = Math.max(0, Math.min(1, (db + 60) / 48))
          held = Math.max(now, held * 0.82)
          setLit(Math.round(held * BARS))
        }
        raf = requestAnimationFrame(loop)
      })
      .catch(() => {})
    window.addEventListener('pointerdown', wake)
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      window.removeEventListener('pointerdown', wake)
      stream?.getTracks().forEach((t) => t.stop())
      ctx?.close().catch(() => {})
      setLit(0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, deviceId])
  return lit
}

// A short two-note chime on the chosen speaker.
export async function chime(sinkId: string) {
  const ctx = new AudioContext()
  const sink = ctx as AudioContext & { setSinkId?: (id: string) => Promise<void> }
  if (sinkId && sinkId !== 'default' && sink.setSinkId) await sink.setSinkId(sinkId).catch(() => {})
  const t0 = ctx.currentTime + 0.02
  ;[
    [660, 0],
    [880, 0.28],
  ].forEach(([hz, at]) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = hz
    gain.gain.setValueAtTime(0, t0 + at)
    gain.gain.linearRampToValueAtTime(0.22, t0 + at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + at + 0.5)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t0 + at)
    osc.stop(t0 + at + 0.55)
  })
  await new Promise((r) => window.setTimeout(r, 900))
  ctx.close().catch(() => {})
}

// Closes a popover on a click outside it or on Escape.
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && close()
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('pointerdown', down)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('keydown', key)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  return ref
}

const Icon = ({ src, size = 20, className = '' }: { src: string; size?: number; className?: string }) => <img src={src} alt="" width={size} height={size} className={`lobby-icon shrink-0 ${className}`} />

// One device field: label, then the chosen device with its icon; the list opens under it.
export function DeviceSelect({ kind, icon, devices, value, onChange }: { kind: Kind; icon: string; devices: MediaDeviceInfo[]; value: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useDismiss(open, () => setOpen(false))
  const items = devices.filter((d) => d.kind === kind)
  const label = (d: MediaDeviceInfo, i: number) => d.label || `${NAME[kind]} ${i + 1}`
  const at = Math.max(0, items.findIndex((d) => d.deviceId === value))
  const current = items[at]
  return (
    <div ref={ref} className="relative flex flex-col gap-1" data-device={kind}>
      <span className="t-p2 text-[var(--tsr-text-primary)]">{kind === 'videoinput' ? 'Video' : NAME[kind]}</span>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={items.length === 0}
        onClick={() => setOpen((v) => !v)}
        className="t-focus-gray flex w-full items-center gap-2 rounded border border-[var(--tsr-border-primary)] bg-[var(--tsr-bg-surface-muted)] p-2 text-left transition-colors duration-200 hover:border-[var(--tsr-text-subtle)] disabled:pointer-events-none"
      >
        <Icon src={icon} />
        <span className="t-p2 min-w-0 flex-1 truncate text-[var(--tsr-text-primary)]">{current ? label(current, at) : kind === 'audiooutput' ? 'System default' : `No ${NAME[kind].toLowerCase()} found`}</span>
        <Icon src={icChevron} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-full z-20 mt-1">
          <TsrMenu width={300} className="w-full!">
            {items.map((d, i) => (
              <TsrMenuItem key={d.deviceId || i} selected={i === at} onClick={() => (onChange(d.deviceId), setOpen(false))}>
                {label(d, i)}
              </TsrMenuItem>
            ))}
          </TsrMenu>
        </div>
      )}
    </div>
  )
}

// The device settings: camera, microphone with its live level, speaker with a test sound. In the session they
// open from the Settings control.
export function DeviceSettings({ stream, micOn, camId, onCamId }: { stream: MediaStream | null; micOn: boolean; camId: string; onCamId: (id: string) => void }) {
  const [micId, setMicId] = useState('')
  const [speakerId, setSpeakerId] = useState('')
  const [tick, setTick] = useState(0)
  const devices = useDevices(`${tick}${stream ? 1 : 0}`)
  const lit = useMicLevel(micOn, micId, () => setTick((n) => n + 1))
  const [playing, setPlaying] = useState(false)
  // The camera in use, read back from the stream so the field shows it before the candidate picks one.
  const liveCam = stream?.getVideoTracks()[0]?.getSettings().deviceId ?? ''
  return (
    <>
      <DeviceSelect kind="videoinput" icon={icVideo} devices={devices} value={camId || liveCam} onChange={onCamId} />
      <div className="flex flex-col gap-3">
        <DeviceSelect kind="audioinput" icon={icMic} devices={devices} value={micId} onChange={setMicId} />
        <div data-level={lit} aria-hidden className="flex gap-[5px] overflow-hidden py-2">
          {Array.from({ length: BARS }, (_, i) => (
            <span key={i} className={`h-4 w-2 shrink-0 rounded transition-colors duration-150 ${i < lit ? 'bg-[var(--tsr-interactive-link)]' : 'bg-[var(--tsr-border-subtle)]'}`} />
          ))}
        </div>
      </div>
      <div className="flex flex-col items-start gap-2">
        <div className="w-full">
          <DeviceSelect kind="audiooutput" icon={icVolume} devices={devices} value={speakerId} onChange={setSpeakerId} />
        </div>
        <button type="button" disabled={playing} onClick={() => (setPlaying(true), chime(speakerId).finally(() => setPlaying(false)))} className="t-l1 t-focus rounded text-[var(--tsr-interactive-link)] underline disabled:opacity-50">
          Play sound
        </button>
      </div>
    </>
  )
}

export const DEVICE_ICON = { videoinput: icVideo, audioinput: icMic, audiooutput: icVolume } as const
