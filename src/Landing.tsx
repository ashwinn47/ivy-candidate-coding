import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { track, trackOnce } from './analytics'
import { COMPANY, INVITE, inviteDay } from './task'
import { LOOK, META, TAVUS_FACE } from './kind'
import { IVYS, PICK_IVY, keepIvy, readIvy, type IvyId } from './ivys'
import { IvyCards } from './IvyChoice'
import { setTavusFace } from './tavus'
import { IvyMark } from './Ivy'
import { Fa, TsrButton, TsrCheckbox, TsrModal, type FaName } from './tessera'

// Where the link in the invitation email opens. One half is a picture (Tessera's own illustration "Working");
// the other says what the candidate has been invited to: the assessment, how long it takes and when the
// invitation expires, and Start.
// Then one page of agreement, after the platform's own "Terms of Service & Consent" screen (Figma "V8 | Test
// Taker Experience" `nA3xzxZUUt4QcKcFUCONp9`, page "Enrollments (Web)", frame 4107:30746, the block 6289:28687):
// its title; a card with "What we collect" and, in a muted box, what this assessment captures of the candidate
// (which comes from how the test is set up) with the way to learn more; under a hairline the consent checkbox,
// the line that continuing agrees to the Terms & Conditions and the Privacy Policy, and "Accept and Continue",
// which is off until the box is ticked. Aswin asked for the terms, privacy and biometric consent to follow that
// file, and chose to restyle what the app has and add no step. So the agreement to the terms and the privacy
// policy is no longer a checkbox on the first page: it is the line on this one.
// Consent is asked once; a candidate who has given it before goes straight on to Ivy from the first page, which
// then carries the terms and privacy line itself.
// `closedDays`: the link closed that many days ago. There is then nothing to start, only who to write to.
// `priorConsent`: the day biometric consent was given before, or null for never (left out, it is read from this
// browser).
const CONSENT_KEY = 'ivy-biometric-consent'
const givenBefore = (): string | null => {
  try {
    return window.localStorage.getItem(CONSENT_KEY)
  } catch {
    return null
  }
}

