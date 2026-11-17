import { useEffect, useState } from 'react'
import { Fa } from './tessera'
import { TASKS, type RunResult } from './task'
import { counted, coverage, plan, taskPass, RUN_MS, type RunStep } from './testrun'

// The Tests tab: a console the candidate cannot type in. Run tests starts the preset script; the steps come up one
// after another with their output, each ends in a check or a cross, and they fold like the steps of a CI job.
// Run tests and Submit are in the bar along the bottom of the workspace, with the session's other actions. When
// the ticket in hand passes, the next one opens from here.
// `result` is empty for the first moments of a run, while the tests execute behind the first steps.
export type Running = { at: number; result: RunResult | null; taskAt: number }
type Props = {
  running: Running | null
  // The last finished run, and the task the candidate was on when it ran.
  last: { result: RunResult; taskAt: number } | null
  taskAt: number
  stale: boolean
  installed: boolean
  onProceed: () => void
}

const PENDING: RunResult = { tests: [], log: [], ms: 0 }
const secs = (ms: number) => `${(ms / 1000).toFixed(1)}s`

export function TestsPane({ running, last, taskAt, stale, installed, onProceed }: Props) {
  // What the candidate opened or closed by hand; everything else follows the run.
  const [toggled, setToggled] = useState<Record<string, boolean>>({})
  useEffect(() => {
    if (running) setToggled({})
  }, [running?.at]) // eslint-disable-line react-hooks/exhaustive-deps

  const shown = running ?? last
  const steps: RunStep[] = shown ? plan(shown.result ?? PENDING, shown.taskAt) : []
  // A run is quick and not played step by step: every step spins together, then all of them show their result.
  const rows = steps.map((s) => {
    const state = (running ? 'running' : 'done') as 'queued' | 'running' | 'done'
    return { ...s, state, lines: running ? [] : s.lines, took: running ? 0 : s.ms }
  })
  const done = !running && !!last
  const r = last?.result ?? null
  const c = done && r ? counted(r, last!.taskAt) : []
  const passed = c.filter((t) => t.pass).length
  const allPass = done && !!r && !r.error && passed === c.length
  const cov = done && r && !r.error ? coverage(r, last!.taskAt) : null
  // The task in hand passes and there is one after it: the candidate moves on from here.
  const canProceed = done && taskAt < TASKS.length - 1 && taskPass(r, taskAt)
  const finished = done && taskAt === TASKS.length - 1 && taskPass(r, taskAt)
  const open = (s: (typeof rows)[number]) => toggled[s.id] ?? (s.state === 'running' || (s.state === 'done' && (s.status === 'fail' || (done && s.id === 'summary'))))

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-12 shrink-0 items-center gap-3 px-4 t-p2">
        <span className="font-medium">Tests</span>
        {running ? (
          <span className="inline-flex h-5.5 items-center gap-1.5 rounded-full bg-[var(--tsr-blue-fill)] px-2 t-p3 font-medium text-[var(--tsr-blue-text)]"><span className="spin inline-flex"><Fa name="o-arrow-path" size={11} /></span> Running</span>
        ) : done ? (
          <span className={`inline-flex h-5.5 items-center rounded-full px-2 t-p3 font-medium ${allPass ? 'bg-[var(--tsr-green-fill)] text-[var(--tsr-green-text)]' : 'bg-[var(--tsr-red-fill)] text-[var(--tsr-red-text)]'}`}>{allPass ? 'Passed' : 'Failed'}</span>
        ) : (
          <span className="inline-flex h-5.5 items-center rounded-full bg-[var(--tsr-gray-fill)] px-2 t-p3 font-medium text-[var(--tsr-gray-text)]">Not run</span>
        )}
        <span className="flex items-center gap-1.5 t-p3 text-[var(--tsr-text-body)]" title="This console only shows the output of the test script. Type commands in the Terminal."><Fa name="o-lock-closed" size={12} /> Read only</span>
        <span className="ml-auto flex items-center gap-3">
          {done && stale && <span className="t-p3 text-[var(--tsr-warning-strong)]">Code changed since this run</span>}
        </span>
      </div>

      {!shown ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 bg-[var(--tsr-bg-muted)] text-center">
          <Fa name="o-beaker" size={28} className="text-[var(--tsr-text-subtle)]" />
          <div className="t-p1 font-medium">No run yet</div>
          <div className="t-p2 text-[var(--tsr-text-body)]">{installed ? 'Run tests, in the bar below, checks each ticket and shows every step here.' : <>Run <code className="mono rounded bg-[var(--tsr-bg-elevated)] px-1">npm install</code> in the Terminal first.</>}</div>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto bg-[var(--tsr-bg-muted)] px-4 py-3">
          {/* The result at a glance: one block per test, then coverage. */}
          {done && r && !r.error && (
            <div data-act="result" className="mb-3 flex items-center gap-4 rounded-lg border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] px-4 py-3 t-p2">
              <span className="flex items-center gap-0.5" aria-label={`${passed} of ${c.length} tests pass`}>
                {c.map((t) => <span key={`${t.group} ${t.name}`} title={`${t.pass ? 'Pass' : 'Fail'} · ${t.name}`} className={`h-4 w-2 rounded-sm ${t.pass ? 'bg-[var(--tsr-success-strong)]' : 'bg-[var(--tsr-error-strong)]'}`} />)}
                {TASKS.slice(last!.taskAt + 1).flatMap((t) => t.tests).map((n) => <span key={n} title={`Locked · ${n}`} className="h-4 w-2 rounded-sm bg-[var(--tsr-bg-elevated)]" />)}
              </span>
              <span className="font-medium">{passed} of {c.length} tests pass</span>
              {cov && <span className="text-[var(--tsr-text-body)]">Coverage of <span className="mono t-p3">src</span> {cov.statements}%</span>}
              <span className="ml-auto tabular text-[var(--tsr-text-body)]">{secs(RUN_MS)}</span>
            </div>
          )}
          {(canProceed || finished) && (
            <div className="slide-in mb-3 flex items-center gap-3 rounded-lg border border-[var(--tsr-success-strong)]/40 bg-[var(--tsr-success-surface)] px-4 py-3 t-p2">
              <Fa name="o-check-circle" size={16} className="shrink-0 text-[var(--tsr-success-strong)]" />
              {canProceed ? (
                <>
                  <span><span className="font-medium">Ticket {taskAt + 1} passes.</span> Ticket {taskAt + 2} opens next: {TASKS[taskAt + 1].title}.</span>
                  <button type="button" data-act="proceed" onClick={onProceed} className="t-focus ml-auto flex h-9 shrink-0 items-center gap-2 rounded-lg bg-[var(--tsr-interactive-primary)] px-3 t-p2 font-medium text-[var(--tsr-text-on-primary)] transition-colors duration-150 hover:bg-[var(--tsr-interactive-hover)] active:bg-[var(--tsr-interactive-click)]">
                    Proceed to ticket {taskAt + 2} <Fa name="o-arrow-right" size={12} />
                  </button>
                </>
              ) : (
                <span><span className="font-medium">All three tickets pass.</span> Ticket 4 and a test of your own are in the README, if time allows. Submit when you are ready.</span>
              )}
            </div>
          )}
          {/* The steps, as a CI job lists them: state, name, time; the output folds under each. */}
          <ol className="overflow-hidden rounded-lg border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">
            {rows.map((s, i) => {
              const isOpen = open(s)
              return (
                <li key={s.id} data-act={s.state === 'done' && s.status === 'fail' ? 'fail' : undefined} className={i ? 'border-t border-[var(--tsr-border-subtle)]' : ''}>
                  <button type="button" onClick={() => setToggled((t) => ({ ...t, [s.id]: !isOpen }))} aria-expanded={isOpen} disabled={s.state === 'queued'} className="flex h-10 w-full items-center gap-3 px-3 text-left t-p2 hover:bg-[var(--tsr-bg-muted)] disabled:hover:bg-transparent">
                    <Fa name={isOpen ? 'o-chevron-down' : 'o-chevron-right'} size={11} className={`shrink-0 text-[var(--tsr-text-subtle)] ${s.state === 'queued' ? 'opacity-0' : ''}`} />
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                      {s.state === 'queued' ? (
                        <span className="h-2 w-2 rounded-full bg-[var(--tsr-border-primary)]" />
                      ) : s.state === 'running' ? (
                        <span className="spin inline-flex text-[var(--tsr-interactive-primary)]"><Fa name="o-arrow-path" size={14} /></span>
                      ) : s.status === 'pass' ? (
                        <Fa name="o-check-circle" size={16} className="text-[var(--tsr-success-strong)]" />
                      ) : s.status === 'fail' ? (
                        <Fa name="o-x-circle" size={16} className="text-[var(--tsr-error-strong)]" />
                      ) : (
                        <Fa name="o-lock-closed" size={13} className="text-[var(--tsr-text-subtle)]" />
                      )}
                    </span>
                    <span className={`min-w-0 flex-1 truncate ${s.state === 'queued' || (s.state === 'done' && s.status === 'skip') ? 'text-[var(--tsr-text-subtle)]' : s.state === 'running' ? 'font-medium' : ''}`}>{s.title}</span>
                    {s.state !== 'queued' && s.status !== 'skip' && <span className="tabular t-p3 text-[var(--tsr-text-subtle)]">{secs(s.took)}</span>}
                  </button>
                  {isOpen && s.lines.length > 0 && (
                    <div className="mono border-t border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-muted)] py-2 t-p3">
                      {s.lines.map((l, k) => (
                        <div key={k} className="flex gap-3 px-3">
                          <span className="w-5 shrink-0 select-none text-right text-[var(--tsr-text-subtle)]">{k + 1}</span>
                          <span className={`whitespace-pre-wrap ${l.startsWith('✔') ? 'text-[var(--tsr-success-strong)]' : l.startsWith('✖') ? 'text-[var(--tsr-error-strong)]' : l.startsWith('$') ? 'text-[var(--tsr-text-primary)]' : 'text-[var(--tsr-text-body)]'}`}>{l}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </li>
              )
            })}
          </ol>
        </div>
      )}
    </div>
  )
}
