import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { SessionBar } from './RealTime'
import { useMicLevel, BARS } from './Devices'
import { dictationSupported, useDictation, useVoiceEnd } from './dictation'
import { speak, stopSpeaking, wait } from './speech'
import { Fa, TsrButton, TsrSpinner } from './tessera'
import { CANDIDATE, ROLE } from './task'
import { track } from './analytics'
import type { SetupControl } from './Setup'
import orb from './assets/identity/orb.svg'
import voiceId from './assets/identity/voice-id.svg'
import faceOk from './assets/identity/face-ok.svg'
import shapesBl from './assets/identity/shapes-bl.svg'
import shapesTr from './assets/identity/shapes-tr.svg'
import shapesBr from './assets/identity/shapes-br.svg'
import shapeTl1 from './assets/identity/shape-tl-1.svg'
import shapeTl2 from './assets/identity/shape-tl-2.svg'
import shapeTl3 from './assets/identity/shape-tl-3.png'

// Face ID and Voice ID, before the assessment: the candidate's consent to a photo and a voice recording, and the
// check that the camera and the microphone work, in one flow. After the Interview Rooms file (Figma
// `lQ1tIyNmElefY5jsAK3sNt`, page "Voice Biometrics", node 946:3967): the Face ID cards of the section "Face ID"
// (1749:25684), the Voice ID card (1870:1054), the conversation with the orb and its ring of the section "Audio
// Bi-directional" (1758:838), and the Success card (1852:1012). Aswin chose the orb of the page's three versions
// of the conversation, and that this takes the place of Ivy's own sound, microphone and camera checks.
// The cards are white on the file's dark overlay, under the assessment's top bar. The conversation is a white
// page with the file's blue shapes in its corners: a heading, the orb, and under it the line being said, the
// agent's question or the candidate's answer as it is heard. The ring round the orb fills an answer at a time.
// Buttons are Tessera's (the file has an older blue button on some cards). "Interview" in the file's lines is
// "assessment" here. The oval, the dimming round it and the ring are drawn here, so they can change colour and fill.
// What is stood in for: a face is taken as found a moment after the camera shows a picture (there is no face
// detection in the browser), and nothing is sent anywhere: the photo and the voice stay on the page.

type Step = 'camera' | 'face' | 'captured' | 'submitting' | 'submitted' | 'voice' | 'talk' | 'done'
const ORDER: Step[] = ['camera', 'face', 'captured', 'submitting', 'submitted', 'voice', 'talk', 'done']
const NAMES: Record<Step, string> = { camera: 'Camera permission', face: 'Face ID', captured: 'Photo taken', submitting: 'Submitting', submitted: 'Face ID submitted', voice: 'Voice ID', talk: 'Voice questions', done: 'Voice ID done' }

// What the agent asks, and what the played candidate says to each.
const ASKS = [
  'Hello! I need to verify your identity. Please state your full name.',
  'Thank you. What role are you being assessed for today?',
  'What did you have for your most recent meal?',
  'Please listen carefully. When I say "Beep", say the word "Ready". Beep.',
  'Please provide the last four digits of your phone number.',
]
const SAID = [CANDIDATE.name, ROLE, 'Idli and coffee', 'Ready', '3, 6, 0, 9']
const THANKS = 'Verification complete. Thank you!'

function Card({ width, title, lead, children }: { width: number; title: string; lead: ReactNode; children: ReactNode }) {
  return (
    <section data-identity-card className="fade-in flex min-h-[544px] max-w-full flex-col items-center gap-4 rounded-md bg-[var(--tsr-bg-surface)] p-6" style={{ width }}>
      <header className="flex w-full flex-col items-center gap-2 text-center">
        <h1 className="t-h3 text-[var(--tsr-text-tertiary)]">{title}</h1>
        <p className="t-p2 min-h-[40px] text-[var(--tsr-text-primary)]">{lead}</p>
      </header>
      {children}
    </section>
  )
}

// The picture's box on the Face ID cards: 496 by 291, black until there is something in it.
function Frame({ children }: { children?: ReactNode }) {
  return <div className="relative h-[291px] w-[496px] max-w-full shrink-0 overflow-hidden rounded-t bg-black">{children}</div>
}

