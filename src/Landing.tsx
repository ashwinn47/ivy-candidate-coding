import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { COMPANY, INVITE, ROLE, inviteDay } from './task'
import { CompanyLogo } from './Brand'
import { IvyMark } from './Ivy'
import { browserKind } from './PermissionHelp'
import { Fa, TsrButton, TsrCheckbox, TsrModal, type FaName } from './tessera'

// Where the link in the invitation email opens. One half is the company's logo; the other says what the candidate
// has been invited to: who invites them, the assessment, how long it takes, when the invitation expires, and what
// they need, each with where it stands on this computer. To start they agree to the Privacy Policy and the Terms
// and Conditions, which is always asked and always in these words.
// Biometric consent is a page of its own, right after: what this assessment captures of them, which comes from
// how the test is set up. It is asked once; a candidate who has given it before is told so and goes straight on.
// `closedDays`: the link closed that many days ago. There is then nothing to start, only who to write to.
// `priorConsent`: the day biometric consent was given before, or null for never (left out, it is read from this
// browser); `needs` fixes how the four requirements stand, for looking at each state.

// How a requirement stands: met, not known yet, being asked for, refused, or not there.
export type NeedState = 'ok' | 'unknown' | 'asking' | 'blocked' | 'missing'
type NeedKey = 'device' | 'browser' | 'microphone' | 'camera'
const CONSENT_KEY = 'ivy-biometric-consent'
const givenBefore = (): string | null => {
  try {
    return window.localStorage.getItem(CONSENT_KEY)
  } catch {
    return null
  }
}
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

// A device the browser gives only with permission: how it stands now, and asking for it.
function usePermission(kind: 'microphone' | 'camera', fixed?: NeedState): [NeedState, () => void] {
  const [state, setState] = useState<NeedState>(fixed ?? 'unknown')
  useEffect(() => {
    if (fixed) return
    let on = true
    let status: PermissionStatus | null = null
    const read = () => on && status && setState(status.state === 'granted' ? 'ok' : status.state === 'denied' ? 'blocked' : 'unknown')
    // Not every browser answers this question; where it does not, the requirement stays "not known yet".
    navigator.permissions
      ?.query({ name: kind as PermissionName })
      .then((s) => ((status = s), read(), s.addEventListener('change', read)))
      .catch(() => {})
    return () => ((on = false), status?.removeEventListener('change', read))
  }, [kind, fixed])
  const allow = async () => {
    setState('asking')
    try {
      const m = await navigator.mediaDevices.getUserMedia(kind === 'microphone' ? { audio: true } : { video: true })
      m.getTracks().forEach((t) => t.stop())
      setState('ok')
    } catch (e) {
      const name = (e as DOMException)?.name
      setState(name === 'NotFoundError' || name === 'OverconstrainedError' ? 'missing' : 'blocked')
    }
  }
  return [state, () => void allow()]
}

const GLYPH: Record<NeedState, { icon: FaName; tone: string; says: string }> = {
  ok: { icon: 'o-check-circle', tone: 'text-[var(--tsr-success-strong)]', says: 'Ready' },
  unknown: { icon: 'o-question-mark-circle', tone: 'text-[var(--tsr-text-subtle)]', says: 'Not known yet' },
  asking: { icon: 'o-question-mark-circle', tone: 'text-[var(--tsr-text-subtle)]', says: 'Waiting for your browser' },
  blocked: { icon: 'o-x-circle', tone: 'text-[var(--tsr-error-strong)]', says: 'Blocked in this browser' },
  missing: { icon: 'o-x-circle', tone: 'text-[var(--tsr-error-strong)]', says: 'Not found' },
}