export function Landing({ onStart, closedDays, priorConsent }: { onStart: () => void; closedDays?: number; priorConsent?: string | null }) {
  const closed = closedDays !== undefined
  // The page under 820 wide, by its own width, is a phone: the halves stack and the one thing to press is big
  // and fixed at the bottom.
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

  const [view, setView] = useState<'invite' | 'biometric' | 'declined' | 'ivy'>('invite')
  // Pick your Ivy (v322, UX-1356 item 6): in Coding 4 the candidate chooses her face before the call starts, so she
  // joins as that face and nothing reconnects.
  const [ivy, setIvy] = useState<IvyId>(() => readIvy().id)
  const chooseIvy = () => {
    keepIvy(ivy)
    setTavusFace(IVYS.find((v) => v.id === ivy)!.face)
    track('Ivy Chosen', { ivy })
    proceed()
  }
  const [turning, setTurning] = useState(false)
  const go = (v: typeof view) => (setTurning(true), window.setTimeout(() => (setView(v), setTurning(false)), 200))
  const [bio, setBio] = useState(false)
  const prior = priorConsent === undefined ? givenBefore() : priorConsent
  const asksBiometric = INVITE.captures.length > 0 && !prior
  const [doc, setDoc] = useState<null | 'Privacy Policy' | 'Terms & Conditions'>(null)
  // Reported: that the page was seen (or seen after the invitation closed), each agreement, and the start.
  useEffect(() => {
    trackOnce('Landing Viewed', { expired: closedDays !== undefined, prior_biometric_consent: !!prior })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Start opens the choice of Ivy first where there is one (Coding 4, v323), then the agreements, then the call.
  const start = () => (PICK_IVY ? go('ivy') : proceed())
  const proceed = () => {
    if (asksBiometric) return (track('Biometric Consent Asked'), go('biometric'))
    track('Terms Agreed')
    track('Assessment Started', { biometric_consent: 'given before' })
    onStart()
  }
  const consent = () => {
    if (!bio) return
    track('Terms Agreed')
    track('Biometric Consent Given')
    track('Assessment Started', { biometric_consent: 'given now' })
    try {
      window.localStorage.setItem(CONSENT_KEY, new Date().toISOString())
    } catch {
      // A private window may refuse storage; consent is then asked again next time.
    }
    onStart()
  }
  const act = view === 'invite' ? { label: 'Start', hook: 'landing-start', press: start, off: false } : view === 'biometric' ? { label: 'Accept and Continue', hook: 'landing-continue', press: consent, off: !bio } : view === 'ivy' ? { label: 'Continue', hook: 'landing-ivy-continue', press: chooseIvy, off: false } : null
  const button = act && (
    <TsrButton type="primary" data-act={act.hook} disabled={act.off} onClick={act.press}>
      {act.label}
    </TsrButton>
  )
  // A checkbox and what it says: the box is as high as a line of the text (20), with the mark in its middle, so
  // the two sit level.
  const check = (on: boolean, flip: () => void, hook: string, why: string, children: React.ReactNode) => (
    <div className="flex items-start gap-2">
      <button type="button" role="checkbox" aria-checked={on} aria-label={why} data-act={hook} onClick={flip} className="t-focus flex h-5 w-5 shrink-0 items-center justify-center rounded">
        <TsrCheckbox on={on} />
      </button>
      <span className="t-p2 text-[var(--tsr-text-tertiary)]">{children}</span>
    </div>
  )
  const link = (name: 'Privacy Policy' | 'Terms & Conditions', label: string = name) => (
    <button type="button" data-doc={name} onClick={() => setDoc(name)} className="t-focus rounded text-[var(--tsr-interactive-link)] underline underline-offset-2">
      {label}
    </button>
  )
  // The platform's line: going on is agreeing to both. It is on the page whose button takes the candidate in.
  const agrees = (
    <p data-landing-agrees className="t-p3 text-[var(--tsr-text-subtle)]">
      By continuing, you agree to our {link('Terms & Conditions')} and {link('Privacy Policy')}.
    </p>
  )

  return (
    <main ref={page} data-landing={closed ? 'closed' : view} className="@container absolute inset-0 z-40 flex flex-col bg-[var(--tsr-bg-surface)]">
      <div data-landing-scroll className="min-h-0 flex-1 overflow-auto">
        {/* --pic is the side of the picture: as wide as its half and as high as the window allow, up to 600. The
            words beside it are given the same height (see below), so it is worked out here for both. */}
        <div className="flex min-h-full [--pic:min(600px,calc(100dvh-14rem),calc(50cqw-4rem))] @max-[819px]:flex-col">
          {/* The picture. It stays where it is from one page to the next, in the middle of its half. */}
          <section data-landing-picture aria-hidden className="flex flex-1 basis-1/2 items-center justify-center bg-[var(--tsr-bg-muted)] p-8 @max-[819px]:flex-none @max-[819px]:basis-auto @max-[819px]:py-4">
            <img src="/illustrations/working.svg" alt="" className={`w-full max-w-[var(--pic)] @max-[819px]:max-w-[150px] ${closed ? 'opacity-50 grayscale' : ''}`} />
          </section>
          {/* The words. They are a little closer to the picture than the middle of their half, and in the middle
              of the half from top to bottom, level with the picture (Aswin: "move a little closer to the asset
              and fill the content vertically and center align it vertically with the asset"). Type and buttons are Tessera's own, at their own sizes (Aswin: "use only
              tessera button and typography"; a larger title and button tried in v206 were not). Spreading the
              same words over the picture's whole height was tried first and he did not like it ("nope, not
              good"). The two empty parts over and under the words are equal, and Help is at the foot of the
              lower one, so the words stay level with the picture. */}
          <section className="flex flex-1 basis-1/2 flex-col border-l border-[var(--tsr-border-subtle)] py-6 [@media(max-height:640px)]:py-3 pr-12 pl-[clamp(3rem,6cqw,6rem)] @max-[819px]:border-l-0 @max-[819px]:border-t @max-[819px]:px-5 @max-[819px]:py-6">
            <div aria-hidden className="min-h-14 flex-1 [@media(max-height:640px)]:min-h-2 @max-[819px]:hidden" />
            <div className={`w-full transition-opacity duration-200 ease-out ${view === 'biometric' || view === 'ivy' ? 'max-w-[560px]' : 'max-w-[480px]'} ${turning ? 'opacity-0' : 'opacity-100'}`}>
              {closed ? (
                <>
                  <h1 className={`${narrow ? 't-h2' : 't-h1'} text-[var(--tsr-text-primary)]`}>{META.title}</h1>
                  <p data-landing-closed className="mt-6 flex items-center gap-2 t-p2 text-[var(--tsr-text-body)]">
                    <Fa name="o-lock-closed" size={16} className="shrink-0 text-[var(--tsr-text-subtle)]" />
                    This invitation expired on {inviteDay(-closedDays)}.
                  </p>
                </>
              ) : view === 'invite' ? (
                <>
                  {/* Who is inviting: the company, as its logo, is in the bar over the page. */}
                  <h1 className={`${narrow ? 't-h2' : 't-h1'} text-[var(--tsr-text-primary)]`}>{META.title}</h1>
                  <p data-landing-ivy className="mt-3 flex items-center gap-2 t-p1 text-[var(--tsr-text-body)]">
                    {/* In the avatar versions, her face (v272, a still of the Tavus "Ivy" face: no call is started for it). */}
                    {LOOK === 'video' ? <img data-landing-ivy-face src={PICK_IVY ? `/ivys/${readIvy().id}.jpg` : TAVUS_FACE ? '/ivy-face-coding4.jpg' : '/ivy-face.webp'} alt="" width={24} height={24} className="h-6 w-6 shrink-0 rounded-full object-cover" /> : <IvyMark size={24} />}
                    With Ivy, an AI agent
                  </p>
                  {/* How long it takes, and the day the invitation runs out. Each says what it is in a quiet line
                      above, and each value is in one size and one weight from its first word to its last: no
                      large figure beside a small unit. */}
                  <dl data-landing-numbers className={`flex flex-wrap gap-y-4 ${narrow ? 'mt-6 gap-x-8' : 'mt-10 gap-x-12'}`}>
                    <div data-number="duration" className="flex flex-col gap-1">
                      <dt className={`${narrow ? 't-p3' : 't-p2'} text-[var(--tsr-text-body)]`}>Duration</dt>
                      <dd className={`${narrow ? 't-h3' : 't-h2'} text-[var(--tsr-text-primary)]`}>{META.minutes} minutes</dd>
                    </div>
                    <div data-number="expires" className="flex flex-col gap-1">
                      <dt className={`${narrow ? 't-p3' : 't-p2'} text-[var(--tsr-text-body)]`}>Invitation expires in {INVITE.days} days</dt>
                      <dd className={`${narrow ? 't-h3' : 't-h2'} text-[var(--tsr-text-primary)]`}>{inviteDay()}</dd>
                    </div>
                  </dl>
                  {/* 24 over the rule and 24 under it (they were 40 and 32: Aswin, "too much spacing"). Start is
                      Tessera's own primary button, as it is (Aswin: "use only tessera button and typography"). */}
                  <div data-landing-go className="mt-6 border-t border-[var(--tsr-border-subtle)] pt-6">
                    {/* With consent given before, this is the page that takes the candidate in, so the line is here. */}
                    {!asksBiometric && <div className="mb-4">{agrees}</div>}
                    {!narrow && button}
                  </div>
                </>
              ) : view === 'ivy' ? (
                <div data-landing-ivy-choice className="flex flex-col gap-6">
                  <div className="flex flex-col gap-1">
                    <h1 className="t-h3 text-[var(--tsr-text-primary)]">Choose your Ivy</h1>
                    <p className="t-p2 text-[var(--tsr-text-body)]">Each has a voice of their own. Double-click Ivy later to change.</p>
                  </div>
                  <IvyCards chosen={ivy} onPick={setIvy} cols={narrow ? 2 : 3} sample />
                  {!narrow && <div>{button}</div>}
                </div>
              ) : view === 'biometric' ? (
                // On a short window (under 640 high) the consent is tighter, so it fits with no scrolling (v222).
                <div data-landing-consent className="flex flex-col gap-4 [@media(max-height:640px)]:gap-2">
                  <h1 className="t-h3 text-[var(--tsr-text-primary)]">Terms of Service & Consent</h1>
                  <div className="flex flex-col gap-4 rounded-lg border border-[var(--tsr-border-subtle)] p-6 [@media(max-height:640px)]:gap-2 [@media(max-height:640px)]:p-4 @max-[819px]:p-4">
                    <h2 className="t-h5 text-[var(--tsr-text-primary)]">What we collect</h2>
                    <div className="flex flex-col gap-2 rounded-lg bg-[var(--tsr-bg-muted)] p-4 [@media(max-height:640px)]:gap-1 [@media(max-height:640px)]:px-4 [@media(max-height:640px)]:py-3">
                      <h3 className="t-h5 text-[var(--tsr-interactive-link)]">From your session</h3>
                      <ul data-landing-captures className="flex flex-col gap-2 [@media(max-height:640px)]:gap-1">
                        {INVITE.captures.map((c, i) => (
                          <li key={c} className="flex items-start gap-2.5 t-p1 text-[var(--tsr-text-primary)]">
                            <Fa name={(['o-video-camera', 'o-microphone', 'o-computer-desktop'] as FaName[])[i] ?? 'o-eye'} size={16} className="mt-1 shrink-0 [@media(max-height:640px)]:mt-0.5" />
                            {c}
                          </li>
                        ))}
                      </ul>
                      <p data-consent-note className="t-p1 text-[var(--tsr-text-primary)]">
                        They are recorded for the {COMPANY} hiring team. To learn more about the data we collect, {link('Privacy Policy', 'click here')}.
                      </p>
                    </div>
                    <div className="border-t border-[var(--tsr-border-subtle)]" />
                    <div className="flex flex-col gap-2">
                      {check(bio, () => setBio((v) => !v), 'landing-biometric-agree', 'Give your consent to continue.', <>I consent to this being recorded.</>)}
                      {agrees}
                      <div className="flex items-center gap-3">
                        {!narrow && button}
                        <TsrButton data-act="landing-decline" onClick={() => (track('Biometric Consent Declined'), go('declined'))}>
                          I do not consent
                        </TsrButton>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <p className="t-p3 mb-3 text-[var(--tsr-text-body)]">{META.title}</p>
                  <h1 className={`${narrow ? 't-h2' : 't-h1'} text-[var(--tsr-text-primary)]`}>You did not give consent</h1>
                  <p data-landing-declined className="mt-3 t-p1 text-[var(--tsr-text-body)]">This assessment cannot be taken without it. Nothing has been recorded.</p>
                  <div className="mt-8">
                    <TsrButton data-act="landing-back" onClick={() => go('biometric')}>
                      Go back
                    </TsrButton>
                  </div>
                </>
              )}
              {/* On a closed invitation, who to write to is the one thing left to do, so it stays under the words. */}
              {closed && (
                <p data-landing-help className="t-p3 mt-10 text-[var(--tsr-text-subtle)] @max-[819px]:mt-6">
                  For a new invitation: <a href={`mailto:${INVITE.help}`} className="text-[var(--tsr-interactive-link)] underline-offset-2 hover:underline">{INVITE.help}</a>
                </p>
              )}
            </div>
            {/* Help is at the foot of the half, under everything, in line with the words (Aswin: "move this to the
                bottom"). */}
            <div className="flex min-h-14 flex-1 flex-col justify-end [@media(max-height:640px)]:min-h-6 @max-[819px]:min-h-0 @max-[819px]:pt-6">
              {!closed && (
                <p data-landing-help className="t-p3 text-[var(--tsr-text-subtle)]">
                  Help: <a href={`mailto:${INVITE.help}`} className="text-[var(--tsr-interactive-link)] underline-offset-2 hover:underline">{INVITE.help}</a>
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
      {/* The phone's one thing to press: 52 high, across the screen, on a bar of its own under what scrolls. */}
      {narrow && !closed && button && (
        <div data-landing-bar className="shrink-0 border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] [&>button]:w-full [&>button]:justify-center">
          {button}
        </div>
      )}
      {doc && (
        <TsrModal title={doc} onClose={() => setDoc(null)}>
          <p data-doc-body className="t-p2 text-[var(--tsr-text-body)]">The {doc} is the platform's own text and is the same for every assessment. It is not part of this prototype.</p>
        </TsrModal>
      )}
    </main>
  )
}