// The oval the face goes in, and the dimming round it. White and dotted while a face is looked for, green when
// one is found.
function Oval({ found }: { found: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 496 291" className="pointer-events-none absolute inset-0 h-full w-full">
      <defs>
        <mask id="face-oval">
          <rect width="496" height="291" fill="white" />
          <ellipse cx="247.5" cy="115.5" rx="77.5" ry="105.5" fill="black" />
        </mask>
      </defs>
      <rect width="496" height="291" fill="black" opacity="0.4" mask="url(#face-oval)" />
      <ellipse data-oval={found ? 'found' : 'looking'} cx="247.5" cy="115.5" rx="77.5" ry="105.5" fill="none" strokeWidth="3" strokeDasharray={found ? undefined : '10 7'} className="transition-[stroke] duration-200" stroke={found ? 'var(--tsr-success-strong)' : 'white'} />
    </svg>
  )
}

export function Identity({ onDone, auto = false, control, onStep, leave }: { onDone: () => void; auto?: boolean; control?: RefObject<SetupControl | null>; onStep?: (s: { next: string; prev: string | null }) => void; leave?: ReactNode }) {
  const [step, setStep] = useState<Step>('camera')
  const stepRef = useRef(step)
  stepRef.current = step
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      stopSpeaking()
    }
  }, [])

  // The camera: asked for once, when the first card comes up. Its picture is the Face ID's.
  const [stream, setStream] = useState<MediaStream | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [cam, setCam] = useState<'asking' | 'on' | 'blocked'>('asking')
  const ask = () => {
    setCam('asking')
    if (!navigator.mediaDevices?.getUserMedia) return setCam('blocked')
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: false })
      .then((m) => {
        if (!alive.current) return m.getTracks().forEach((t) => t.stop())
        streamRef.current = m
        setStream(m)
        setCam('on')
        track('Face ID Camera Allowed')
      })
      .catch(() => alive.current && (setCam('blocked'), track('Face ID Camera Blocked')))
  }
  useEffect(() => {
    ask()
    return () => streamRef.current?.getTracks().forEach((t) => t.stop())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Allowed: on to the Face ID card.
  useEffect(() => {
    if (step !== 'camera' || cam !== 'on') return
    const t = window.setTimeout(() => setStep('face'), 700)
    return () => window.clearTimeout(t)
  }, [step, cam])

  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (video.current && stream && video.current.srcObject !== stream) video.current.srcObject = stream
  }, [stream, step])

  // A face in the oval. Stood in for: taken as found a moment after the card is up.
  const [found, setFound] = useState(false)
  useEffect(() => {
    if (step !== 'face') return
    setFound(false)
    const t = window.setTimeout(() => setFound(true), 1800)
    return () => window.clearTimeout(t)
  }, [step])
  const [shot, setShot] = useState<string | null>(null)
  const capture = () => {
    const v = video.current
    if (v && v.videoWidth) {
      const c = document.createElement('canvas')
      c.width = v.videoWidth
      c.height = v.videoHeight
      const g = c.getContext('2d')
      if (g) {
        // As the candidate sees it: mirrored.
        g.translate(c.width, 0)
        g.scale(-1, 1)
        g.drawImage(v, 0, 0)
        setShot(c.toDataURL('image/jpeg', 0.85))
      }
    } else setShot(null)
    track('Face ID Captured')
    setStep('captured')
  }
  useEffect(() => {
    if (step !== 'submitting') return
    const t = window.setTimeout(() => (track('Face ID Submitted'), setStep('submitted')), 1400)
    return () => window.clearTimeout(t)
  }, [step])

  // The Voice ID conversation: the agent asks, the candidate answers, five times.
  const canDictate = dictationSupported()
  const [asked, setAsked] = useState(-1)
  const [line, setLine] = useState('')
  const [upto, setUpto] = useState(0)
  const [hearing, setHearing] = useState(false)
  const [heard, setHeard] = useState('')
  const [answered, setAnswered] = useState(0)
  const [finished, setFinished] = useState(false)
  const answer = useRef<((text: string) => void) | null>(null)
  const heardTimer = useRef(0)
  useDictation(hearing && canDictate, (final, interim) => {
    const text = [final, interim].filter(Boolean).join(' ')
    setHeard(text)
    window.clearTimeout(heardTimer.current)
    if (text) heardTimer.current = window.setTimeout(() => answer.current?.(text), 1800)
  })
  useVoiceEnd(hearing && !canDictate, () => answer.current?.(''))
  const level = useMicLevel(hearing, '', () => {})
  useEffect(() => {
    if (step !== 'talk') return
    let on = true
    setAnswered(0)
    setFinished(false)
    ;(async () => {
      for (let i = 0; i < ASKS.length && on && alive.current; i++) {
        setAsked(i)
        setHeard('')
        setLine(ASKS[i])
        setUpto(0)
        await speak(ASKS[i], (n) => on && setUpto(n))
        if (!on || !alive.current) return
        setUpto(ASKS[i].length)
        setHearing(true)
        const said = await new Promise<string>((res) => {
          answer.current = res
          // The played candidate answers by itself.
          if (auto) window.setTimeout(() => res(SAID[i]), 1400)
        })
        answer.current = null
        window.clearTimeout(heardTimer.current)
        if (!on || !alive.current) return
        setHearing(false)
        // What was heard stays up for a moment as the candidate's line.
        setHeard(said)
        setAnswered(i + 1)
        track('Voice ID Answered', { question: i + 1, by: said ? 'words' : 'voice' })
        await wait(900)
      }
      if (!on || !alive.current) return
      setHeard('')
      setFinished(true)
      setLine(THANKS)
      setUpto(0)
      await speak(THANKS, (n) => on && setUpto(n))
      if (!on || !alive.current) return
      setUpto(THANKS.length)
      await wait(1200)
      if (on && alive.current) (track('Voice ID Captured'), setStep('done'))
    })()
    return () => {
      on = false
      answer.current = null
      setHearing(false)
      stopSpeaking()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step])

  // The presenter's keys, and the played session: one step on, one step back.
  const next = () => {
    const s = stepRef.current
    if (s === 'camera') return cam === 'blocked' ? ask() : setStep('face')
    if (s === 'face') return found ? capture() : setFound(true)
    if (s === 'captured') return setStep('submitting')
    if (s === 'submitting') return setStep('submitted')
    if (s === 'submitted') return setStep('voice')
    if (s === 'voice') return setStep('talk')
    if (s === 'talk') return answer.current ? answer.current(SAID[Math.max(0, asked)]) : stopSpeaking()
    onDone()
  }
  const back = () => {
    const s = stepRef.current
    const to: Partial<Record<Step, Step>> = { face: 'camera', captured: 'face', submitted: 'face', voice: 'submitted', talk: 'voice', done: 'voice' }
    if (to[s]) setStep(to[s]!)
  }
  if (control) control.current = { next, back }
  useEffect(() => {
    const i = ORDER.indexOf(step)
    onStep?.({ next: step === 'done' ? 'Start assessment' : NAMES[ORDER[i + 1]], prev: i > 0 ? NAMES[ORDER[i - 1]] : null })
    track('Identity Step', { step })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step])
  useEffect(() => {
    if (!auto || step === 'talk' || step === 'submitting') return
    const t = window.setTimeout(next, step === 'face' ? 2600 : 1500)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, step, found])

  const bold = (t: string) => <span className="font-medium">{t}</span>
  const picture = (
    <Frame>
      {stream && <video ref={video} autoPlay muted playsInline disablePictureInPicture className="h-full w-full object-cover [transform:scaleX(-1)]" />}
    </Frame>
  )
  // The conversation's line: the candidate's words while they are heard and for a moment after, else the agent's.
  const theirs = heard && (hearing || answered === asked + 1) && !finished
  const ringC = 2 * Math.PI * 182.5

  return (
    <div data-setup="identity" data-identity={step} className="absolute inset-0 z-30 flex flex-col bg-[var(--tsr-bg-surface)] text-[var(--tsr-text-primary)]">
      <SessionBar className="relative z-10 bg-[var(--tsr-bg-surface)]" actions={leave} />
      {step === 'talk' ? (
        <main data-voice={finished ? 'finished' : hearing ? 'hearing' : 'asking'} className="relative min-h-0 flex-1 overflow-hidden">
          {/* The file's shapes, in the corners where it has them. */}
          <img aria-hidden alt="" src={shapesBl} className="pointer-events-none absolute bottom-[-111px] left-[-110px] h-[282px] w-[197px] rotate-180" />
          <img aria-hidden alt="" src={shapesTr} className="pointer-events-none absolute right-[-115px] top-[-110px] h-[293px] w-[295px] opacity-80" />
          <img aria-hidden alt="" src={shapesBr} className="pointer-events-none absolute bottom-[-66px] right-[-66px] h-[221px] w-[306px]" />
          <img aria-hidden alt="" src={shapeTl1} className="pointer-events-none absolute left-[58px] top-[-86px] h-[50px] w-[50px] opacity-80" />
          <img aria-hidden alt="" src={shapeTl2} className="pointer-events-none absolute left-[-116px] top-[-40px] h-[126px] w-[126px] opacity-80" />
          <img aria-hidden alt="" src={shapeTl3} className="pointer-events-none absolute left-[17px] top-[102px] h-[70px] w-[70px] opacity-80" />
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6">
            <h1 className="t-h2 text-center text-[var(--tsr-text-primary)]">{finished ? 'All set! You can proceed.' : 'We have a few questions for you. It will be short.'}</h1>
            <div className="flex w-full flex-col items-center p-6">
              <div data-orb className="relative aspect-square h-[min(500px,52vh)]">
                <svg aria-hidden viewBox="0 0 600 600" className="absolute inset-0 h-full w-full -rotate-90">
                  <circle data-ring={answered} cx="300" cy="300" r="182.5" fill="none" strokeWidth="15" stroke="color-mix(in srgb, var(--tsr-success-strong) 40%, var(--tsr-bg-surface))" strokeDasharray={ringC} strokeDashoffset={ringC * (1 - (finished ? 1 : answered / ASKS.length))} className="transition-[stroke-dashoffset] duration-700 ease-out" />
                </svg>
                {/* The orb answers the candidate's voice: it swells a little with how loud they are. */}
                <img aria-hidden alt="" src={orb} className="absolute inset-0 h-full w-full transition-transform duration-150 ease-out" style={{ transform: `scale(${1 + (hearing ? (level / BARS) * 0.06 : 0)})` }} />
              </div>
              <p data-voice-line={theirs ? 'you' : 'agent'} role="status" aria-live="polite" className="t-n2 min-h-[72px] max-w-[720px] text-center text-[var(--tsr-text-primary)]">
                {theirs ? (
                  heard
                ) : (
                  <>
                    <span>{line.slice(0, upto)}</span>
                    <span className="text-[var(--tsr-text-subtle)]">{line.slice(upto)}</span>
                  </>
                )}
              </p>
            </div>
          </div>
        </main>
      ) : (
        <main className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-[var(--tsr-bg-overlay-primary)] p-6">
          {step === 'camera' && (
            <Card width={544} title="Camera Permission" lead={<>The browser will ask for your permission to access your camera for Face ID. Please click {bold("'Allow'")} to continue.</>}>
              {picture}
              <div className="flex w-full max-w-[496px] items-center gap-5">
                <span className="flex h-[38px] w-[207px] shrink-0 items-center gap-2 rounded border border-[var(--tsr-border-subtle)] px-2 t-p2 text-[var(--tsr-text-secondary)]">
                  <Fa name="o-video-camera" size={16} />
                  <span className="min-w-0 truncate">{stream?.getVideoTracks()[0]?.label || 'Camera'}</span>
                </span>
                <span data-cam-state={cam} role="status" className={`flex min-w-0 flex-1 items-center justify-center rounded-[10px] px-2 py-0.5 t-p3 ${cam === 'blocked' ? 'bg-[var(--tsr-error-surface)] text-[var(--tsr-error-strong)]' : 'bg-[var(--tsr-bg-elevated)] text-[var(--tsr-text-primary)]'}`}>
                  <span className="truncate">{cam === 'asking' ? 'Requesting permission..' : cam === 'on' ? 'Permission given' : 'Camera permission blocked'}</span>
                </span>
              </div>
              {cam === 'blocked' ? (
                <>
                  <p className="t-p2 max-w-[496px] text-center text-[var(--tsr-text-primary)]">Click the icon next to the address bar and allow the camera in your browser settings. Once you click {bold("'Allow'")} you can continue.</p>
                  <TsrButton type="primary" data-act="identity-retry" onClick={ask}>
                    Try again
                  </TsrButton>
                </>
              ) : (
                <p className="t-p2 max-w-[496px] text-center text-[var(--tsr-text-primary)]">
                  {bold('Note')}: Ensure you have good internet connectivity before you start your Face ID.
                </p>
              )}
            </Card>
          )}
          {step === 'face' && (
            <Card width={544} title="Face ID" lead={<>Position your face within the white dotted line. Once your face is detected and the line turns green, click {bold("'Capture'")}</>}>
              <Frame>
                {stream && <video ref={video} autoPlay muted playsInline disablePictureInPicture className="h-full w-full object-cover [transform:scaleX(-1)]" />}
                <Oval found={found} />
                <p data-face-hint role="status" className="absolute inset-x-0 bottom-[5px] flex min-h-[45px] items-center justify-center bg-black/60 px-2 py-3 text-center t-p2 text-white">
                  {found ? 'Face detected successfully!' : 'Make sure the lighting is bright and there are no other faces or photos visible in the background.'}
                </p>
              </Frame>
              <TsrButton type="primary" data-act="identity-capture" disabled={!found} onClick={capture}>
                Capture
              </TsrButton>
              <p className="t-p2 max-w-[496px] text-center text-[var(--tsr-text-body)]">By clicking on the 'Capture' button, you acknowledge the use of your photo for authentication purposes.</p>
            </Card>
          )}
          {(step === 'captured' || step === 'submitting') && (
            <Card width={544} title="Face ID" lead="Your face has been captured successfully.">
              <Frame>
                {step === 'submitting' ? (
                  <span role="status" aria-label="Submitting" className="absolute inset-0 flex items-center justify-center">
                    <TsrSpinner size={24} />
                  </span>
                ) : (
                  shot && <img data-shot alt="Your photo" src={shot} className="h-full w-full object-cover" />
                )}
              </Frame>
              <div className="flex items-center gap-5">
                <TsrButton data-act="identity-retake" disabled={step === 'submitting'} onClick={() => setStep('face')}>
                  Retake
                </TsrButton>
                <TsrButton type="primary" data-act="identity-submit" disabled={step === 'submitting'} onClick={() => setStep('submitting')}>
                  Submit
                </TsrButton>
              </div>
              <p className="t-p2 max-w-[496px] text-center text-[var(--tsr-text-primary)]">You can retake the photo if needed, or click {bold("'Submit'")} to proceed.</p>
            </Card>
          )}
          {step === 'submitted' && (
            <Card width={544} title="Face ID Submission" lead="Your Face ID was submitted successfully!">
              <span className="flex h-[333px] items-center justify-center">
                <img alt="" src={faceOk} className="h-[286px] w-[287px]" />
              </span>
              <p className="t-p2 text-center text-[var(--tsr-text-primary)]">Click {bold("'Next'")} to proceed.</p>
              <TsrButton type="primary" data-act="identity-next" onClick={() => setStep('voice')}>
                Next
              </TsrButton>
            </Card>
          )}
          {step === 'voice' && (
            <Card width={480} title="Voice ID" lead="A brief audio recording will be saved to help support a fair and secure assessment.">
              <img alt="" src={voiceId} className="h-[333px] w-[333px] max-w-full" />
              <p className="t-p2 text-center text-[var(--tsr-text-primary)]">Click {bold('Next')} to proceed.</p>
              <TsrButton type="primary" data-act="identity-next" onClick={() => setStep('talk')}>
                Next
              </TsrButton>
            </Card>
          )}
          {step === 'done' && (
            <Card width={480} title="Success!" lead="Voice baseline has successfully been captured.">
              <span className="relative flex h-[333px] w-[333px] max-w-full">
                <img alt="" src={voiceId} className="h-full w-full" />
                <span aria-hidden className="absolute bottom-[104px] right-[4px] flex h-16 w-16 items-center justify-center rounded-full bg-[var(--tsr-success-strong)] text-[var(--tsr-text-on-primary)] ring-4 ring-[var(--tsr-bg-surface)]">
                  <Fa name="o-check" size={36} />
                </span>
              </span>
              <p className="t-p2 text-center text-[var(--tsr-text-primary)]">Click {bold('Next')} to proceed.</p>
              <TsrButton type="primary" data-act="identity-next" onClick={onDone}>
                Next
              </TsrButton>
            </Card>
          )}
        </main>
      )}
    </div>
  )
}
