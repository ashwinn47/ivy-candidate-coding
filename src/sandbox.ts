// The sandbox: the candidate's project really runs in the browser. Files are compiled with sucrase (JSX and ES
// imports), loaded through a small module system, and executed inside an iframe so the app has a document of its
// own. Two uses: the Preview renders the app from src/main.jsx, and the test run executes the *.test.jsx files
// with the same API the project uses (Vitest globals, Testing Library, user-event) against a hidden iframe.
import * as ReactNS from 'react'
import * as JsxRuntime from 'react/jsx-runtime'
import * as ReactDOMNS from 'react-dom'
import * as ReactDOMClient from 'react-dom/client'
import { flushSync } from 'react-dom'
import { transform } from 'sucrase'
import { configure, fireEvent, waitFor, within } from '@testing-library/dom'
import userEventReal from '@testing-library/user-event'
import type { File, RunResult, TestResult } from './task'

type Exports = Record<string, unknown>
type Externals = Record<string, unknown>
const esm = (ns: object): Exports => ({ ...(ns as Exports), default: (ns as Exports).default ?? ns, __esModule: true })
const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

// Compile one file. Throws with the file name and position when the code does not parse.
export function compile(name: string, source: string): string {
  try {
    return transform(source, { transforms: ['jsx', 'imports'], jsxRuntime: 'automatic', production: true, filePath: name }).code
  } catch (e) {
    throw new Error(`${name}: ${message(e).replace(/^Error transforming [^:]+: /, '')}`)
  }
}

function resolvePath(from: string, id: string, names: Set<string>): string {
  const parts = from.split('/').slice(0, -1)
  for (const p of id.split('/')) {
    if (p === '.' || p === '') continue
    if (p === '..') parts.pop()
    else parts.push(p)
  }
  const path = parts.join('/')
  return [path, `${path}.js`, `${path}.jsx`, `${path}/index.js`, `${path}/index.jsx`].find((c) => names.has(c)) ?? path
}

// A module system over the files. The code runs in this page's realm (so a RegExp or an array it makes is the same
// kind the libraries check for) but is handed the iframe's `document` and `window`, so the app has a page of its own.
// `globals` are extra names in scope for every file: the test run passes Vitest's describe, it, expect and vi.
function makeLoader(files: File[], win: Window, externals: Externals, search = '', globals: Record<string, unknown> = {}) {
  const byName = new Map(files.map((f) => [f.name, f]))
  const names = new Set(byName.keys())
  const cache = new Map<string, { exports: Exports }>()
  // The app reads window.location.search (the fake API fails with ?fail=1); the iframe has no URL of its own.
  const appWindow = new Proxy(win, {
    get(target, key) {
      if (key === 'location') return { search, href: `http://localhost:5173/${search}`, pathname: '/', hash: '' }
      const v = Reflect.get(target, key)
      return typeof v === 'function' && !('prototype' in v && v.prototype) ? v.bind(target) : v
    },
  })
  const load = (name: string): Exports => {
    const hit = cache.get(name)
    if (hit) return hit.exports
    const f = byName.get(name)
    if (!f) throw new Error(`Cannot find module '${name}'`)
    const mod = { exports: {} as Exports }
    cache.set(name, mod)
    if (name.endsWith('.css')) {
      const style = win.document.createElement('style')
      style.textContent = f.value
      win.document.head.appendChild(style)
      return mod.exports
    }
    if (name.endsWith('.json')) return (mod.exports = { default: JSON.parse(f.value), __esModule: true })
    const code = compile(name, f.value)
    try {
      new Function('require', 'module', 'exports', 'window', 'document', ...Object.keys(globals), `${code}\n//# sourceURL=sandbox/${name}`)(require(name), mod, mod.exports, appWindow, win.document, ...Object.values(globals))
    } catch (e) {
      cache.delete(name)
      throw e instanceof Error && e.message.startsWith(name) ? e : new Error(`${name}: ${message(e)}`)
    }
    return mod.exports
  }
  const require = (from: string) => (id: string) => {
    if (id in externals) return externals[id]
    if (!id.startsWith('.') && !id.startsWith('/')) throw new Error(`Cannot find package '${id}'. Only the packages in package.json are installed.`)
    return load(id.startsWith('/') ? id.slice(1) : resolvePath(from, id, names))
  }
  // vi.mock: the module's exports are replaced in place, so files that imported it earlier see the mock too.
  const mock = (from: string, id: string, factory: () => Exports) => {
    const name = resolvePath(from, id, names)
    const mod = cache.get(name) ?? { exports: {} as Exports }
    cache.set(name, mod)
    for (const k of Object.keys(mod.exports)) delete mod.exports[k]
    Object.assign(mod.exports, factory())
    if (!Object.prototype.hasOwnProperty.call(mod.exports, '__esModule')) mod.exports.__esModule = true
  }
  return { load, mock, names }
}

