import { useLayoutEffect, useRef, useState } from 'react'
import { CANDIDATE, COMPANY, INVITE, ROLE, inviteDay } from './task'
import { IvyMark } from './Ivy'
import { Fa, TsrButton, TsrCheckbox, type FaName } from './tessera'

// Where the link in the invitation email opens. One half is a picture, the other says what the candidate has
// been invited to, each fact once and as something to look at more than to read: Ivy's own mark, three numbers,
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
  // On a phone (the page under 820 wide, by its own width) Start is not in the column: it is big, as wide as the
  // screen, and fixed at the bottom, in reach of a thumb whatever is scrolled.
  const page = useRef<HTMLElement>(null)
  const [narrow, setNarrow] = useState(false)
  useLayoutEffect(() => {
    const el = page.current
    if (!el) return
    const read = () => setNarrow(el.getBoundingClientRect().width < 820)
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const start = () => {
    if (agreed) return onStart()
    setMissed(true)
    box.current?.focus()
  }
  // Number and unit only, nothing under them. The day the link closes shows when the pointer rests on the last one.
  const numbers: { n: string; unit: string; tip?: string }[] = [
    { n: String(INVITE.minutes), unit: 'min' },
    { n: '3', unit: 'tickets' },
    { n: String(INVITE.days), unit: 'days left', tip: `Open until ${inviteDay()}` },
  ]
  const needs: [FaName, string][] = [
    ['o-computer-desktop', 'Laptop with Chrome or Edge'],
    ['o-microphone', 'Microphone'],
    ['o-video-camera', 'Camera'],
  ]
  return (
    // The page answers to its own width, not the window's: under 820 wide the halves stack, the picture a short
    // band on top and everything under it closer together, so on a phone Start is on the first screen.
    <main ref={page} data-landing={closed ? 'closed' : 'open'} className="@container absolute inset-0 z-40 flex flex-col bg-[var(--tsr-bg-surface)]">
      <div data-landing-scroll className="min-h-0 flex-1 overflow-auto">
      <div className="flex min-h-full @max-[819px]:flex-col">
      <section data-landing-picture aria-hidden className="flex flex-1 basis-1/2 items-center justify-center bg-[var(--tsr-bg-muted)] p-8 @max-[819px]:flex-none @max-[819px]:basis-auto @max-[819px]:py-4">
        <img src="/illustrations/working.svg" alt="" className={`w-full max-w-[440px] @max-[819px]:max-w-[150px] ${closed ? 'opacity-50 grayscale' : ''}`} />
      </section>
      <section className="flex flex-1 basis-1/2 flex-col justify-center border-l border-[var(--tsr-border-subtle)] px-12 py-10 @max-[819px]:justify-start @max-[819px]:border-l-0 @max-[819px]:border-t @max-[819px]:px-5 @max-[819px]:py-6">
        <div className="w-full max-w-[480px]">
          {/* Reading order, loudest first: the name of the assessment; who it is with; the three numbers; what to
              have at hand; then, apart from all of that, the one thing to do. Each level is a step quieter in
              size and colour, and only one rule divides the page: what to know from what to do. */}
          <p className="t-p3 mb-3 text-[var(--tsr-text-body)]">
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
              {/* Who it is with, as the title's second line: Ivy's mark, small, and her name. */}
              <p data-landing-ivy className="mt-3 flex items-center gap-2 t-p1 text-[var(--tsr-text-body)]">
                <IvyMark size={24} />
                With Ivy, an AI agent
              </p>
              {/* The three numbers of the invitation: the figure carries the weight, its unit is quiet. */}
              <dl data-landing-numbers className="mt-10 flex flex-wrap gap-x-10 gap-y-3 @max-[819px]:mt-6 @max-[819px]:gap-x-6">
                {numbers.map((x) => (
                  <div key={x.unit} data-number={x.unit} title={x.tip} className="flex items-baseline gap-1.5">
                    <dd className="t-n2 font-medium text-[var(--tsr-text-primary)]">{x.n}</dd>
                    <dt className="t-p2 text-[var(--tsr-text-body)]">{x.unit}</dt>
                  </div>
                ))}
              </dl>
              {/* What to have at hand: the quietest of the facts. */}
              <ul data-landing-needs className="mt-8 flex flex-wrap gap-x-5 gap-y-2 @max-[819px]:mt-5">
                {needs.map(([icon, label]) => (
                  <li key={label} className="flex items-center gap-1.5 t-p2 text-[var(--tsr-text-body)]">
                    <Fa name={icon} size={16} className="shrink-0 text-[var(--tsr-text-subtle)]" />
                    {label}
                  </li>
                ))}
              </ul>
              <div className="mt-10 border-t border-[var(--tsr-border-subtle)] pt-8 @max-[819px]:mt-6 @max-[819px]:pt-6">
                <button ref={box} type="button" role="checkbox" aria-checked={agreed} aria-invalid={missed && !agreed} aria-describedby={missed && !agreed ? 'landing-missed' : undefined} data-act="landing-agree" onClick={() => (setAgreed((v) => !v), setMissed(false))} className="t-focus flex min-h-6 items-start gap-2 rounded text-left">
                  <span className={`mt-0.5 flex rounded ${missed && !agreed ? 'ring-2 ring-[var(--tsr-error-strong)]' : ''}`}>
                    <TsrCheckbox on={agreed} />
                  </span>
                  <span className="t-p2 text-[var(--tsr-text-body)]">I agree to my camera, my voice and my work being recorded for the {COMPANY} hiring team.</span>
                </button>
                {missed && !agreed && (
                  <p id="landing-missed" role="alert" className="t-p3 mt-2 pl-6 text-[var(--tsr-error-strong)]">
                    Agree to the recording to start.
                  </p>
                )}
                {!narrow && (
                  <div className="mt-6">
                    <TsrButton type="primary" data-act="landing-start" onClick={start}>
                      Start
                    </TsrButton>
                  </div>
                )}
              </div>
            </>
          )}
          <p className="t-p3 mt-10 text-[var(--tsr-text-subtle)] @max-[819px]:mt-6">
            {closed ? 'For a new link' : 'Help'}: <a href={`mailto:${INVITE.help}`} className="text-[var(--tsr-interactive-link)] underline-offset-2 hover:underline">{INVITE.help}</a>
          </p>
        </div>
      </section>
      </div>
      </div>
      {/* The phone's Start: 52 high, across the screen, on a bar of its own under what scrolls. */}
      {narrow && !closed && (
        <div data-landing-bar className="shrink-0 border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] [&>button]:h-13 [&>button]:w-full [&>button]:justify-center [&>button]:rounded-xl [&>button]:text-[1rem]">
          <TsrButton type="primary" data-act="landing-start" onClick={start}>
            Start
          </TsrButton>
        </div>
      )}
    </main>
  )
}
