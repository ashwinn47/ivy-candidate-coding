import { useEffect, useRef, useState, type ReactNode } from 'react'
import { TsrButton, TsrCheckbox, TsrMenu, TsrMenuItem } from './tessera'
import { SelfVideo } from './Stage'
import { ROLE } from './task'
import icVideo from './assets/lobby/video-regular.svg'
import icMic from './assets/lobby/microphone-regular.svg'
import icVolume from './assets/lobby/volume-regular.svg'
import icChevron from './assets/lobby/chevron-down.svg'
import icMicSolid from './assets/lobby/microphone-solid.svg'
import icMicOff from './assets/lobby/microphone-lines-slash-regular.svg'
import icVideoSolid from './assets/lobby/video-solid.svg'
import icVideoOff from './assets/lobby/video-slash-regular.svg'
import icSparkle16 from './assets/lobby/sparkle-solid-16.svg'

// The lobby: the candidate checks camera, microphone and speaker, agrees to the recording, and joins.
// Built from the Interview Rooms lobby in Figma (Pre-Joining, card state Recording consent).

// Bars are 8 wide with a 5 gap, as drawn; 23 of them fill the 300 wide device column.
const BARS = 23

type Kind = 'videoinput' | 'audioinput' | 'audiooutput'
const NAME: Record<Kind, string> = { videoinput: 'Camera', audioinput: 'Microphone', audiooutput: 'Speaker' }

// The devices the browser knows about. Names are blank until the candidate allows the camera or the
// microphone, so the list is read again each time a stream arrives.
function useDevices(tick: unknown) {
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

// How loud the microphone is right now, as a number of lit bars.
function useMicLevel(on: boolean, deviceId: string, onStream: () => void) {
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
async function chime(sinkId: string) {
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
function DeviceSelect({ kind, icon, devices, value, onChange }: { kind: Kind; icon: string; devices: MediaDeviceInfo[]; value: string; onChange: (id: string) => void }) {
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

// Icon button with its label under it: Mic, Camera.
function Control({ icon, label, title, pressed, onClick }: { icon: string; label: string; title: string; pressed?: boolean; onClick: () => void }) {
  return (
    <button type="button" title={title} aria-pressed={pressed} onClick={onClick} className="group flex flex-col items-center gap-1 rounded-lg outline-none">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--tsr-border-subtle)] transition-colors duration-200 group-hover:bg-[var(--tsr-border-primary)] group-focus-visible:shadow-[0_0_0_2px_var(--tsr-bg-surface),0_0_0_4px_var(--tsr-ring)]">
        <Icon src={icon} />
      </span>
      <span className="t-p3 text-[var(--tsr-text-secondary)]">{label}</span>
    </button>
  )
}

// The device settings: camera, microphone with its live level, speaker with a test sound. The lobby shows them
// beside the preview; in the session they open from the Settings control.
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

export function Lobby({ stream, camOn, micOn, camId, onCam, onMic, onCamId, onJoin }: { stream: MediaStream | null; camOn: boolean; micOn: boolean; camId: string; onCam: (on: boolean) => void; onMic: (on: boolean) => void; onCamId: (id: string) => void; onJoin: () => void }) {
  const [agreed, setAgreed] = useState(false)

  return (
    <div data-lobby className="absolute inset-0 z-40 flex overflow-auto bg-[var(--tsr-bg-muted)] px-6 py-8" style={{ backgroundImage: 'radial-gradient(ellipse 55.6% 41.7% at 50% 79%, var(--tsr-bg-accent), var(--tsr-bg-muted))' }}>
      <div className="m-auto flex w-[928px] max-w-full flex-col items-center gap-8">
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="t-h3 text-[var(--tsr-text-primary)]">Interview for {ROLE}</h1>
          <p className="t-p1 text-[var(--tsr-text-body)]">Choose your video and audio settings</p>
        </div>

        <div className="flex w-full gap-7 rounded-2xl bg-[var(--tsr-bg-surface-muted)] p-5 shadow-[0_16px_20px_rgb(0_0_0/0.14),0_2px_3px_rgb(0_0_0/0.06)] max-[820px]:flex-col-reverse">
          <Group className="w-[300px] shrink-0 gap-6 max-[820px]:w-full">
            <DeviceSettings stream={stream} micOn={micOn} camId={camId} onCamId={onCamId} />
          </Group>

          <Group className="min-w-0 flex-1 gap-2">
            <div data-preview className="aspect-[560/388] w-full overflow-hidden rounded-lg bg-[var(--tsr-bg-elevated)]">
              <SelfVideo stream={camOn ? stream : null} />
            </div>
            <button type="button" role="checkbox" aria-checked={agreed} onClick={() => setAgreed((v) => !v)} className="flex items-start gap-2 rounded text-left outline-none">
              <span className="mt-px flex">
                <TsrCheckbox on={agreed} />
              </span>
              <span className="t-p3 text-[var(--tsr-text-primary)]">I agree to this interview being recorded. It helps the interviewer review my answers. I can change this later.</span>
            </button>
            <div className="flex items-start justify-between">
              <div className="flex gap-4">
                <Control icon={micOn ? icMicSolid : icMicOff} label="Mic" title={micOn ? 'Mute the microphone' : 'Unmute the microphone'} pressed={micOn} onClick={() => onMic(!micOn)} />
                <Control icon={camOn ? icVideoSolid : icVideoOff} label="Camera" title={camOn ? 'Turn the camera off' : 'Turn the camera on'} pressed={camOn} onClick={() => onCam(!camOn)} />
              </div>
              <span data-join>
                <TsrButton type="primary" disabled={!agreed} onClick={onJoin}>
                  Join Interview
                </TsrButton>
              </span>
            </div>
          </Group>
        </div>

        <div className="flex items-center gap-3">
          <span className="t-p2 text-[var(--tsr-text-subtle)]">Trouble with your devices?</span>
          <button type="button" className="t-l1 t-focus flex h-9 items-center gap-2 rounded-lg border border-[var(--tsr-ai-blue)] px-3 transition-colors duration-200 hover:bg-[var(--tsr-bg-accent)]">
            <span className="bg-clip-text text-transparent" style={{ backgroundImage: 'linear-gradient(168.5deg, var(--tsr-ai-blue), var(--tsr-ai-purple))' }}>
              Ask Alvy
            </span>
            <img src={icSparkle16} alt="" width={16} height={16} className="shrink-0" />
          </button>
        </div>
      </div>
    </div>
  )
}

const Group = ({ className, children }: { className: string; children: ReactNode }) => <div className={`flex flex-col ${className}`}>{children}</div>
