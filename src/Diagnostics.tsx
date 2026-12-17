import { useEffect, useRef, useState, type ReactNode } from 'react'
import { chime } from './Devices'
import { PermissionHelp, browserKind } from './PermissionHelp'
import { INVITE } from './task'
import { Fa, TsrBanner, TsrButton, TsrChip, TsrModal, type ChipColor, type FaName } from './tessera'

// System Readiness Check: what this computer, its connection and its devices have, checked on the spot, for when
// a check in the set-up does not go through. It follows Talview's own pre-session diagnostics (the Help Center's
// System Readiness Check): three stages on a line (Compatibility, Network, Hardware), each a group of checks that
// run one after the other and end Passed, Warning or Failed; a row opens to say what was found and what to do;
// and when all are done, the result on top with what needs attention, a report to download and a way to it.
export type CheckStatus = 'pending' | 'checking' | 'passed' | 'warning' | 'failed'
export type CheckResult = { status: 'passed' | 'warning' | 'failed'; title: string; detail: string }
type StageKey = 'compatibility' | 'network' | 'hardware'
type CheckKey = 'device' | 'os' | 'browser' | 'cam-access' | 'mic-access' | 'connectivity' | 'bandwidth' | 'latency' | 'camera' | 'microphone' | 'speaker'
type Check = { key: CheckKey; label: string; run: () => Promise<CheckResult> }

const ok = (title: string, detail: string): CheckResult => ({ status: 'passed', title, detail })
const warn = (title: string, detail: string): CheckResult => ({ status: 'warning', title, detail })
const fail = (title: string, detail: string): CheckResult => ({ status: 'failed', title, detail })

const browserName = (ua: string) => {
  const m = /Edg\/(\d+)/.exec(ua) ?? /Chrome\/(\d+)/.exec(ua) ?? /Firefox\/(\d+)/.exec(ua) ?? /Version\/(\d+)/.exec(ua)
  const name = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'This browser'
  return `${name}${m ? ` ${m[1]}` : ''}`
}
const osName = (ua: string) => (/Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) && !/iPhone|iPad/.test(ua) ? 'macOS' : /CrOS/.test(ua) ? 'ChromeOS' : /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Linux/.test(ua) ? 'Linux' : 'Unknown')
const asked = async (name: 'microphone' | 'camera'): Promise<PermissionState | null> => {
  try {
    return (await navigator.permissions.query({ name: name as PermissionName })).state
  } catch {
    return null
  }
}
const access = async (kind: 'camera' | 'microphone'): Promise<CheckResult> => {
  const state = await asked(kind)
  if (state === 'granted') return ok(`${kind === 'camera' ? 'Camera' : 'Microphone'} access allowed`, 'This page may use it.')
  if (state === 'denied') return fail(`${kind === 'camera' ? 'Camera' : 'Microphone'} access blocked`, 'Your browser has blocked it for this page. Allow it in the address bar, then run the check again.')
  return warn('Not allowed yet', state === 'prompt' ? 'Your browser will ask when it is needed. Choose Allow.' : 'This browser does not say. It will ask when it is needed.')
}
// One round trip to this site, timed.
const ping = async () => {
  const t = performance.now()
  await fetch(`${location.origin}/favicon.svg?ping=${Math.random()}`, { cache: 'no-store' })
  return performance.now() - t
}
const stream = (c: MediaStreamConstraints) => navigator.mediaDevices.getUserMedia(c)
const refusal = (e: unknown, what: string): CheckResult => {
  const name = (e as DOMException)?.name
  return name === 'NotFoundError' || name === 'OverconstrainedError' ? fail(`No ${what} found`, `Connect a ${what}, then run the check again.`) : name === 'NotAllowedError' ? fail(`${what[0].toUpperCase()}${what.slice(1)} access blocked`, 'Allow it in the address bar, then run the check again.') : fail(`${what[0].toUpperCase()}${what.slice(1)} not working`, 'Another app may be using it. Close it, then run the check again.')
}

