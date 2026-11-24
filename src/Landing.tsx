import { useRef, useState } from 'react'
import { CANDIDATE, COMPANY, INVITE, ROLE, inviteDay } from './task'
import { IvyMark } from './Ivy'
import { Fa, TsrButton, TsrCheckbox, type FaName } from './tessera'

// Where the link in the invitation email opens. One half is a picture, the other says what the candidate has
// been invited to, each fact once and as something to look at more than to read: three numbers, Ivy's own mark,
// the three things to have at hand. The candidate agrees to the recording here and presses Start, which hands
// over to Ivy for the set-up. No device is touched on this page.
// The picture is Tessera's own: "Working", from the Repository page of the Illustrations file.
// `closedDays`: the link closed that many days ago. There is then nothing to start, only who to write to.
export function Landing({ onStart, closedDays }: { onStart: () => void; closedDays?: number }) {
  const closed = closedDays !== undefined
  const [agreed, setAgreed] = useState(false)
  // Start pressed without agreeing: the checkbox says what is missing and takes the focus.
  const [missed, setMissed] = useState(false)
  const box = useRef<HTMLButtonElement>(null)
  const start = () => {
    if (agreed) return onStart()
    setMissed(true)
    box.current?.focus()
  }
  const numbers: { n: string; unit: string; note: string }[] = [
    { n: String(INVITE.minutes), unit: 'min', note: 'In one sitting' },
    { n: '3', unit: 'tickets', note: 'One small React project' },
    { n: String(INVITE.days), unit: 'days left', note: `Open until ${inviteDay()}` },
  ]
  const needs: [FaName, string][] = [
    ['o-computer-desktop', 'Laptop with Chrome or Edge'],
    ['o-microphone', 'Microphone'],
    ['o-video-camera', 'Camera'],
  ]
  return (
    <main data-landing={closed ? 'closed' : 'open'} className="absolute inset-0 z-40 flex overflow-auto bg-[var(--tsr-bg-surface)] max-[819px]:flex-col">
      <section data-landing-picture aria-hidden className="flex flex-1 basis-1/2 items-center justify-center bg-[var(--tsr-bg-muted)] p-8 max-[819px]:flex-none max-[819px]:basis-auto max-[819px]:py-6">
        <img src="/illustrations/working.svg" alt="" className={`w-full max-w-[440px] max-[819px]:max-w-[220px] ${closed ? 'opacity-50 grayscale' : ''}`} />
      </section>
      <section className="flex flex-1 basis-1/2 flex-col justify-center border-l border-[var(--tsr-border-subtle)] px-12 py-10 max-[819px]:flex-none max-[819px]:basis-auto max-[819px]:justify-start max-[819px]:border-l-0 max-[819px]:border-t max-[819px]:px-5 max-[819px]:py-6">
        <div className="w-full max-w-[480px]">
          <p className="t-p3 mb-4 text-[var(--tsr-text-body)]">
            {COMPANY} invited {CANDIDATE.name}
          </p>
          <h1 className="setup-line text-[var(--tsr-text-primary)]">{ROLE} coding assessment</h1>
          {closed ? (
            <p data-landing-closed className="mt-6 flex items-center gap-2 t-p2 text-[var(--tsr-text-body)]">
              <Fa name="o-lock-closed" size={16} className="shrink-0 text-[var(--tsr-text-subtle)]" />
              This link closed on {inviteDay(-closedDays)}.
            </p>
          ) : (
            <>
              {/* The three numbers of the invitation. */}
              <dl data-landing-numbers className="mt-8 grid grid-cols-3 border-y border-[var(--tsr-border-subtle)]">
                {numbers.map((x, i) => (
                  <div key={x.unit} data-number={x.unit} className={`flex flex-col gap-0.5 py-4 ${i ? 'border-l border-[var(--tsr-border-subtle)] pl-4' : ''} ${i < 2 ? 'pr-4' : ''}`}>
                    <dd className="flex items-baseline gap-1.5 text-[var(--tsr-text-primary)]">
                      <span className="t-n2 font-medium">{x.n}</span>
                      <span className="t-l1">{x.unit}</span>
                    </dd>
                    <dt className="t-p3 text-[var(--tsr-text-body)]">{x.note}</dt>
                  </div>
                ))}
              </dl>
              {/* Who it is with: Ivy's mark, as she appears for the rest of the session. */}
              <div data-landing-ivy className="mt-6 flex items-center gap-3">
                <IvyMark size={40} />
                <span className="flex flex-col">
                  <span className="t-l1 text-[var(--tsr-text-primary)]">With Ivy, an AI agent</span>
                  <span className="t-p3 text-[var(--tsr-text-body)]">She speaks, listens and asks a few questions</span>
                </span>
              </div>
              {/* What to have at hand. */}
              <ul data-landing-needs className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
                {needs.map(([icon, label]) => (
                  <li key={label} className="flex items-center gap-2 t-p2 text-[var(--tsr-text-primary)]">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--tsr-bg-muted)] text-[var(--tsr-text-body)]">
                      <Fa name={icon} size={16} />
                    </span>
                    {label}
                  </li>
                ))}
              </ul>
              <div className="mt-8 border-t border-[var(--tsr-border-subtle)] pt-6">
                <button ref={box} type="button" role="checkbox" aria-checked={agreed} aria-invalid={missed && !agreed} aria-describedby={missed && !agreed ? 'landing-missed' : undefined} data-act="landing-agree" onClick={() => (setAgreed((v) => !v), setMissed(false))} className="t-focus flex min-h-6 items-start gap-2 rounded text-left">
                  <span className={`mt-0.5 flex rounded ${missed && !agreed ? 'ring-2 ring-[var(--tsr-error-strong)]' : ''}`}>
                    <TsrCheckbox on={agreed} />
                  </span>
                  <span className="t-p2 text-[var(--tsr-text-primary)]">I agree to my camera, my voice and my work being recorded for the {COMPANY} hiring team.</span>
                </button>
                {missed && !agreed && (
                  <p id="landing-missed" role="alert" className="t-p3 mt-2 pl-6 text-[var(--tsr-error-strong)]">
                    Agree to the recording to start.
                  </p>
                )}
                <div className="mt-5">
                  <TsrButton type="primary" data-act="landing-start" onClick={start}>
                    Start
                  </TsrButton>
                </div>
              </div>
            </>
          )}
          <p className="t-p3 mt-8 text-[var(--tsr-text-body)]">
            {closed ? 'For a new link' : 'Help'}: <a href={`mailto:${INVITE.help}`} className="text-[var(--tsr-interactive-link)] underline-offset-2 hover:underline">{INVITE.help}</a>
          </p>
        </div>
      </section>
    </main>
  )
}
