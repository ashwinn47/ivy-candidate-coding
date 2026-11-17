import { TASKS, type RunResult, type TestResult } from './task'

// A test run as the candidate sees it: the preset script, step by step, in the manner of a CI job. The tests
// themselves have already executed (sandbox.ts); this lays the result out as steps with their output and how long
// each took. A run is quick: all the steps run together for RUN_MS and finish at once. Tickets go in order: a ticket past the one the candidate
// is on stays locked and is not counted. Tests outside the ticket blocks (the baseline, and any the candidate
// adds in a block of their own) always count.
export type RunStep = { id: string; title: string; ms: number; lines: string[]; status: 'pass' | 'fail' | 'skip' }

const taskOf = (t: TestResult) => TASKS.findIndex((k) => k.group === t.group)
export const counted = (r: RunResult, taskAt: number) => r.tests.filter((t) => taskOf(t) <= taskAt)
// A ticket passes when every test in its block passes, the given ones and any the candidate added there.
export const taskPass = (r: RunResult | null, i: number) => {
  if (!r || r.error) return false
  const mine = r.tests.filter((t) => t.group === TASKS[i].group)
  return TASKS[i].tests.every((n) => mine.find((x) => x.name === n)?.pass) && mine.every((x) => x.pass)
}
// Coverage of src is a stand-in figure that follows the share of passing tests; the sandbox has no instrumenter.
export const coverage = (r: RunResult, taskAt: number) => {
  const c = counted(r, taskAt)
  const p = c.length ? c.filter((t) => t.pass).length / c.length : 0
  return { statements: Math.round(58 + 42 * p), branches: Math.round(50 + 50 * p), functions: Math.round(67 + 33 * p) }
}

const listing = (tests: TestResult[]) => tests.flatMap((x) => (x.pass ? [`✔ ${x.name}`] : [`✖ ${x.name}`, ...(x.detail ? [`    ${x.detail}`] : [])]))

export function plan(r: RunResult, taskAt: number): RunStep[] {
  const broken = !!r.error
  const c = counted(r, taskAt)
  const passed = c.filter((t) => t.pass).length
  const cov = coverage(r, taskAt)
  const steps: RunStep[] = [
    { id: 'setup', title: 'Set up the run', ms: 100, status: 'pass', lines: ['Runner: sandbox ivy-task (Node 22.11, npm 10.9)', 'Checked out develop into /workspace', 'Script: npm run test:run, preset and read only'] },
    { id: 'install', title: 'Install dependencies', ms: 300, status: 'pass', lines: ['$ npm ci', 'added 182 packages in 3s'] },
    broken
      ? { id: 'compile', title: 'Compile', ms: 400, status: 'fail', lines: ['$ vite build --mode test', r.error!] }
      : { id: 'compile', title: 'Compile', ms: 400, status: 'pass', lines: ['$ vite build --mode test', '38 modules transformed'] },
  ]
  if (broken) steps.push({ id: 'base', title: 'Baseline and your own tests', ms: 500, status: 'skip', lines: ['Skipped: the code did not compile'] })
  else {
    const others = r.tests.filter((t) => taskOf(t) < 0)
    steps.push({ id: 'base', title: 'Baseline and your own tests', ms: 300, status: others.every((t) => t.pass) ? 'pass' : 'fail', lines: ['$ vitest run', ...listing(others)] })
  }
  TASKS.forEach((t, i) => {
    const title = `Ticket ${i + 1} · ${t.title}`
    if (broken) return steps.push({ id: t.id, title, ms: 500, status: 'skip', lines: ['Skipped: the code did not compile'] })
    if (i > taskAt) return steps.push({ id: t.id, title, ms: 500, status: 'skip', lines: [`Locked: opens when ticket ${i} passes and you proceed`] })
    steps.push({ id: t.id, title, ms: 400, status: taskPass(r, i) ? 'pass' : 'fail', lines: [`$ vitest run -t "${t.group}"`, ...listing(r.tests.filter((x) => x.group === t.group))] })
  })
  steps.push(
    broken
      ? { id: 'coverage', title: 'Coverage', ms: 500, status: 'skip', lines: ['Skipped: the code did not compile'] }
      : { id: 'coverage', title: 'Coverage', ms: 200, status: 'pass', lines: ['File      Statements   Branches   Functions', `src       ${cov.statements}%          ${cov.branches}%        ${cov.functions}%`] },
  )
  const ticketsDone = TASKS.filter((_t, i) => i <= taskAt && taskPass(r, i)).length
  steps.push({
    id: 'summary',
    title: 'Summary',
    ms: 100,
    status: !broken && passed === c.length ? 'pass' : 'fail',
    lines: broken ? ['The code did not compile, so no test ran', 'Fix the error in the editor, then run again'] : [`${passed} of ${c.length} tests pass`, `${ticketsDone} of ${TASKS.length} tickets done`, passed === c.length ? 'Nothing failing in this run' : 'Fix in the editor, then run again'],
  })
  return steps
}
// How long a run is on screen before its result shows.
export const RUN_MS = 1500
