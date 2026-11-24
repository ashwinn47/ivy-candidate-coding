import { COMPANY, ROLE, inviteDay } from './task'
import { Fa } from './tessera'

// Opened on a phone: the round needs a laptop, so the candidate gets the link to carry over, not a broken screen.
// `checked`: the candidate has been through Ivy's set-up on this phone.
export function Phone({ checked = false }: { checked?: boolean }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-[var(--tsr-bg-surface)] px-6 text-center">
      <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--tsr-bg-elevated)] text-[var(--tsr-interactive-primary)]">
        <Fa name="o-computer-desktop" size={28} />
      </span>
      <h1 className="t-h3 mb-2">Continue on a laptop</h1>
      <p className="t-p2 mb-6 max-w-[320px] text-[var(--tsr-text-secondary)]">
        {checked ? 'Your sound, microphone and camera work on this phone. ' : ''}The {ROLE.toLowerCase()} assessment with {COMPANY} has a coding part, so it needs a laptop with Chrome, a camera and a microphone.
      </p>
      <button type="button" onClick={() => navigator.clipboard?.writeText(window.location.href)} className="t-l1 mb-3 h-11 w-full max-w-[320px] rounded-lg bg-[var(--tsr-interactive-primary)] text-[var(--tsr-text-on-primary)]">
        Copy the link
      </button>
      <button type="button" onClick={() => window.open(`mailto:?subject=Ivy%20round%20link&body=${encodeURIComponent(window.location.href)}`)} className="t-l1 h-11 w-full max-w-[320px] rounded-lg border border-[var(--tsr-border-primary)] text-[var(--tsr-text-primary)]">
        Email it to myself
      </button>
      <p className="t-p3 mt-6 text-[var(--tsr-text-subtle)]">The link stays open until {inviteDay()}.</p>
    </div>
  )
}