const STAGES: { key: StageKey; label: string; icon: FaName; checks: Check[] }[] = [
  {
    key: 'compatibility',
    label: 'Compatibility',
    icon: 'o-computer-desktop',
    checks: [
      { key: 'device', label: 'Device', run: async () => (/iPhone|iPad|iPod|Android/.test(navigator.userAgent) ? fail('Phone or tablet', 'This assessment needs a laptop or a desktop computer.') : ok('Laptop or desktop', 'This computer can run the assessment.')) },
      {
        key: 'os',
        label: 'Operating System (OS)',
        run: async () => {
          const os = osName(navigator.userAgent)
          return os === 'Android' || os === 'iOS' ? fail(os, 'This assessment needs Windows, macOS, Linux or ChromeOS.') : os === 'Unknown' ? warn('Not recognised', 'The assessment is tested on Windows, macOS, Linux and ChromeOS.') : ok(os, 'Supported.')
        },
      },
      { key: 'browser', label: 'Browser', run: async () => (browserKind() === 'chromium' ? ok(browserName(navigator.userAgent), 'Supported.') : warn(browserName(navigator.userAgent), 'It may work. Chrome or Edge is recommended.')) },
      { key: 'cam-access', label: 'Camera', run: () => access('camera') },
      { key: 'mic-access', label: 'Microphone', run: () => access('microphone') },
    ],
  },
  {
    key: 'network',
    label: 'Network',
    icon: 'o-wifi',
    checks: [
      {
        key: 'connectivity',
        label: 'Connectivity',
        run: async () => {
          if (!navigator.onLine) return fail('Offline', 'This computer is not connected to the internet.')
          try {
            await ping()
            return ok('Connected', 'This site can be reached.')
          } catch {
            return fail('Cannot reach this site', 'Check your connection, a VPN or a firewall, then run the check again.')
          }
        },
      },
      {
        key: 'bandwidth',
        label: 'Bandwidth',
        run: async () => {
          // Measured, not taken on trust: a file of this site's is downloaded afresh and timed. The browser's own
          // estimate, where it gives one, is used only if it is higher (a small file undercounts a fast line).
          let mbps = (navigator as Navigator & { connection?: { downlink?: number } }).connection?.downlink ?? 0
          try {
            const t = performance.now()
            const size = (await (await fetch(`${location.origin}/illustrations/working.svg?speed=${Math.random()}`, { cache: 'no-store' })).arrayBuffer()).byteLength
            mbps = Math.max(mbps, (size * 8) / 1e6 / Math.max(0.001, (performance.now() - t) / 1000))
          } catch {
            if (!mbps) return fail('Not measured', 'This site could not be reached.')
          }
          const about = `About ${mbps >= 10 ? Math.round(mbps) : mbps.toFixed(1)} Mbps`
          return mbps >= 2 ? ok(about, 'Enough for audio and video.') : mbps >= 0.8 ? warn(about, 'Audio and video may break up. Move closer to the router or close other downloads.') : fail(about, 'Too slow for audio and video.')
        },
      },
      {
        key: 'latency',
        label: 'Latency',
        run: async () => {
          try {
            const times = [await ping(), await ping(), await ping()].sort((a, b) => a - b)
            const ms = Math.round(times[1])
            return ms < 150 ? ok(`${ms} ms`, 'Low latency.') : ms < 400 ? warn('Moderate latency detected', `${ms} ms. You may experience slight delays in audio or video.`) : fail('High latency detected', `${ms} ms. Audio and video will lag.`)
          } catch {
            return fail('Not measured', 'This site could not be reached.')
          }
        },
      },
    ],
  },
  {
    key: 'hardware',
    label: 'Hardware',
    icon: 'o-video-camera',
    checks: [
      {
        key: 'camera',
        label: 'Camera',
        run: async () => {
          if ((await asked('camera')) !== 'granted') return warn('Not tested', 'Camera access is not allowed yet, so the camera was not switched on.')
          try {
            const s = await stream({ video: true })
            const track = s.getVideoTracks()[0]
            const label = track?.label || 'Camera'
            const live = track?.readyState === 'live' && !track.muted
            s.getTracks().forEach((t) => t.stop())
            return live ? ok('Camera working', `${label}. Your camera is working as expected.`) : fail('Camera not working', `${label} gave no picture.`)
          } catch (e) {
            return refusal(e, 'camera')
          }
        },
      },
      {
        key: 'microphone',
        label: 'Microphone',
        run: async () => {
          if ((await asked('microphone')) !== 'granted') return warn('Not tested', 'Microphone access is not allowed yet, so the microphone was not switched on.')
          try {
            const s = await stream({ audio: true })
            const label = s.getAudioTracks()[0]?.label || 'Microphone'
            const live = s.getAudioTracks()[0]?.readyState === 'live'
            s.getTracks().forEach((t) => t.stop())
            return live ? ok('Microphone working', `${label}. Your microphone is working as expected.`) : fail('Microphone not working', `${label} gave no sound.`)
          } catch (e) {
            return refusal(e, 'microphone')
          }
        },
      },
      {
        key: 'speaker',
        label: 'Speaker',
        run: async () => {
          const out = (await navigator.mediaDevices?.enumerateDevices?.().catch(() => [] as MediaDeviceInfo[]))?.filter((d) => d.kind === 'audiooutput') ?? []
          return out.length ? ok('Speaker found', `${out[0].label || 'Default speaker'}. Play the test sound to hear it.`) : warn('Not listed', 'This browser does not list speakers. Play the test sound to hear it.')
        },
      },
    ],
  },
]
const ALL = STAGES.flatMap((s) => s.checks)
const CHIP: Record<CheckStatus, { color: ChipColor; label: string }> = {
  pending: { color: 'ltgray', label: 'Waiting' },
  checking: { color: 'blue', label: 'Checking' },
  passed: { color: 'green', label: 'Passed' },
  warning: { color: 'amber', label: 'Warning' },
  failed: { color: 'red', label: 'Failed' },
}
export type Results = Partial<Record<CheckKey, CheckResult>>

