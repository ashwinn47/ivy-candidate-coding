import { CANDIDATE, COMPANY, INVITE, ROLE, inviteDay } from './task'
import { Fa, TsrButton, type FaName } from './tessera'

// Where the link in the invitation email opens. It says what the candidate has been invited to, each fact once,
// and has one thing to press. Nothing is asked for here and no device is touched: Start hands over to Ivy, who
// runs the set-up. The column stands where the set-up's column stands, so the page does not jump when she
// takes over.
// `closedDays`: the link closed that many days ago. There is then nothing to start, only who to write to.
export function Landing({ onStart, closedDays }: { onStart: () => void; closedDays?: number }) {
  const closed = closedDays !== undefined
  const facts: { icon: FaName; label: string; value: string }[] = [
    { icon: 'o-clock', label: 'Time', value: `About ${INVITE.minutes} minutes, in one sitting` },
    { icon: 'o-sparkles', label: 'With', value: 'Ivy, an AI agent. She speaks, listens and asks a few questions' },
    { icon: 'o-code-bracket', label: 'Task', value: 'One small React project with three tickets, in a workspace in your browser' },
    { icon: 'o-computer-desktop', label: 'You need', value: 'A laptop, Chrome or Edge, a microphone and a camera' },
    { icon: 'o-video-camera', label: 'Recorded', value: `Your camera, your voice and your work, for the ${COMPANY} hiring team` },
    { icon: 'o-link', label: 'Open', value: `${INVITE.days} more days, until ${inviteDay()}` },
  ]
  return (
    <main data-landing={closed ? 'closed' : 'open'} className="absolute inset-0 z-40 flex flex-col overflow-auto bg-[var(--tsr-bg-muted)]">
      <div className="relative mx-auto flex w-full max-w-[560px] flex-col px-5 pb-8 pt-[max(2rem,16vh)]">
        <p className="t-p3 mb-6 text-[var(--tsr-text-body)]">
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
            <dl className="mt-6 border-b border-[var(--tsr-border-subtle)]">
              {facts.map((f) => (
                <div key={f.label} data-fact={f.label} className="flex items-start gap-3 border-t border-[var(--tsr-border-subtle)] py-3">
                  <Fa name={f.icon} size={16} className="mt-0.5 shrink-0 text-[var(--tsr-text-subtle)]" />
                  <dt className="t-l1 w-[88px] shrink-0 text-[var(--tsr-text-primary)]">{f.label}</dt>
                  <dd className="t-p2 min-w-0 text-[var(--tsr-text-body)]">{f.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6">
              <TsrButton type="primary" data-act="landing-start" onClick={onStart}>
                Start
              </TsrButton>
            </div>
          </>
        )}
        <p className="t-p3 mt-8 text-[var(--tsr-text-body)]">
          {closed ? 'For a new link' : 'Help'}: <a href={`mailto:${INVITE.help}`} className="text-[var(--tsr-interactive-link)] underline-offset-2 hover:underline">{INVITE.help}</a>
        </p>
      </div>
    </main>
  )
}
