import { Fa, TsrBanner, TsrButton, TsrIconButton } from './tessera'
import { CANDIDATE, type StepId } from './task'
import type { Slip } from './Workspace'

// Off the path. The path is the seven steps in order (STEPS). Off it, the candidate is told what is missing and
// how to get back: a strip across the top of the open pane, the step lit in Progress, a note in the thread, and
// Ivy saying it once per kind. `blocked` means the action did not happen because an earlier step is not done;
// `warned` means it is allowed. The session decides when a notice is due; this file is what a notice says and
// how it looks, so the stories show the same thing the session does.
export type GuardKind = Slip['kind'] | 'needs-run' | 'edit-early'
export type Guard = { kind: GuardKind; level: 'blocked' | 'warned'; step: StepId; title: string; note: string; action?: { label: string; cmd?: string } }

// The command that does a step, where a step is one command.
export const STEP_CMD: Partial<Record<StepId, string>> = { install: 'npm install', dev: 'npm run dev', test: 'npm test' }

// What Ivy says, once per kind. Submit with tasks open has no strip (its dialog says it), only her line.
export const PATH_SAY: Record<GuardKind | 'submit-open', string> = {
  'needs-install': `Hold on, ${CANDIDATE.first}. The dependencies are not installed yet. Run npm install in the terminal first.`,
  'needs-dev': 'One step before that. Start the app with npm run dev and look at it in the Preview. The tests come next.',
  'needs-run': 'Run the tests once before you submit. They show which tasks are done.',
  unknown: 'That command is not part of this project. The three you need are in the README: npm install, npm run dev and npm test.',
  'edit-early': 'Before you change the code, run the tests. The ones that fail describe the tasks.',
  'submit-open': 'Some tasks are still open. You can keep working, or submit as it is.',
}

// The notice for a kind. `next` is the first step not done yet: a wrong command points back at it.
export const guardFor = (kind: GuardKind, next: StepId): Guard =>
  kind === 'needs-install'
    ? { kind, level: 'blocked', step: 'install', title: 'Install the dependencies first', note: 'needs the dependencies installed', action: { label: 'Show me', cmd: STEP_CMD.install } }
    : kind === 'needs-dev'
      ? { kind, level: 'blocked', step: 'dev', title: 'Start the app first', note: 'needs the app running', action: { label: 'Show me', cmd: STEP_CMD.dev } }
      : kind === 'needs-run'
        ? { kind, level: 'blocked', step: 'test', title: 'Run the tests first', note: 'Submit needs a test run', action: { label: 'Run tests' } }
        : kind === 'edit-early'
          ? { kind, level: 'warned', step: 'test', title: 'Run the tests before you change the code', note: 'code changed before the first test run', action: { label: 'Run tests' } }
          : { kind, level: 'warned', step: next, title: 'That command is not part of this project', note: 'two commands in a row the project does not have', action: STEP_CMD[next] ? { label: 'Show me', cmd: STEP_CMD[next] } : undefined }

// What to do about a notice, in one line: the tooltip on the step it lights in Progress.
export const guardTip = (g: Guard) => (g.action?.cmd ? `Run ${g.action.cmd} in the Terminal first` : g.action ? 'Press Run tests first, in the bar at the bottom' : g.title)

// The line the thread keeps for a notice.
export const guardEvent = (g: Guard) => `Off the path · ${g.level === 'blocked' ? 'Stopped' : 'Noted'}: ${g.note}`

// The strip across the top of the open pane: what is missing, the one way back, and a close. Closing it does
// not lose it: the step stays lit in Progress, the bell in the status row brings the strip back, and so does
// trying the same thing again.
export function GuardStrip({ guard, onAction, onClose }: { guard: Guard; onAction: () => void; onClose: () => void }) {
  return (
    <div data-guard={guard.kind} data-level={guard.level}>
      <TsrBanner
        flush
        title={guard.title}
        icon={<Fa name={guard.level === 'blocked' ? 'o-lock-closed' : 'o-exclamation-triangle'} size={20} className="text-[var(--tsr-warning-strong)]" />}
        action={
          <>
            {guard.action && (
              <TsrButton data-act="back-on-path" onClick={onAction}>
                {guard.action.label}
              </TsrButton>
            )}
            <span data-act="guard-close" className="flex">
              <TsrIconButton icon="o-x-mark" title="Close" onClick={onClose} />
            </span>
          </>
        }
      />
    </div>
  )
}

// The bell in the status row, there for as long as a notice stands. With the strip closed it waits, in the
// warning colour, and pressing it brings the strip back.
export function GuardBell({ guard, shut, onOpen }: { guard: Guard; shut: boolean; onOpen: () => void }) {
  return (
    <button type="button" data-guard-bell={shut ? 'waiting' : 'open'} title={shut ? `Show the notice: ${guard.title}` : 'A notice is showing'} onClick={onOpen} className={`relative flex items-center gap-1 ${shut ? 'text-[var(--tsr-warning-strong)]' : ''}`}>
      <Fa name="o-bell" size={12} /> 1
    </button>
  )
}