// The three stages on a line. A stage to come is grey with a dashed line to it; the one being checked has a ring
// that turns; a finished one is a tick, and the line to it is solid.
function Stepper({ at }: { at: number }) {
  return (
    <ol data-readiness-steps className="flex items-start">
      {STAGES.map((s, i) => {
        const state = i < at ? 'done' : i === at ? 'now' : 'todo'
        return (
          <li key={s.key} data-stage={s.key} data-state={state} className={`flex items-start ${i ? 'flex-1' : ''}`}>
            {i > 0 && <span aria-hidden className={`mt-6 h-0 flex-1 border-t-2 ${i <= at ? 'border-solid border-[var(--tsr-interactive-primary)]' : 'border-dashed border-[var(--tsr-border-primary)]'}`} />}
            <span className="flex w-24 flex-col items-center gap-2">
              <span className={`relative flex h-12 w-12 items-center justify-center rounded-full bg-[var(--tsr-bg-surface)] shadow-sm ${state === 'todo' ? 'text-[var(--tsr-text-subtle)] ring-1 ring-[var(--tsr-border-subtle)]' : 'text-[var(--tsr-interactive-primary)] ring-2 ring-[var(--tsr-interactive-primary)]'} ${state === 'now' ? 'ring-[var(--tsr-border-accent-subtle)]!' : ''}`}>
                {state === 'now' && <span aria-hidden className="readiness-turn absolute inset-[-2px] rounded-full border-2 border-transparent border-t-[var(--tsr-interactive-primary)] border-r-[var(--tsr-interactive-primary)]" />}
                <Fa name={state === 'done' ? 'o-check' : s.icon} size={22} />
              </span>
              <span className={`t-l1 ${state === 'todo' ? 'text-[var(--tsr-text-body)]' : 'text-[var(--tsr-interactive-primary)]'}`}>{s.label}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

// `results` fixes what is shown, without running anything (for the stories); left out, the checks run here.
export function Diagnostics({ onClose, results: fixed }: { onClose: () => void; results?: Results }) {
  const [results, setResults] = useState<Results>(fixed ?? {})
  const [running, setRunning] = useState<CheckKey | null>(null)
  const [open, setOpen] = useState<CheckKey | null>(null)
  const [round, setRound] = useState(0)
  const body = useRef<HTMLDivElement>(null)
  // The checks run one after the other, each with a moment to be seen.
  useEffect(() => {
    if (fixed) return
    let on = true
    setResults({})
    ;(async () => {
      for (const c of ALL) {
        if (!on) return
        setRunning(c.key)
        const [r] = await Promise.all([c.run().catch(() => fail('Could not be checked', 'Something went wrong while checking. Run the check again.')), new Promise((res) => window.setTimeout(res, 320))])
        if (!on) return
        setResults((all) => ({ ...all, [c.key]: r }))
      }
      setRunning(null)
    })()
    return () => void (on = false)
  }, [fixed, round])
  const statusOf = (k: CheckKey): CheckStatus => results[k]?.status ?? (running === k ? 'checking' : 'pending')
  const done = ALL.every((c) => results[c.key])
  const stageAt = done ? STAGES.length : Math.max(0, STAGES.findIndex((s) => s.checks.some((c) => !results[c.key])))
  const issues = ALL.filter((c) => results[c.key] && results[c.key]!.status !== 'passed')
  const worst: 'passed' | 'warning' | 'failed' = issues.some((c) => results[c.key]!.status === 'failed') ? 'failed' : issues.length ? 'warning' : 'passed'
  const groupOf = (k: CheckKey) => STAGES.find((s) => s.checks.some((c) => c.key === k))!.label
  const report = () => {
    const text = [`System Readiness Check · ${location.host} · ${new Date().toISOString()}`, '', ...STAGES.flatMap((s) => [s.label, ...s.checks.map((c) => `  ${c.label}: ${CHIP[statusOf(c.key)].label}. ${results[c.key]?.title ?? ''} ${results[c.key]?.detail ?? ''}`.trimEnd()), '']), navigator.userAgent].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    a.download = 'system-readiness-check.txt'
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  const review = () => {
    const first = issues[0]?.key
    if (!first) return
    setOpen(first)
    window.setTimeout(() => body.current?.querySelector(`[data-check="${first}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60)
  }
  const head = (text: string) => <h3 className="t-h5 flex h-11 items-center rounded-lg border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-muted)] px-4 text-[var(--tsr-text-primary)]">{text}</h3>
  const extra = (k: CheckKey): ReactNode => {
    const r = results[k]
    if (!r) return null
    // What goes with a result: how to unblock a device, in pictures; the test sound; the way back.
    if ((k === 'cam-access' || k === 'mic-access') && r.status === 'failed') return <PermissionHelp device={k === 'cam-access' ? 'camera' : 'microphone'} />
    if (k === 'speaker')
      return (
        <TsrButton icon="o-speaker-wave" data-act="readiness-sound" onClick={() => void chime('')}>
          Play test sound
        </TsrButton>
      )
    return null
  }
  return (
    <TsrModal title="System Readiness Check" onClose={onClose} width={720}>
      <div ref={body} data-readiness={done ? 'done' : 'running'} data-result={done ? worst : undefined} className="flex flex-col gap-6 px-1 pb-1 pt-2">
        <Stepper at={stageAt} />
        {done && (
          <section data-readiness-results className="flex flex-col gap-4">
            {head('Results')}
            <TsrBanner tone={worst === 'passed' ? 'success' : worst === 'warning' ? 'warning' : 'error'} title={worst === 'passed' ? 'All checks passed' : worst === 'warning' ? 'Warnings detected' : 'Issues found'}>
              {worst === 'passed' ? 'This computer is ready for the assessment.' : worst === 'warning' ? 'Some checks raised warnings. These may cause issues. Review and resolve if possible.' : 'Some checks failed. Resolve them before you continue.'}
            </TsrBanner>
            {issues.length > 0 && (
              <ul className="flex flex-col gap-1 t-p2 text-[var(--tsr-text-body)]">
                {issues.map((c) => (
                  <li key={c.key} data-issue={c.key}>
                    <span className="font-medium text-[var(--tsr-text-primary)]">
                      {c.label} ({groupOf(c.key)}):
                    </span>{' '}
                    {results[c.key]!.title}. {results[c.key]!.detail}
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <TsrButton type="primary" icon="o-arrow-down-tray" data-act="readiness-report" onClick={report}>
                Download report
              </TsrButton>
              {issues.length > 0 && (
                <TsrButton data-act="readiness-review" onClick={review}>
                  Review issue
                </TsrButton>
              )}
              {!fixed && (
                <TsrButton icon="o-arrow-path" data-act="readiness-again" onClick={() => setRound((n) => n + 1)}>
                  Run again
                </TsrButton>
              )}
              <a href={`mailto:${INVITE.help}`} className="t-focus t-l1 ml-auto rounded text-[var(--tsr-interactive-link)] underline-offset-2 hover:underline">
                {INVITE.help}
              </a>
            </div>
          </section>
        )}
        {STAGES.map((s, i) => {
          // A stage shows once its turn has come.
          if (!done && i > stageAt) return null
          return (
            <section key={s.key} data-readiness-group={s.key} className="flex flex-col">
              {head(s.label)}
              <ul>
                {s.checks.map((c) => {
                  const st = statusOf(c.key)
                  const r = results[c.key]
                  const isOpen = open === c.key && !!r
                  return (
                    <li key={c.key} data-check={c.key} data-status={st} className="border-b border-[var(--tsr-border-subtle)]">
                      <button type="button" aria-expanded={isOpen} disabled={!r} onClick={() => setOpen(isOpen ? null : c.key)} className="t-focus flex h-14 w-full items-center gap-3 rounded px-4 text-left">
                        <span className="t-h5 min-w-0 flex-1 truncate text-[var(--tsr-text-primary)]">{c.label}</span>
                        <TsrChip color={CHIP[st].color}>{CHIP[st].label}</TsrChip>
                        <Fa name="o-chevron-down" size={18} className={`shrink-0 text-[var(--tsr-text-primary)] transition-transform duration-150 ${isOpen ? 'rotate-180' : ''} ${r ? '' : 'opacity-0'}`} />
                      </button>
                      {isOpen && r && (
                        <div data-check-detail className="fade-in flex flex-col items-start gap-3 px-4 pb-4">
                          <p className="t-p1 text-[var(--tsr-text-primary)]">
                            <span className="font-medium">{r.title}</span>
                            <br />
                            {r.detail}
                          </p>
                          {extra(c.key)}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    </TsrModal>
  )
}

// Under a check that did not go through: the two ways out. The readiness check, and who to write to.
export function Trouble({ onDiagnostics }: { onDiagnostics: () => void }) {
  return (
    <p data-setup-trouble className="flex flex-wrap items-center gap-x-4 gap-y-1 t-p3 text-[var(--tsr-text-body)]">
      <button type="button" data-act="setup-diagnostics" onClick={onDiagnostics} className="t-focus flex items-center gap-1.5 rounded text-[var(--tsr-interactive-link)] underline-offset-2 hover:underline">
        <Fa name="o-adjustments-horizontal" size={14} />
        Run diagnostics
      </button>
      <a href={`mailto:${INVITE.help}`} className="t-focus flex items-center gap-1.5 rounded text-[var(--tsr-interactive-link)] underline-offset-2 hover:underline">
        <Fa name="o-question-mark-circle" size={14} />
        Get help
      </a>
    </p>
  )
}
