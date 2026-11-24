import { useEffect, useRef, useState, type ReactNode } from 'react'
import { IvyMark, VoiceBars } from './Ivy'
import { BARS, DEVICE_ICON, DeviceSelect, chime, useDevices, useMicLevel } from './Devices'
import { VideoTile } from './RealTime'
import { Fa, TsrButton, TsrCheckbox } from './tessera'
import { CANDIDATE, COMPANY, ROLE } from './task'
import { speak, stopSpeaking } from './speech'
import { PermissionHelp, type Browser } from './PermissionHelp'

// Set-up, guided by Ivy. There is no lobby and no page of device settings to work out alone: Ivy takes the
// candidate through sound, microphone and camera one at a time, in conversation, and brings up a setting only
// when it is needed. She asks the browser for one permission at a time and says what to press; if it is refused
// or nothing is heard she says what to do about that. It is one column, so it works on a phone as well.
//
// Where the set-up is: the step, and how each device stands.
export type SetupAt = {
  step: 'welcome' | 'sound' | 'mic' | 'camera' | 'ready'
  // Sound: Ivy asks, or the candidate could not hear and the speaker setting is up.
  sound: 'ask' | 'help'
  // Microphone and camera: not asked yet, the browser is asking, refused, no device, and then working.
  // The microphone works in three ways: Ivy is listening, she has heard nothing for a while, she has heard them.
  mic: 'idle' | 'asking' | 'blocked' | 'none' | 'listen' | 'quiet' | 'heard'
  cam: 'idle' | 'asking' | 'blocked' | 'none' | 'on'
}
const START: SetupAt = { step: 'welcome', sound: 'ask', mic: 'idle', cam: 'idle' }

// What Ivy says at each point. One line at a time, in the candidate's terms.
const say = (at: SetupAt): string => {
  if (at.step === 'welcome') return `Hi ${CANDIDATE.first}, I'm Ivy, an AI agent. I will get your sound, microphone and camera ready, then we begin your assessment.`
  if (at.step === 'sound') return at.sound === 'ask' ? 'First, your sound. I am playing two notes. Can you hear me?' : 'Let us pull up your sound settings. Pick your speaker, then play the notes again.'
  if (at.step === 'mic') {
    if (at.mic === 'idle' || at.mic === 'asking') return 'Good. Now your microphone. Your browser will ask for it: choose Allow.'
    if (at.mic === 'blocked') return 'The microphone is blocked for this page. Here is how to turn it on.'
    if (at.mic === 'none') return 'I cannot find a microphone. Connect one, then try again.'
    if (at.mic === 'listen') return 'Say a few words. Tell me your name.'
    if (at.mic === 'quiet') return 'I cannot hear you yet. Let us pull up your settings.'
    return 'I can hear you clearly.'
  }
  if (at.step === 'camera') {
    if (at.cam === 'idle' || at.cam === 'asking') return 'Now your camera. Choose Allow when your browser asks.'
    if (at.cam === 'blocked') return 'The camera is blocked for this page. Here is how to turn it on.'
    if (at.cam === 'none') return 'I cannot find a camera. Connect one, then try again.'
    return 'I can see you clearly.'
  }
  return `You are all set, ${CANDIDATE.first}. From here on the session is recorded.`
}

// Why the browser did not hand a device over.
const refused = (e: unknown): 'blocked' | 'none' => ((e as DOMException)?.name === 'NotFoundError' || (e as DOMException)?.name === 'OverconstrainedError' ? 'none' : 'blocked')