export function Landing({ onStart, closedDays, priorConsent, needs }: { onStart: () => void; closedDays?: number; priorConsent?: string | null; needs?: Partial<Record<NeedKey, NeedState>> }) {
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

  // The requirements, each with where it stands. The computer and the browser can be told at once; the
  // microphone and the camera are known only if the browser already allows them, and can be allowed here.
  const browser = browserKind()
  const device: NeedState = needs?.device ?? (browser === 'ios' || browser === 'android' ? 'missing' : 'ok')
  const browserOk: NeedState = needs?.browser ?? (browser === 'chromium' ? 'ok' : 'unknown')
  const [mic, allowMic] = usePermission('microphone', needs?.microphone)
  const [cam, allowCam] = usePermission('camera', needs?.camera)
  const list: { key: NeedKey; label: string; state: NeedState; allow?: () => void; note?: string }[] = [
    { key: 'device', label: 'Laptop or desktop', state: device, note: device === 'missing' ? 'This is a phone or tablet' : undefined },
    { key: 'browser', label: 'Chrome or Edge', state: browserOk, note: browserOk === 'unknown' ? 'Another browser may work' : undefined },
    { key: 'microphone', label: 'Microphone', state: mic, allow: allowMic },
    { key: 'camera', label: 'Camera', state: cam, allow: allowCam },
  ]

  // Two things are agreed to, on two pages: the Privacy Policy and Terms and Conditions here, then the biometric
  // consent, unless it was given before.
  const [view, setView] = useState<'invite' | 'biometric' | 'declined'>('invite')
  const [turning, setTurning] = useState(false)
  const go = (v: typeof view) => (setTurning(true), window.setTimeout(() => (setView(v), setTurning(false)), 200))
  const [terms, setTerms] = useState(false)
  const [bio, setBio] = useState(false)
  const [missed, setMissed] = useState(false)
  const box = useRef<HTMLButtonElement>(null)
  const prior = priorConsent === undefined ? givenBefore() : priorConsent
  const asksBiometric = INVITE.captures.length > 0 && !prior
  const [doc, setDoc] = useState<null | 'Privacy Policy' | 'Terms and Conditions'>(null)
  const refuse = () => (setMissed(true), box.current?.focus())
  const start = () => {
    if (!terms) return refuse()
    setMissed(false)
    if (asksBiometric) return go('biometric')
    onStart()
  }
  const consent = () => {
    if (!bio) return refuse()
    try {
      window.localStorage.setItem(CONSENT_KEY, new Date().toISOString())
    } catch {
      // A private window may refuse storage; consent is then asked again next time.
    }
    onStart()
  }
  const act = view === 'invite' ? { label: 'Start', hook: 'landing-start', press: start } : view === 'biometric' ? { label: 'Continue', hook: 'landing-continue', press: consent } : null
  const button = act && (
    <TsrButton type="primary" data-act={act.hook} onClick={act.press}>
      {act.label}
    </TsrButton>
  )
  const check = (on: boolean, flip: () => void, hook: string, why: string, children: React.ReactNode) => (
    <>
      <div className="flex items-start gap-2">
        <button ref={box} type="button" role="checkbox" aria-checked={on} aria-invalid={missed && !on} aria-describedby={missed && !on ? 'landing-missed' : undefined} aria-label={why} data-act={hook} onClick={() => (flip(), setMissed(false))} className="t-focus mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded">
          <span className={`flex rounded ${missed && !on ? 'ring-2 ring-[var(--tsr-error-strong)]' : ''}`}>
            <TsrCheckbox on={on} />
          </span>
        </button>
        <span className="t-p2 text-[var(--tsr-text-body)]">{children}</span>
      </div>
      {missed && !on && (
        <p id="landing-missed" role="alert" className="t-p3 mt-2 pl-7 text-[var(--tsr-error-strong)]">
          {why}
        </p>
      )}
    </>
  )
  const link = (name: 'Privacy Policy' | 'Terms and Conditions') => (
    <button type="button" data-doc={name} onClick={() => setDoc(name)} className="t-focus rounded text-[var(--tsr-interactive-link)] underline-offset-2 hover:underline">
      {name}
    </button>
  )

  return (
    <main ref={page} data-landing={closed ? 'closed' : view} className="@container absolute inset-0 z-40 flex flex-col bg-[var(--tsr-bg-surface)]">
      <div data-landing-scroll className="min-h-0 flex-1 overflow-auto">
        <div className="flex min-h-full @max-[819px]:flex-col">
          {/* The company, as its logo: who is inviting. It stays where it is from one page to the next. */}
          <section data-landing-picture className="flex flex-1 basis-1/2 items-center justify-center bg-[var(--tsr-bg-muted)] p-8 @max-[819px]:flex-none @max-[819px]:basis-auto @max-[819px]:justify-start @max-[819px]:px-5 @max-[819px]:py-5">
            <span className={closed ? 'opacity-50 grayscale' : ''}>
              <CompanyLogo size={narrow ? 36 : 88} />
            </span>
          </section>
          <section className="flex flex-1 basis-1/2 flex-col justify-center border-l border-[var(--tsr-border-subtle)] px-12 py-10 @max-[819px]:justify-start @max-[819px]:border-l-0 @max-[819px]:border-t @max-[819px]:px-5 @max-[819px]:py-6">
            <div className={`w-full max-w-[480px] transition-opacity duration-200 ease-out ${turning ? 'opacity-0' : 'opacity-100'}`}>
              {closed ? (
                <>
                  <p className="t-p3 mb-3 text-[var(--tsr-text-body)]">{COMPANY} invited you</p>
                  <h1 className="setup-line text-[var(--tsr-text-primary)]">{ROLE} coding assessment</h1>
                  <p data-landing-closed className="mt-6 flex items-center gap-2 t-p2 text-[var(--tsr-text-body)]">
                    <Fa name="o-lock-closed" size={16} className="shrink-0 text-[var(--tsr-text-subtle)]" />
                    This invitation expired on {inviteDay(-closedDays)}.
                  </p>
                </>
              ) : view === 'invite' ? (
                <>
                  <p className="t-p3 mb-3 text-[var(--tsr-text-body)]">{COMPANY} invites you</p>
                  <h1 className="setup-line text-[var(--tsr-text-primary)]">{ROLE} coding assessment</h1>
                  <p data-landing-ivy className="mt-3 flex items-center gap-2 t-p1 text-[var(--tsr-text-body)]">
                    <IvyMark size={24} />
                    With Ivy, an AI agent
                  </p>
                  {/* How long it takes, and the day the invitation runs out. Each figure says what it is. */}
                  <dl data-landing-numbers className="mt-10 flex flex-wrap gap-x-12 gap-y-4 @max-[819px]:mt-6 @max-[819px]:gap-x-8">
                    <div data-number="duration" className="flex flex-col gap-1">
                      <dt className="t-p3 text-[var(--tsr-text-body)]">Duration</dt>
                      <dd className="flex items-baseline gap-1.5">
                        <span className="t-n2 font-medium text-[var(--tsr-text-primary)]">{INVITE.minutes}</span>
                        <span className="t-p2 text-[var(--tsr-text-body)]">minutes</span>
                      </dd>
                    </div>
                    <div data-number="expires" className="flex flex-col gap-1">
                      <dt className="t-p3 text-[var(--tsr-text-body)]">Invitation expires</dt>
                      <dd className="flex items-baseline gap-1.5">
                        <span className="t-n2 font-medium text-[var(--tsr-text-primary)]">{inviteDay()}</span>
                        <span className="t-p2 text-[var(--tsr-text-body)]">in {INVITE.days} days</span>
                      </dd>
                    </div>
                  </dl>
                  {/* What is needed, as a checklist: a tick for what is there, a question mark for what is not
                      known yet (with Allow, where the browser has to be asked), a cross for what is missing. */}
                  <div className="mt-8 @max-[819px]:mt-6">
                    <p className="t-p3 mb-2 text-[var(--tsr-text-body)]">You need</p>
                    <ul data-landing-needs className="grid grid-cols-2 gap-x-6 gap-y-2 @max-[479px]:grid-cols-1">
                      {list.map((n) => (
                        <li key={n.key} data-need={n.key} data-state={n.state} className="flex min-h-6 items-center gap-2 t-p2">
                          <Fa name={GLYPH[n.state].icon} size={18} className={`shrink-0 ${GLYPH[n.state].tone}`} />
                          <span className="text-[var(--tsr-text-primary)]">{n.label}</span>
                          {/* Said for a screen reader where the mark alone carries it. */}
                          {(n.state === 'ok' || (n.state === 'unknown' && !n.note)) && <span className="sr-only">: {GLYPH[n.state].says}</span>}
                          {n.allow && n.state === 'unknown' && (
                            <button type="button" data-allow={n.key} onClick={n.allow} className="t-focus t-l1 rounded text-[var(--tsr-interactive-link)] underline-offset-2 hover:underline">
                              Allow
                            </button>
                          )}
                          {n.state === 'asking' && <span className="t-p3 text-[var(--tsr-text-body)]">Waiting for your browser</span>}
                          {(n.state === 'blocked' || n.state === 'missing') && <span className="t-p3 text-[var(--tsr-error-strong)]">{n.note ?? GLYPH[n.state].says}</span>}
                          {n.state === 'unknown' && !n.allow && n.note && <span className="t-p3 text-[var(--tsr-text-body)]">{n.note}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-10 border-t border-[var(--tsr-border-subtle)] pt-8 @max-[819px]:mt-6 @max-[819px]:pt-6">
                    {check(terms, () => setTerms((v) => !v), 'landing-agree', 'Agree to the Privacy Policy and the Terms and Conditions to start.', (
                      <>
                        I agree to the {link('Privacy Policy')} and the {link('Terms and Conditions')}.
                      </>
                    ))}
                    {/* Biometric consent given before: said here, and not asked again. */}
                    {prior && INVITE.captures.length > 0 && (
                      <p data-landing-prior className="mt-3 flex items-center gap-2 pl-7 t-p3 text-[var(--tsr-text-body)]">
                        <Fa name="o-check-circle" size={14} className="shrink-0 text-[var(--tsr-success-strong)]" />
                        Biometric consent given on {day(prior)}
                      </p>
                    )}
                    {!narrow && <div className="mt-6">{button}</div>}
                  </div>
                </>
              ) : view === 'biometric' ? (
                <>
                  <p className="t-p3 mb-3 text-[var(--tsr-text-body)]">{ROLE} coding assessment</p>
                  <h1 className="setup-line text-[var(--tsr-text-primary)]">Biometric consent</h1>
                  <p className="mt-3 t-p1 text-[var(--tsr-text-body)]">This assessment records, for the {COMPANY} hiring team:</p>
                  <ul data-landing-captures className="mt-6 flex flex-col gap-3">
                    {INVITE.captures.map((c, i) => (
                      <li key={c} className="flex items-center gap-3 t-p2 text-[var(--tsr-text-primary)]">
                        <Fa name={(['o-video-camera', 'o-microphone', 'o-computer-desktop'] as FaName[])[i] ?? 'o-eye'} size={18} className="shrink-0 text-[var(--tsr-text-subtle)]" />
                        {c}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-10 border-t border-[var(--tsr-border-subtle)] pt-8 @max-[819px]:mt-6 @max-[819px]:pt-6">
                    {check(bio, () => setBio((v) => !v), 'landing-biometric-agree', 'Give your consent to continue.', <>I consent to this being recorded.</>)}
                    <div className="mt-6 flex items-center gap-3">
                      {!narrow && button}
                      <TsrButton data-act="landing-decline" onClick={() => go('declined')}>
                        I do not consent
                      </TsrButton>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <p className="t-p3 mb-3 text-[var(--tsr-text-body)]">{ROLE} coding assessment</p>
                  <h1 className="setup-line text-[var(--tsr-text-primary)]">You did not give consent</h1>
                  <p data-landing-declined className="mt-3 t-p1 text-[var(--tsr-text-body)]">This assessment cannot be taken without it. Nothing has been recorded.</p>
                  <div className="mt-8">
                    <TsrButton data-act="landing-back" onClick={() => go('biometric')}>
                      Go back
                    </TsrButton>
                  </div>
                </>
              )}
              <p className="t-p3 mt-10 text-[var(--tsr-text-subtle)] @max-[819px]:mt-6">
                {closed ? 'For a new invitation' : 'Help'}: <a href={`mailto:${INVITE.help}`} className="text-[var(--tsr-interactive-link)] underline-offset-2 hover:underline">{INVITE.help}</a>
              </p>
            </div>
          </section>
        </div>
      </div>
      {/* The phone's one thing to press: 52 high, across the screen, on a bar of its own under what scrolls. */}
      {narrow && !closed && button && (
        <div data-landing-bar className="shrink-0 border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] [&>button]:h-13 [&>button]:w-full [&>button]:justify-center [&>button]:rounded-xl [&>button]:text-[1rem]">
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
