// A small git for the sandbox: commits are snapshots of the files, the working tree is compared to HEAD, and a
// line diff shows what changed. Enough for status, diff, add, commit and log, in the terminal and in the Changes pane.
import type { File } from './task'

export type Snapshot = Record<string, string>
export type Commit = { id: string; message: string; at: number; files: Snapshot }
export type Change = { name: string; kind: 'modified' | 'added' | 'deleted'; staged: boolean }

export const snapshotOf = (files: File[]): Snapshot => Object.fromEntries(files.map((f) => [f.name, f.value]))
const hash = (s: string) => {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0
  return h.toString(16).padStart(8, '0').slice(0, 7)
}
export const makeCommit = (message: string, files: Snapshot, parent?: string): Commit => ({ id: hash(message + Date.now() + (parent ?? '') + JSON.stringify(files)), message, at: Date.now(), files })

// What differs between HEAD and the working tree.
export function changes(head: Snapshot, files: File[], staged: Set<string>): Change[] {
  const out: Change[] = []
  for (const f of files) {
    if (!(f.name in head)) out.push({ name: f.name, kind: 'added', staged: staged.has(f.name) })
    else if (head[f.name] !== f.value) out.push({ name: f.name, kind: 'modified', staged: staged.has(f.name) })
  }
  for (const name of Object.keys(head)) if (!files.some((f) => f.name === name)) out.push({ name, kind: 'deleted', staged: staged.has(name) })
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

// Line diff by longest common subsequence; files here are small.
export type DiffLine = { kind: ' ' | '+' | '-'; text: string }
export function diffLines(a: string, b: string): DiffLine[] {
  const A = a.split('\n')
  const B = b.split('\n')
  const n = A.length
  const m = B.length
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const out: DiffLine[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (A[i] === B[j]) (out.push({ kind: ' ', text: A[i] }), i++, j++)
    else if (dp[i + 1][j] >= dp[i][j + 1]) (out.push({ kind: '-', text: A[i] }), i++)
    else (out.push({ kind: '+', text: B[j] }), j++)
  }
  while (i < n) out.push({ kind: '-', text: A[i++] })
  while (j < m) out.push({ kind: '+', text: B[j++] })
  return out
}
export const diffStat = (a: string, b: string) => {
  const d = diffLines(a, b)
  return { add: d.filter((l) => l.kind === '+').length, del: d.filter((l) => l.kind === '-').length }
}

// A unified diff as git prints it, hunks collapsed to the changed region with three lines of context.
export function unified(name: string, a: string, b: string): string[] {
  const d = diffLines(a, b)
  const out = [`diff --git a/${name} b/${name}`, `--- a/${name}`, `+++ b/${name}`]
  const changed = d.map((l, i) => (l.kind !== ' ' ? i : -1)).filter((i) => i >= 0)
  if (!changed.length) return out
  const from = Math.max(0, changed[0] - 3)
  const to = Math.min(d.length, changed[changed.length - 1] + 4)
  out.push(`@@ -${from + 1},${d.slice(from, to).filter((l) => l.kind !== '+').length} +${from + 1},${d.slice(from, to).filter((l) => l.kind !== '-').length} @@`)
  for (const l of d.slice(from, to)) out.push(`${l.kind}${l.text}`)
  return out
}

export const ago = (t: number) => {
  const s = Math.round((Date.now() - t) / 1000)
  return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : `${Math.floor(s / 3600)} h ago`
}