// `auto` plays the candidate's part (the recorded demo); `start` opens the set-up at a given point (for the stories);
// `onDone` hands over the camera the candidate chose.
// `browser` picks whose pictures show when a device is blocked (read from the page when left out).
export function Setup({ onDone, auto = false, start, browser }: { onDone: (camId: string) => void; auto?: boolean; start?: Partial<SetupAt>; browser?: Browser }) {
  const [at, setAt] = useState<SetupAt>({ ...START, ...start })
  const go = (patch: Partial<SetupAt>) => setAt((a) => ({ ...a, ...patch }))
  const [agreed, setAgreed] = useState(false)
  const [shown, setShown] = useState('')
  const [speaking, setSpeaking] = useState(false)
  const [micId, setMicId] = useState('')
  const [camId, setCamId] = useState('')
  const [speakerId, setSpeakerId] = useState('')
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [pickCam, setPickCam] = useState(false)
  const [tick, setTick] = useState(0)
  const devices = useDevices(`${tick}${stream ? 1 : 0}`)

  // Ivy says the line for where the set-up is; it is typed as she says it. `said` ends true once she is through.
  const line = say(at)
  const [said, setSaid] = useState(false)
  useEffect(() => {
    let on = true
    setShown('')
    setSaid(false)
    setSpeaking(true)
    void speak(line, (upto) => on && setShown(line.slice(0, upto))).then(() => on && (setSpeaking(false), setSaid(true)))
    return () => ((on = false), stopSpeaking())
  }, [line])

  // Sound: the two notes play when she asks, and again from the setting.
  const [playing, setPlaying] = useState(false)
  const notes = () => (setPlaying(true), chime(speakerId).finally(() => setPlaying(false)))
  useEffect(() => {
    if (at.step === 'sound' && at.sound === 'ask') void notes()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at.step, at.sound])

  // Microphone: one ask, on the candidate's press. Then the level is read while Ivy listens.
  const askMic = async () => {
    go({ mic: 'asking' })
    try {
      const m = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      m.getTracks().forEach((t) => t.stop())
      go({ mic: 'listen' })
    } catch (e) {
      go({ mic: refused(e) })
    }
  }
  const listening = at.step === 'mic' && (at.mic === 'listen' || at.mic === 'quiet')
  const lit = useMicLevel(listening, micId, () => setTick((n) => n + 1))
  // A voice is a level that stays up for a moment; a click or a bump does not count.
  const loud = useRef(0)
  // She listens once she has finished asking, so her own line and the room's noise under it are not taken for them.
  useEffect(() => {
    if (!listening || !said) return void (loud.current = 0)
    loud.current = lit >= 5 ? loud.current + 1 : Math.max(0, loud.current - 1)
    if (loud.current >= 8) go({ mic: 'heard' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lit, listening, said])
  // Nothing heard eight seconds after she asked: the microphone setting comes up, and she keeps listening.
  useEffect(() => {
    if (at.step !== 'mic' || at.mic !== 'listen' || !said) return
    const t = window.setTimeout(() => go({ mic: 'quiet' }), 8000)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at.step, at.mic, said])
  // Heard: she says so, then moves on to the camera.
  useEffect(() => {
    if (at.step !== 'mic' || at.mic !== 'heard' || !said) return
    const t = window.setTimeout(() => go({ step: 'camera' }), 700)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at.step, at.mic, said])

  // Camera: one ask, on the candidate's press; the picture stays up for the rest of the set-up.
  const askCam = async (id = camId) => {
    go({ cam: 'asking' })
    try {
      const m = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, ...(id ? { deviceId: { exact: id } } : {}) }, audio: false })
      setStream((old) => (old?.getTracks().forEach((t) => t.stop()), m))
      go({ cam: 'on' })
    } catch (e) {
      go({ cam: refused(e) })
    }
  }
  // A story that opens with the camera already on takes the picture as it mounts.
  useEffect(() => {
    if (start?.cam === 'on') void askCam()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const streamRef = useRef(stream)
  streamRef.current = stream
  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), [])
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (video.current && stream) video.current.srcObject = stream
  }, [stream, at.step])

  // The played candidate: agrees, hears, lets the browser have each device, and goes on.
  useEffect(() => {
    if (!auto || !said) return
    const next = () => {
      if (at.step === 'welcome') return (setAgreed(true), go({ step: 'sound' }))
      if (at.step === 'sound') return go({ step: 'mic' })
      if (at.step === 'mic' && at.mic === 'idle') return void askMic()
      if (at.step === 'mic' && (at.mic === 'listen' || at.mic === 'quiet' || at.mic === 'blocked' || at.mic === 'none')) return go({ mic: 'heard' })
      if (at.step === 'camera' && at.cam === 'idle') return void askCam()
      if (at.step === 'camera' && at.cam !== 'asking') return go({ step: 'ready' })
      if (at.step === 'ready') return onDone(camId)
    }
    const t = window.setTimeout(next, 1200)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, said, at])

  // The three checks, with where each stands: done, in hand, to come.
  const order = ['sound', 'mic', 'camera'] as const
  const idx = at.step === 'welcome' ? -1 : at.step === 'ready' ? 3 : order.indexOf(at.step)
  const cams = devices.filter((d) => d.kind === 'videoinput')

  return (
    <div data-setup={at.step} data-mic={at.mic} data-cam={at.cam} data-sound={at.sound} className="absolute inset-0 z-40 flex flex-col overflow-auto bg-[var(--tsr-bg-muted)]">
      <span className={`ivy-ambient left-[2%] top-[10%] h-[44%] w-[46%] bg-[var(--tsr-bg-accent-elevated)] ${speaking ? 'is-speaking' : ''}`} />
      <span className={`ivy-ambient bottom-[4%] right-[4%] h-[40%] w-[40%] bg-[var(--tsr-purple-surface)] [animation-delay:-6s] ${speaking ? 'is-speaking' : ''}`} />
      {/* The column hangs from a fixed height, not from the middle: Ivy stays where she is from step to step,
          whatever is under her line. */}
      <div className="relative mx-auto flex w-full max-w-[560px] flex-col px-5 pb-8 pt-[max(2rem,16vh)]">
        <p className="t-p3 mb-6 text-[var(--tsr-text-body)]">
          {ROLE} assessment · {COMPANY}
        </p>
        <div className="mb-4 flex items-center gap-3">
          <IvyMark size={44} state={speaking ? 'speaking' : listening ? 'listening' : 'quiet'} />
          <span className="flex flex-col">
            <span className="t-l1 text-[var(--tsr-text-primary)]">Ivy</span>
            <span className="t-p3 text-[var(--tsr-text-body)]">AI agent</span>
          </span>
          <VoiceBars on={speaking} className="ml-2" />
        </div>
        {/* Her line holds the room it needs from the start, so the controls under it do not move as it is typed. */}
        <p data-setup-line className="setup-line relative text-[var(--tsr-text-primary)]">
          <span aria-hidden className="invisible">
            {line}
          </span>
          <span className={`absolute inset-0 ${speaking ? 'caret' : ''}`}>{shown}</span>
        </p>

        <div className="mt-6 flex min-h-[132px] flex-col gap-4">
          {at.step === 'welcome' && (
            <>
              <button type="button" role="checkbox" aria-checked={agreed} onClick={() => setAgreed((v) => !v)} className="t-focus flex items-start gap-2 rounded text-left">
                <span className="mt-0.5 flex">
                  <TsrCheckbox on={agreed} />
                </span>
                <span className="t-p2 text-[var(--tsr-text-primary)]">I agree to this session being recorded for the {COMPANY} hiring team.</span>
              </button>
              <Actions>
                <TsrButton type="primary" data-act="setup-start" disabled={!agreed} onClick={() => go({ step: 'sound' })}>
                  Let's start
                </TsrButton>
              </Actions>
            </>
          )}

          {at.step === 'sound' && at.sound === 'ask' && (
            <Actions>
              <TsrButton type="primary" data-act="setup-yes" onClick={() => go({ step: 'mic' })}>
                Yes, I can hear you
              </TsrButton>
              <TsrButton data-act="setup-no" onClick={() => go({ sound: 'help' })}>
                No
              </TsrButton>
            </Actions>
          )}
          {at.step === 'sound' && at.sound === 'help' && (
            <>
              <DeviceSelect kind="audiooutput" icon={DEVICE_ICON.audiooutput} devices={devices} value={speakerId} onChange={setSpeakerId} />
              <Actions>
                <TsrButton icon="o-play" disabled={playing} onClick={() => void notes()}>
                  Play the notes
                </TsrButton>
                <TsrButton type="primary" data-act="setup-yes" onClick={() => go({ step: 'mic' })}>
                  I can hear them now
                </TsrButton>
              </Actions>
            </>
          )}

          {at.step === 'mic' && (at.mic === 'idle' || at.mic === 'asking') && (
            <Actions>
              <TsrButton type="primary" icon="o-microphone" data-act="setup-mic" disabled={at.mic === 'asking'} onClick={() => void askMic()}>
                {at.mic === 'asking' ? 'Waiting for your browser' : 'Allow microphone'}
              </TsrButton>
            </Actions>
          )}
          {/* Blocked: the two presses that turn it back on, in pictures, for the candidate's browser. */}
          {at.step === 'mic' && at.mic === 'blocked' && <PermissionHelp device="microphone" browser={browser} />}
          {at.step === 'mic' && (at.mic === 'blocked' || at.mic === 'none') && (
            <Actions>
              <TsrButton type="primary" icon="o-arrow-path" data-act="setup-mic" onClick={() => void askMic()}>
                Try again
              </TsrButton>
            </Actions>
          )}
          {at.step === 'mic' && (at.mic === 'listen' || at.mic === 'quiet' || at.mic === 'heard') && (
            <>
              {at.mic === 'quiet' && <DeviceSelect kind="audioinput" icon={DEVICE_ICON.audioinput} devices={devices} value={micId} onChange={setMicId} />}
              <div data-level={lit} aria-hidden className="flex items-center gap-[5px] overflow-hidden py-2">
                {at.mic === 'heard' ? (
                  <Fa name="o-check-circle" size={20} className="text-[var(--tsr-success-strong)]" />
                ) : (
                  Array.from({ length: BARS }, (_, i) => <span key={i} className={`h-4 w-2 shrink-0 rounded transition-colors duration-150 ${i < lit ? 'bg-[var(--tsr-interactive-link)]' : 'bg-[var(--tsr-border-primary)]'}`} />)
                )}
              </div>
            </>
          )}

          {at.step === 'camera' && (at.cam === 'idle' || at.cam === 'asking') && (
            <Actions>
              <TsrButton type="primary" icon="o-video-camera" data-act="setup-cam" disabled={at.cam === 'asking'} onClick={() => void askCam()}>
                {at.cam === 'asking' ? 'Waiting for your browser' : 'Allow camera'}
              </TsrButton>
            </Actions>
          )}
          {at.step === 'camera' && at.cam === 'blocked' && <PermissionHelp device="camera" browser={browser} />}
          {at.step === 'camera' && (at.cam === 'blocked' || at.cam === 'none') && (
            <Actions>
              <TsrButton type="primary" icon="o-arrow-path" data-act="setup-cam" onClick={() => void askCam()}>
                Try again
              </TsrButton>
            </Actions>
          )}
          {(at.step === 'camera' || at.step === 'ready') && at.cam === 'on' && (
            <>
              <VideoTile on={!!stream} name={CANDIDATE.name} initials={CANDIDATE.initials} avatarPx={64} className="aspect-[16/10] w-full max-w-[360px]" data-setup-picture="">
                <video ref={video} autoPlay muted playsInline disablePictureInPicture disableRemotePlayback className="h-full w-full object-cover [transform:scaleX(-1)]" />
              </VideoTile>
              {at.step === 'camera' && pickCam && (
                <DeviceSelect kind="videoinput" icon={DEVICE_ICON.videoinput} devices={devices} value={camId || (stream?.getVideoTracks()[0]?.getSettings().deviceId ?? '')} onChange={(id) => (setCamId(id), void askCam(id))} />
              )}
              <Actions>
                {at.step === 'camera' ? (
                  <>
                    <TsrButton type="primary" data-act="setup-next" onClick={() => go({ step: 'ready' })}>
                      Continue
                    </TsrButton>
                    {cams.length > 1 && !pickCam && <TsrButton onClick={() => setPickCam(true)}>Use another camera</TsrButton>}
                  </>
                ) : (
                  <TsrButton type="primary" data-act="setup-begin" onClick={() => onDone(camId)}>
                    Begin
                  </TsrButton>
                )}
              </Actions>
            </>
          )}
          {at.step === 'ready' && at.cam !== 'on' && (
            <Actions>
              <TsrButton type="primary" data-act="setup-begin" onClick={() => onDone(camId)}>
                Begin
              </TsrButton>
            </Actions>
          )}
        </div>

        {/* The three checks: done, in hand, to come. Not shown before the candidate has agreed and started. */}
        {idx >= 0 && (
          <ol data-setup-steps className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 t-p3">
            {(['Sound', 'Microphone', 'Camera'] as const).map((name, i) => (
              <li key={name} data-state={i < idx ? 'done' : i === idx ? 'now' : 'todo'} className={`flex items-center gap-1.5 ${i === idx ? 'font-medium text-[var(--tsr-text-primary)]' : 'text-[var(--tsr-text-body)]'}`}>
                <span aria-hidden className={`flex h-3.5 w-3.5 items-center justify-center rounded-full ${i < idx ? 'text-[var(--tsr-success-strong)]' : i === idx ? 'border-[1.5px] border-[var(--tsr-interactive-primary)]' : 'border-[1.5px] border-[var(--tsr-border-primary)]'}`}>
                  {i < idx ? <Fa name="o-check" size={12} /> : i === idx ? <span className="h-1.5 w-1.5 rounded-full bg-[var(--tsr-interactive-primary)]" /> : null}
                </span>
                {name}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}

const Actions = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap items-center gap-3">{children}</div>