const baseExternals = (client: Exports): Externals => ({ react: esm(ReactNS), 'react/jsx-runtime': esm(JsxRuntime), 'react-dom': esm(ReactDOMNS), 'react-dom/client': client })

// ---- Preview: render the app from its entry file into the iframe. Returns how to take it down again. ----
export function runApp(files: File[], win: Window, search: string, onError: (text: string) => void): () => void {
  const doc = win.document
  doc.head.innerHTML = ''
  doc.body.innerHTML = '<div id="root"></div>'
  const roots: ReactDOMClient.Root[] = []
  const client = {
    ...esm(ReactDOMClient),
    createRoot: (el: Element, options?: ReactDOMClient.RootOptions) => {
      const root = ReactDOMClient.createRoot(el, { ...options, onUncaughtError: (e) => onError(message(e)), onCaughtError: (e) => onError(message(e)) })
      roots.push(root)
      return root
    },
  }
  const html = files.find((f) => f.name === 'index.html')?.value ?? ''
  const entry = /<script[^>]+src="\/?([^"]+)"/.exec(html)?.[1] ?? 'src/main.jsx'
  try {
    makeLoader(files, win, baseExternals(client), search).load(entry)
  } catch (e) {
    onError(message(e))
  }
  return () => window.setTimeout(() => roots.forEach((r) => r.unmount()), 0)
}

// ---- Tests: Vitest's globals and Testing Library, enough of both for the project's tests and the candidate's own. ----
const firstLines = (e: unknown) => message(e).split('\n').filter(Boolean).slice(0, 2).join(' ').slice(0, 220)
const same = (a: unknown, b: unknown) => {
  try {
    return JSON.stringify(a) === JSON.stringify(b)
  } catch {
    return a === b
  }
}
const show = (v: unknown) => {
  if (v && typeof v === 'object' && 'nodeType' in v) return `<${String((v as unknown as { nodeName: string }).nodeName).toLowerCase()}>`
  try {
    return JSON.stringify(v) ?? String(v)
  } catch {
    return String(v)
  }
}
type Mock = ((...a: unknown[]) => unknown) & { mock: { calls: unknown[][] } }

