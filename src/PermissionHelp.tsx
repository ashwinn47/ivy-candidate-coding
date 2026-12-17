import type { ReactNode } from 'react'
import { Fa, type FaName } from './tessera'

// How to turn a blocked microphone or camera back on, in pictures: where to press beside the address, then what
// to change in the panel that opens. Ivy says it is blocked; this shows the two presses. The pictures follow the
// candidate's browser, since the control sits in a different place in each: Chrome and its relatives, Firefox,
// Safari, and the two phone browsers.
export type Browser = 'chromium' | 'firefox' | 'safari' | 'ios' | 'android'
export function browserKind(ua = navigator.userAgent): Browser {
  if (/iPhone|iPad|iPod/.test(ua)) return 'ios'
  if (/Android/.test(ua)) return 'android'
  if (/Firefox\//.test(ua)) return 'firefox'
  if (/Safari\//.test(ua) && !/Chrome\/|Chromium\/|Edg\//.test(ua)) return 'safari'
  return 'chromium'
}

type Device = 'microphone' | 'camera'
const NAME: Record<Device, string> = { microphone: 'Microphone', camera: 'Camera' }
const GLYPH: Record<Device, FaName> = { microphone: 'o-microphone', camera: 'o-video-camera' }

// What each of the two pictures is called, per browser.
const STEPS: Record<Browser, (d: string) => [string, string]> = {
  chromium: (d) => ['Select the settings icon beside the address', `Turn ${d} on`],
  android: (d) => ['Tap the settings icon beside the address, then Permissions', `Turn ${d} on`],
  firefox: () => ['Select the permissions icon beside the address', 'Remove Blocked'],
  safari: (d) => ['Open the Safari menu, then Settings for this website', `Set ${d} to Allow`],
  ios: (d) => ['Tap the page menu in the address bar, then Website Settings', `Set ${d} to Allow`],
}

// The thing to press: a ring goes out from it, over and over, so the eye lands there.
const Press = ({ children, className = '' }: { children: ReactNode; className?: string }) => <span className={`help-press relative inline-flex items-center justify-center rounded-md bg-[var(--tsr-bg-accent)] text-[var(--tsr-interactive-link)] ${className}`}>{children}</span>

// A switch that turns itself on, over and over.
const Switch = () => (
  <span className="help-switch relative inline-flex h-4 w-7 shrink-0 rounded-full">
    <span className="help-knob absolute left-0.5 top-0.5 h-3 w-3 rounded-full bg-[var(--tsr-bg-surface)]" />
  </span>
)

// One picture: a small drawing with its number and what to do under it.
function Shot({ n, label, children }: { n: number; label: string; children: ReactNode }) {
  return (
    <figure data-help-step={n} className="flex min-w-[220px] flex-1 flex-col gap-2">
      <div aria-hidden className="flex h-[124px] flex-col overflow-hidden rounded-lg border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">
        {children}
      </div>
      <figcaption className="flex items-start gap-2 t-p3 text-[var(--tsr-text-primary)]">
        <span className="mt-px flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--tsr-interactive-primary)] t-p4 text-[var(--tsr-text-on-primary)]">{n}</span>
        {label}
      </figcaption>
    </figure>
  )
}

// The top of a browser window: the address, with the page's own address in it, and the control to press.
function AddressBar({ browser, host }: { browser: Browser; host: string }) {
  const icon = browser === 'firefox' ? 'o-microphone-slash' : 'o-adjustments-horizontal'
  return (
    <>
      {browser === 'safari' && (
        <div className="flex h-6 shrink-0 items-center gap-3 border-b border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-elevated)] px-2 t-p4 text-[var(--tsr-text-body)]">
          <Press className="px-1.5 py-px t-p4 font-medium">Safari</Press>
          <span>File</span>
          <span>Edit</span>
          <span>View</span>
        </div>
      )}
      <div className="flex h-9 shrink-0 items-center gap-2 bg-[var(--tsr-bg-elevated)] px-2">
        <span className="flex gap-1">
          <span className="h-2 w-2 rounded-full bg-[var(--tsr-border-primary)]" />
          <span className="h-2 w-2 rounded-full bg-[var(--tsr-border-primary)]" />
          <span className="h-2 w-2 rounded-full bg-[var(--tsr-border-primary)]" />
        </span>
        <span className="flex h-6 min-w-0 flex-1 items-center gap-1.5 rounded-full bg-[var(--tsr-bg-surface)] px-1.5">
          {browser === 'ios' ? (
            <Press className="h-5 w-5">
              <Fa name="o-document-text" size={12} />
            </Press>
          ) : browser !== 'safari' ? (
            <Press className="h-5 w-5">
              <Fa name={icon} size={12} />
            </Press>
          ) : (
            <Fa name="o-lock-closed" size={11} className="ml-1 text-[var(--tsr-text-subtle)]" />
          )}
          <span className="mono min-w-0 truncate t-p4 text-[var(--tsr-text-body)]">{host}</span>
        </span>
      </div>
      {/* Under the bar: the item to pick in the menu that opens, where there is one; otherwise the page, left empty. */}
      <div className="flex min-h-0 flex-1 items-start px-2 pt-2">
        {(browser === 'safari' || browser === 'ios' || browser === 'android') && (
          <span className="flex flex-col gap-1 rounded-md border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] p-1 shadow-sm">
            <Press className="justify-start px-2 py-0.5 t-p4 font-medium">{browser === 'safari' ? `Settings for ${host.split(':')[0]}…` : browser === 'ios' ? 'Website Settings' : 'Permissions'}</Press>
          </span>
        )}
      </div>
    </>
  )
}

// The panel that opens: the device's line, and the control on it to change.
function Panel({ browser, device, host }: { browser: Browser; device: Device; host: string }) {
  const other: Device = device === 'microphone' ? 'camera' : 'microphone'
  const row = (d: Device, live: boolean) => (
    <div key={d} className={`flex h-8 items-center gap-2 px-3 t-p3 ${live ? 'text-[var(--tsr-text-primary)]' : 'text-[var(--tsr-text-subtle)]'}`}>
      <Fa name={GLYPH[d]} size={13} />
      <span className="min-w-0 flex-1 truncate">{browser === 'firefox' ? `Use the ${d}` : NAME[d]}</span>
      {!live ? (
        <span className="h-4 w-7 rounded-full bg-[var(--tsr-border-primary)]" />
      ) : browser === 'firefox' ? (
        <span className="flex items-center gap-1 t-p4">
          Blocked
          <Press className="h-4 w-4">
            <Fa name="o-x-mark" size={10} />
          </Press>
        </span>
      ) : browser === 'safari' || browser === 'ios' ? (
        <Press className="gap-1 px-1.5 py-px t-p4 font-medium">
          Allow <Fa name="o-chevron-down" size={9} />
        </Press>
      ) : (
        <Switch />
      )}
    </div>
  )
  return (
    <div className="flex flex-1 flex-col justify-center">
      <div className="mono truncate border-b border-[var(--tsr-border-subtle)] px-3 pb-1.5 t-p4 text-[var(--tsr-text-body)]">{host}</div>
      {row(device, true)}
      {row(other, false)}
    </div>
  )
}

// `browser` and `host` are read from the page; they can be given, for the stories.
export function PermissionHelp({ device, browser = browserKind(), host = window.location.host || 'this page' }: { device: Device; browser?: Browser; host?: string }) {
  const [one, two] = STEPS[browser](NAME[device])
  return (
    <div data-help={device} data-browser={browser} className="flex flex-wrap gap-4">
      <Shot n={1} label={one}>
        <AddressBar browser={browser} host={host} />
      </Shot>
      <Shot n={2} label={two}>
        <Panel browser={browser} device={device} host={host} />
      </Shot>
    </div>
  )
}
