import { useEffect, useState } from 'react'
import { browserKind } from './PermissionHelp'
import { INVITE } from './task'
import { Fa, TsrButton, TsrModal, type FaName } from './tessera'

// Diagnostics: what this computer and browser have, read on the spot, for when a check in the set-up does not go
// through. It answers "what is wrong" in the candidate's terms, and its details can be copied for whoever helps.
type Mark = 'ok' | 'warn' | 'bad' | 'unknown'
export type DiagRow = { key: string; label: string; mark: Mark; detail: string }
const GLYPH: Record<Mark, { icon: FaName; tone: string }> = {
  ok: { icon: 'o-check-circle', tone: 'text-[var(--tsr-success-strong)]' },
  warn: { icon: 'o-exclamation-circle', tone: 'text-[var(--tsr-warning-strong)]' },
  bad: { icon: 'o-x-circle', tone: 'text-[var(--tsr-error-strong)]' },
  unknown: { icon: 'o-question-mark-circle', tone: 'text-[var(--tsr-text-subtle)]' },
}
const version = (ua: string) => {
  const m = /Edg\/(\d+)/.exec(ua) ?? /Chrome\/(\d+)/.exec(ua) ?? /Firefox\/(\d+)/.exec(ua) ?? /Version\/(\d+)/.exec(ua)
  const name = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'This browser'
  return `${name}${m ? ` ${m[1]}` : ''}`
}
const asked = async (name: 'microphone' | 'camera'): Promise<PermissionState | null> => {
  try {
    return (await navigator.permissions.query({ name: name as PermissionName })).state
  } catch {
    return null
  }
}

// Reads the six things the set-up depends on. Nothing is asked of the candidate and no device is switched on.
export async function diagnose(): Promise<DiagRow[]> {
  const ua = navigator.userAgent
  const kind = browserKind(ua)
  const devices = await navigator.mediaDevices?.enumerateDevices?.().catch(() => [] as MediaDeviceInfo[])
  const count = (k: MediaDeviceKind) => (devices ?? []).filter((d) => d.kind === k).length
  const [mic, cam] = await Promise.all([asked('microphone'), asked('camera')])
  const device = (state: PermissionState | null, n: number, what: string): Pick<DiagRow, 'mark' | 'detail'> =>
    state === 'denied'
      ? { mark: 'bad', detail: 'Blocked for this page in the browser' }
      : n === 0
        ? { mark: 'bad', detail: `No ${what} found on this computer` }
        : state === 'granted'
          ? { mark: 'ok', detail: `Allowed, ${n} found` }
          : { mark: 'unknown', detail: 'Not allowed yet' }
  return [
    { key: 'browser', label: 'Browser', ...(kind === 'chromium' ? { mark: 'ok' as const, detail: version(ua) } : { mark: 'warn' as const, detail: `${version(ua)}. Chrome or Edge is recommended` }) },
    { key: 'connection', label: 'Connection', ...(navigator.onLine ? { mark: 'ok' as const, detail: 'Online' } : { mark: 'bad' as const, detail: 'Offline' }) },
    { key: 'secure', label: 'Secure page', ...(window.isSecureContext ? { mark: 'ok' as const, detail: 'Yes' } : { mark: 'bad' as const, detail: 'No. The microphone and camera need a secure page' }) },
    { key: 'speaker', label: 'Speakers', ...(count('audiooutput') > 0 ? { mark: 'ok' as const, detail: `${count('audiooutput')} found` } : { mark: 'unknown' as const, detail: 'This browser does not list them' }) },
    { key: 'microphone', label: 'Microphone', ...device(mic, count('audioinput'), 'microphone') },
    { key: 'camera', label: 'Camera', ...device(cam, count('videoinput'), 'camera') },
  ]
}

// `rows` fixes what is shown (for the stories); left out, it is read from this computer.
export function Diagnostics({ onClose, rows: fixed }: { onClose: () => void; rows?: DiagRow[] }) {
  const [rows, setRows] = useState<DiagRow[] | null>(fixed ?? null)
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (fixed) return
    let on = true
    void diagnose().then((r) => on && setRows(r))
    return () => void (on = false)
  }, [fixed])
  const copy = () => {
    const text = [`${location.host} · ${new Date().toISOString()}`, ...(rows ?? []).map((r) => `${r.label}: ${r.detail}`), navigator.userAgent].join('\n')
    void navigator.clipboard?.writeText(text).then(() => (setCopied(true), window.setTimeout(() => setCopied(false), 2000)))
  }
  return (
    <TsrModal
      title="Diagnostics"
      onClose={onClose}
      width={440}
      footer={
        <>
          <a href={`mailto:${INVITE.help}`} className="t-focus t-l1 mr-auto rounded text-[var(--tsr-interactive-link)] underline-offset-2 hover:underline">
            {INVITE.help}
          </a>
          <TsrButton icon={copied ? 'o-check' : 'o-document-duplicate'} data-act="diagnostics-copy" disabled={!rows} onClick={copy}>
            {copied ? 'Copied' : 'Copy details'}
          </TsrButton>
        </>
      }
    >
      <ul data-diagnostics={rows ? 'read' : 'reading'} className="flex flex-col">
        {(rows ?? []).map((r, i) => (
          <li key={r.key} data-diag={r.key} data-mark={r.mark} className={`flex items-start gap-3 py-2.5 ${i ? 'border-t border-[var(--tsr-border-subtle)]' : ''}`}>
            <Fa name={GLYPH[r.mark].icon} size={18} className={`mt-px shrink-0 ${GLYPH[r.mark].tone}`} />
            <span className="t-l1 w-[104px] shrink-0 text-[var(--tsr-text-primary)]">{r.label}</span>
            <span className="t-p2 min-w-0 text-[var(--tsr-text-body)]">{r.detail}</span>
          </li>
        ))}
        {!rows && <li className="py-2.5 t-p2 text-[var(--tsr-text-body)]">Reading this computer</li>}
      </ul>
    </TsrModal>
  )
}

// Under a check that did not go through: the two ways out. Diagnostics, and who to write to.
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