function makeExpect(doc: Document) {
  const matchers = (got: unknown, not: boolean) => {
    const check = (ok: boolean, text: string) => {
      if (ok === not) throw new Error(not ? `expected not: ${text}` : text)
    }
    const el = got as Element | null
    const fn = got as Mock
    const all: Record<string, (...a: never[]) => void> = {
      toBe: (want: unknown) => check(Object.is(got, want), `expected ${show(want)}, got ${show(got)}`),
      toEqual: (want: unknown) => check(same(got, want), `expected ${show(want)}, got ${show(got)}`),
      toStrictEqual: (want: unknown) => check(same(got, want), `expected ${show(want)}, got ${show(got)}`),
      toBeTruthy: () => check(!!got, `expected a truthy value, got ${show(got)}`),
      toBeFalsy: () => check(!got, `expected a falsy value, got ${show(got)}`),
      toBeNull: () => check(got === null, `expected null, got ${show(got)}`),
      toBeDefined: () => check(got !== undefined, 'expected a defined value'),
      toBeUndefined: () => check(got === undefined, `expected undefined, got ${show(got)}`),
      toBeGreaterThan: (n: number) => check((got as number) > n, `expected more than ${n}, got ${show(got)}`),
      toBeLessThan: (n: number) => check((got as number) < n, `expected less than ${n}, got ${show(got)}`),
      toHaveLength: (n: number) => check((got as { length: number })?.length === n, `expected length ${n}, got ${(got as { length: number })?.length}`),
      toContain: (x: unknown) => check((got as { includes: (x: unknown) => boolean }).includes(x), `expected ${show(got)} to contain ${show(x)}`),
      toMatch: (re: RegExp | string) => check(typeof re === 'string' ? String(got).includes(re) : re.test(String(got)), `expected ${show(got)} to match ${String(re)}`),
      toBeInTheDocument: () => check(!!el && doc.contains(el), 'the element is not in the document'),
      toBeVisible: () => check(!!el && doc.contains(el), 'the element is not visible'),
      toHaveTextContent: (t: string | RegExp) => check(typeof t === 'string' ? (el?.textContent ?? '').includes(t) : t.test(el?.textContent ?? ''), `expected text ${String(t)}, got ${show(el?.textContent)}`),
      toHaveValue: (v: unknown) => check((el as HTMLInputElement | null)?.value == v, `expected value ${show(v)}, got ${show((el as HTMLInputElement | null)?.value)}`),
      toBeChecked: () => check(!!(el as HTMLInputElement | null)?.checked, 'expected the element to be checked'),
      toBeDisabled: () => check(!!(el as HTMLButtonElement | null)?.disabled, 'expected the element to be disabled'),
      toHaveAttribute: (name: string, value?: string) => check(!!el?.hasAttribute(name) && (value === undefined || el.getAttribute(name) === value), `expected attribute ${name}${value === undefined ? '' : `="${value}"`}`),
      toHaveBeenCalled: () => check(fn.mock.calls.length > 0, 'expected the function to have been called'),
      toHaveBeenCalledTimes: (n: number) => check(fn.mock.calls.length === n, `expected ${n} calls, got ${fn.mock.calls.length}`),
      toHaveBeenCalledWith: (...args: unknown[]) => check(fn.mock.calls.some((c) => same(c, args)), `expected a call with ${show(args)}`),
      toThrow: () => {
        let threw = false
        try {
          ;(got as () => void)()
        } catch {
          threw = true
        }
        check(threw, 'expected the function to throw')
      },
    }
    return new Proxy(all, {
      get: (t, k) => (k in t ? t[k as string] : k === 'not' ? matchers(got, !not) : () => { throw new Error(`expect(...).${String(k)} is not available in this sandbox`) }),
    })
  }
  return (got: unknown) => matchers(got, false)
}

const viFn = (impl?: (...a: unknown[]) => unknown) => {
  let current = impl
  const f = ((...args: unknown[]) => {
    f.mock.calls.push(args)
    return current?.(...args)
  }) as Mock & Record<string, (v: unknown) => unknown>
  f.mock = { calls: [] }
  f.mockImplementation = (i: unknown) => ((current = i as typeof impl), f)
  f.mockReturnValue = (v: unknown) => ((current = () => v), f)
  f.mockResolvedValue = (v: unknown) => ((current = () => Promise.resolve(v)), f)
  f.mockRejectedValue = (v: unknown) => ((current = () => Promise.reject(v)), f)
  return f
}

