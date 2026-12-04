// The spreadsheet's arithmetic: a cell holds what was typed (`raw`); its value is a number, text, or an error.
// A formula starts with "=": numbers, cell references (B2), ranges inside functions (SUM(B2:D2)), + - * / and
// brackets, a trailing % (divides by 100), and SUM, AVERAGE (or AVG), MIN, MAX, COUNT and ROUND(x, places).
// An empty cell counts as 0. Errors: #ERROR for a formula that cannot be read, #DIV/0, #CYCLE for a cell that
// refers back to itself.
export type Value = number | string
export const COLS = 'ABCDEFG'
export const isError = (v: Value) => typeof v === 'string' && v.startsWith('#')
const ref = (c: number, r: number) => `${COLS[c]}${r + 1}`
export const parseRef = (s: string) => {
  const m = /^([A-Z])(\d+)$/.exec(s.toUpperCase())
  return m ? { c: COLS.indexOf(m[1]), r: Number(m[2]) - 1 } : null
}

export function plain(raw: string): Value {
  const t = raw.trim()
  if (!t) return ''
  const n = Number(t.replace(/,/g, '').replace(/%$/, ''))
  if (!Number.isNaN(n)) return t.endsWith('%') ? n / 100 : n
  return t
}

class Fail extends Error {}

export function evaluate(raw: string, get: (id: string, seen: Set<string>) => Value, seen: Set<string>): Value {
  if (!raw.trim().startsWith('=')) return plain(raw)
  const src = raw.trim().slice(1).toUpperCase().replace(/\s+/g, '')
  let i = 0
  const peek = () => src[i]
  const eat = (ch: string) => (src[i] === ch ? (i++, true) : false)
  const num = (v: Value): number => {
    if (v === '') return 0
    if (typeof v === 'number') return v
    if (isError(v)) throw new Fail(v)
    throw new Fail('#ERROR')
  }
  const cell = (id: string) => get(id, seen)
  const range = (a: string, b: string): Value[] => {
    const p = parseRef(a)
    const q = parseRef(b)
    if (!p || !q) throw new Fail('#ERROR')
    const out: Value[] = []
    for (let r = Math.min(p.r, q.r); r <= Math.max(p.r, q.r); r++) for (let c = Math.min(p.c, q.c); c <= Math.max(p.c, q.c); c++) out.push(cell(ref(c, r)))
    return out
  }
  const word = () => {
    const m = /^[A-Z]+\d*/.exec(src.slice(i))
    if (!m) throw new Fail('#ERROR')
    i += m[0].length
    return m[0]
  }
  const args = (): Value[][] => {
    const list: Value[][] = []
    if (eat(')')) return list
    for (;;) {
      const save = i
      const m = /^([A-Z]\d+):([A-Z]\d+)/.exec(src.slice(i))
      if (m && (src[i + m[0].length] === ',' || src[i + m[0].length] === ')')) {
        i += m[0].length
        list.push(range(m[1], m[2]))
      } else {
        i = save
        list.push([expr()])
      }
      if (eat(')')) return list
      if (!eat(',')) throw new Fail('#ERROR')
    }
  }
  const call = (name: string): number => {
    const a = args()
    const nums = a.flat().filter((v) => v !== '' && typeof v === 'number') as number[]
    for (const v of a.flat()) if (isError(v)) throw new Fail(v as string)
    switch (name) {
      case 'SUM':
        return nums.reduce((s, n) => s + n, 0)
      case 'AVERAGE':
      case 'AVG':
        if (!nums.length) throw new Fail('#DIV/0')
        return nums.reduce((s, n) => s + n, 0) / nums.length
      case 'MIN':
        return nums.length ? Math.min(...nums) : 0
      case 'MAX':
        return nums.length ? Math.max(...nums) : 0
      case 'COUNT':
        return nums.length
      case 'ROUND': {
        const [x, places = [0]] = a
        const p = 10 ** num(places[0])
        return Math.round(num(x[0]) * p) / p
      }
      default:
        throw new Fail('#ERROR')
    }
  }
  function primary(): number {
    if (eat('(')) {
      const v = expr()
      if (!eat(')')) throw new Fail('#ERROR')
      return v
    }
    const n = /^\d+(\.\d+)?|^\.\d+/.exec(src.slice(i))
    if (n) {
      i += n[0].length
      return Number(n[0])
    }
    const w = word()
    if (eat('(')) return call(w)
    if (!parseRef(w)) throw new Fail('#ERROR')
    return num(cell(w))
  }
  function factor(): number {
    if (eat('-')) return -factor()
    if (eat('+')) return factor()
    let v = primary()
    while (eat('%')) v /= 100
    return v
  }
  function term(): number {
    let v = factor()
    for (;;) {
      if (eat('*')) v *= factor()
      else if (eat('/')) {
        const d = factor()
        if (d === 0) throw new Fail('#DIV/0')
        v /= d
      } else return v
    }
  }
  function expr(): number {
    let v = term()
    for (;;) {
      if (eat('+')) v += term()
      else if (eat('-')) v -= term()
      else return v
    }
  }
  try {
    const v = expr()
    if (i < src.length || peek() !== undefined) throw new Fail('#ERROR')
    return Number.isFinite(v) ? v : '#ERROR'
  } catch (e) {
    return e instanceof Fail ? e.message : '#ERROR'
  }
}

// Every cell's value, from what was typed in each.
export function compute(raw: Record<string, string>): Record<string, Value> {
  const out: Record<string, Value> = {}
  const get = (id: string, seen: Set<string>): Value => {
    if (id in out) return out[id]
    if (seen.has(id)) return '#CYCLE'
    const next = new Set(seen).add(id)
    const v = evaluate(raw[id] ?? '', get, next)
    out[id] = v
    return v
  }
  for (const id of Object.keys(raw)) get(id, new Set())
  return out
}

// A value as the cell shows it: whole numbers with thousands separators, others to two places at most.
export function show(v: Value): string {
  if (typeof v === 'string') return v
  if (Number.isInteger(v)) return v.toLocaleString('en-US')
  return v.toLocaleString('en-US', { maximumFractionDigits: 2 })
}