// Runs every *.test.js(x) file for real and reports each test with the describe block it sits in.
export async function runTests(files: File[]): Promise<RunResult> {
  const t0 = performance.now()
  const log: string[] = []
  const results: TestResult[] = []
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.tabIndex = -1
  frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:1024px;height:768px;border:0'
  // The run moves focus into the frame; it goes back to where the candidate was when the run ends.
  const hadFocus = document.activeElement as HTMLElement | null
  document.body.appendChild(frame)
  try {
    const win = frame.contentWindow!
    const doc = win.document
    doc.open()
    doc.write('<!doctype html><html lang="en"><head></head><body></body></html>')
    doc.close()
    // A frame without the system focus (the window is in the background, say) moves its active element but fires
    // no focus events, and user-event needs them to type into React inputs. So they are sent by hand in that case.
    const proto = (win as unknown as { HTMLElement: typeof HTMLElement; FocusEvent: typeof FocusEvent }).HTMLElement.prototype
    const FocusEv = (win as unknown as { FocusEvent: typeof FocusEvent }).FocusEvent
    const nativeFocus = proto.focus
    proto.focus = function (this: HTMLElement, ...args: [FocusOptions?]) {
      const before = doc.activeElement
      nativeFocus.apply(this, args)
      if (!doc.hasFocus() && doc.activeElement === this && before !== this) {
        before?.dispatchEvent(new FocusEv('blur'))
        before?.dispatchEvent(new FocusEv('focusout', { bubbles: true }))
        this.dispatchEvent(new FocusEv('focus'))
        this.dispatchEvent(new FocusEv('focusin', { bubbles: true }))
      }
    }
    configure({ getElementError: (m) => Object.assign(new Error(String(m).split('\n')[0]), { name: 'TestingLibraryElementError' }) })

    const roots: ReactDOMClient.Root[] = []
    const cleanup = () => {
      roots.splice(0).forEach((r) => r.unmount())
      doc.body.innerHTML = ''
    }
    const render = (ui: ReactNS.ReactNode) => {
      const container = doc.createElement('div')
      doc.body.appendChild(container)
      const root = ReactDOMClient.createRoot(container)
      roots.push(root)
      flushSync(() => root.render(ui))
      return { container, baseElement: doc.body, unmount: () => root.unmount(), rerender: (next: ReactNS.ReactNode) => flushSync(() => root.render(next)), ...within(container) }
    }
    type Case = { group: string; name: string; fn: () => unknown }
    const cases: Case[] = []
    const before: (() => unknown)[] = []
    const after: (() => unknown)[] = []
    let group = ''
    let file = ''
    const it = Object.assign((name: string, fn: () => unknown) => void cases.push({ group, name, fn }), { skip: () => {}, only: (name: string, fn: () => unknown) => void cases.push({ group, name, fn }), todo: () => {} })
    const describe = Object.assign(
      (name: string, fn: () => void) => {
        const outer = group
        group = outer ? `${outer} · ${name}` : name
        fn()
        group = outer
      },
      { skip: () => {}, only: (name: string, fn: () => void) => describe(name, fn) },
    )
    let loader: ReturnType<typeof makeLoader>
    const vi = { mock: (id: string, factory: () => Exports) => loader.mock(file, id, factory), fn: viFn, clearAllMocks: () => {}, resetAllMocks: () => {}, restoreAllMocks: () => {} }
    const expect = makeExpect(doc)
    const globals = { describe, it, test: it, expect, vi, beforeEach: (f: () => unknown) => void before.push(f), afterEach: (f: () => unknown) => void after.push(f), beforeAll: (f: () => unknown) => void f(), afterAll: () => {} }
    const userEvent = { setup: (options?: object) => userEventReal.setup({ document: doc, delay: null, ...options }) }
    loader = makeLoader(files, win, {
      ...baseExternals(esm(ReactDOMClient)),
      vitest: { ...globals, __esModule: true },
      '@testing-library/react': { render, screen: within(doc.body), within, waitFor, fireEvent, cleanup, act: (f: () => unknown) => f(), __esModule: true },
      '@testing-library/user-event': { default: userEvent, ...userEvent, __esModule: true },
      '@testing-library/jest-dom': { __esModule: true },
      '@testing-library/jest-dom/vitest': { __esModule: true },
    }, '', globals)

    const testFiles = files.filter((f) => /\.test\.(js|jsx)$/.test(f.name))
    if (!testFiles.length) return { tests: [], log, error: 'No test files found', ms: performance.now() - t0 }
    try {
      // Every source file must compile, as a build would insist, before any test runs.
      for (const f of files) if (/\.(js|jsx)$/.test(f.name)) compile(f.name, f.value)
      for (const f of testFiles) {
        file = f.name
        loader.load(f.name)
      }
    } catch (e) {
      const error = message(e)
      log.push(error)
      return { tests: [], log, error, ms: performance.now() - t0 }
    }

    for (const c of cases) {
      cleanup()
      let timer = 0
      try {
        await Promise.race([
          (async () => {
            for (const b of before) await b()
            await c.fn()
            for (const a of after) await a()
          })(),
          new Promise((_r, reject) => (timer = window.setTimeout(() => reject(new Error('Test timed out after 5 seconds')), 5000))),
        ])
        results.push({ name: c.name, group: c.group, pass: true })
        log.push(`✔ ${c.group ? `${c.group} > ` : ''}${c.name}`)
      } catch (e) {
        const detail = firstLines(e)
        results.push({ name: c.name, group: c.group, pass: false, detail })
        log.push(`✖ ${c.group ? `${c.group} > ` : ''}${c.name}`, `    ${detail}`)
      } finally {
        window.clearTimeout(timer)
      }
    }
    cleanup()
    return { tests: results, log, ms: performance.now() - t0 }
  } finally {
    frame.remove()
    if (hadFocus && hadFocus !== document.body && document.contains(hadFocus)) hadFocus.focus({ preventScroll: true })
  }
}
