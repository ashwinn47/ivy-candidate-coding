import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import { TsrButton } from './tessera'

// One markdown renderer for the brief on the stage, the README and help pages in the editor. Enough for a README:
// headings, fenced code (also inside a list item), tables, rules, bulleted and numbered items with their indent,
// inline code, bold and links, and illustrations: an image whose address starts with `illustration:` draws one of
// the pictures below instead of loading a file.

// Links to another file in the project open that file; the editor supplies how. Since v253 a link can also open a
// tool tab ("tab:whiteboard", "tab:preview") or a file at a line ("src/App.jsx#L12"): the same one-stack workspace,
// where the brief points straight at the board or the code (Mani on 1 Dec: "deep linking").
export const OpenFile = createContext<((name: string) => void) | null>(null)
// The project's files as they are now, for code embedded in a brief (v253).
export const ProjectFiles = createContext<{ name: string; value: string }[] | null>(null)

const C = {
  line: 'var(--tsr-border-primary)',
  soft: 'var(--tsr-border-subtle)',
  fill: 'var(--tsr-bg-muted)',
  white: 'var(--tsr-bg-surface)',
  blue: 'var(--tsr-interactive-primary)',
  pale: 'var(--tsr-bg-accent)',
  text: 'var(--tsr-text-body)',
  dim: 'var(--tsr-text-subtle)',
}

// Where something is in the workspace: the layout in small, with one part lit.
type Part = 'files' | 'terminal' | 'preview' | 'tests' | 'run' | 'submit' | 'chat' | 'address'
function Where({ at, label }: { at: Part; label: string }) {
  const tabs: [string, Part | null][] = [['Terminal', 'terminal'], ['README', null], ['App.jsx', null], ['Preview', 'preview'], ['Tests', 'tests']]
  const on = (p: Part) => at === p || (p === 'preview' && at === 'address')
  return (
    <svg viewBox="0 0 440 194" role="img" aria-label={label} className="w-full max-w-[440px] rounded-lg border" style={{ borderColor: C.soft, background: C.white }}>
      {/* The bar along the top: Submit at its right (v274: it took Leave's place; there is no bar along the bottom). */}
      <rect x="0" y="0" width="440" height="18" fill={C.fill} />
      <line x1="0" y1="18" x2="440" y2="18" stroke={C.soft} />
      <rect x="390" y="2" width="44" height="14" rx="4" fill={C.blue} stroke={at === 'submit' ? C.text : 'none'} strokeWidth="2" />
      <text x="412" y="12" fontSize="7.5" textAnchor="middle" fill={C.white}>Submit</text>
      <g transform="translate(0 18)">
        {/* files, editor, chat */}
        <rect x="0" y="0" width="92" height="176" fill={at === 'files' ? C.pale : C.white} stroke={at === 'files' ? C.blue : 'none'} strokeWidth="2" />
        {[18, 32, 46, 60, 74, 88].map((y, i) => <rect key={y} x={i % 3 ? 22 : 12} y={y} width={i % 3 ? 44 : 56} height="5" rx="2.5" fill={C.line} />)}
        <text x="12" y="11" fontSize="8" fill={C.dim}>Files</text>
        <line x1="92" y1="0" x2="92" y2="176" stroke={C.soft} />
        <line x1="330" y1="0" x2="330" y2="176" stroke={C.soft} />
        <rect x="330" y="0" width="110" height="176" fill={at === 'chat' ? C.pale : C.white} stroke={at === 'chat' ? C.blue : 'none'} strokeWidth="2" />
        <text x="340" y="11" fontSize="8" fill={C.dim}>Chat with Ivy</text>
        {[30, 52, 74].map((y) => <rect key={y} x="340" y={y} width="76" height="14" rx="4" fill={C.fill} />)}
        <rect x="340" y="150" width="90" height="20" rx="4" fill={C.white} stroke={C.line} />
        {/* tab strip, with Run tests at its right end */}
        <line x1="92" y1="20" x2="330" y2="20" stroke={C.soft} />
        {tabs.map(([name, part], i) => {
          const x = 96 + i * 37
          const lit = !!part && on(part)
          return (
            <g key={name}>
              <rect x={x} y="3" width="35" height="14" rx="3" fill={lit ? C.blue : 'transparent'} />
              <text x={x + 17.5} y="13" fontSize="6.5" textAnchor="middle" fill={lit ? C.white : C.text}>{name}</text>
            </g>
          )
        })}
        <rect x="282" y="3" width="44" height="14" rx="4" fill={C.white} stroke={at === 'run' ? C.blue : C.line} strokeWidth={at === 'run' ? 2 : 1} />
        <text x="304" y="13" fontSize="6.5" textAnchor="middle" fill={C.text}>Run tests</text>
        {/* what the lit tab shows */}
        {at === 'terminal' && (
          <g>
            <rect x="100" y="28" width="222" height="132" rx="4" fill={C.fill} />
            <text x="108" y="44" fontSize="8" fontFamily="monospace" fill={C.text}>node → /workspace $ npm install</text>
            <rect x="108" y="50" width="6" height="9" fill={C.blue} />
          </g>
        )}
        {(at === 'preview' || at === 'address') && (
          <g>
            <rect x="100" y="28" width="222" height="12" rx="3" fill={at === 'address' ? C.pale : C.fill} stroke={at === 'address' ? C.blue : 'none'} strokeWidth="1.5" />
            <text x="106" y="37" fontSize="7" fontFamily="monospace" fill={C.text}>https://5173-ivy-task…/ {at === 'address' ? '?fail=1' : ''}</text>
            <text x="130" y="60" fontSize="10" fontWeight="600" fill={C.text}>Bookshelf</text>
            {[68, 92, 116, 140].map((y) => <rect key={y} x="130" y={y} width="162" height="18" rx="4" fill={C.fill} />)}
          </g>
        )}
        {at === 'tests' && (
          <g>
            {[30, 48, 66, 84, 102].map((y, i) => (
              <g key={y}>
                <circle cx="110" cy={y + 7} r="4" fill={i === 3 ? 'var(--tsr-error-strong)' : 'var(--tsr-success-strong)'} />
                <rect x="120" y={y + 4} width={i === 3 ? 120 : 90} height="6" rx="3" fill={C.line} />
              </g>
            ))}
          </g>
        )}
        {(at === 'files' || at === 'run' || at === 'submit' || at === 'chat') && [34, 46, 58, 70, 82, 94].map((y, i) => <rect key={y} x="104" y={y} width={[120, 170, 90, 150, 60, 130][i]} height="5" rx="2.5" fill={C.soft} />)}
        {/* the status line under the editor: the branch and commits now live here */}
        <line x1="92" y1="166" x2="330" y2="166" stroke={C.soft} />
        <text x="98" y="173" fontSize="6" fontFamily="monospace" fill={C.dim}>/workspace  ⎇ develop · 1 commit</text>
      </g>
    </svg>
  )
}

// A task as a picture: what the app does now, beside what it should do.
function Pane({ title, tone, children }: { title: string; tone: 'now' | 'want'; children: ReactNode }) {
  return (
    <div className="min-w-0 flex-1 rounded-lg border border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)] p-3">
      <div className={`mb-2 inline-flex h-5.5 items-center rounded-full px-2 t-p3 font-medium ${tone === 'now' ? 'bg-[var(--tsr-red-fill)] text-[var(--tsr-red-text)]' : 'bg-[var(--tsr-green-fill)] text-[var(--tsr-green-text)]'}`}>{title}</div>
      <div className="flex flex-col gap-1.5 t-p3">{children}</div>
    </div>
  )
}
const Field = ({ text }: { text: string }) => <div className="mono flex h-7 items-center rounded border border-[var(--tsr-border-primary)] px-2 t-p3">{text}<span className="ml-0.5 h-3.5 w-px bg-[var(--tsr-text-primary)]" /></div>
const Book = ({ title, star }: { title: string; star?: '☆' | '★' }) => (
  <div className="flex h-8 items-center justify-between rounded-md bg-[var(--tsr-bg-muted)] px-2">
    <span className="font-medium">{title}</span>
    {star && <span className="t-p1 text-[var(--tsr-warning-strong)]">{star}</span>}
  </div>
)
const Count = ({ text }: { text: string }) => <div className="text-[var(--tsr-text-body)]">{text}</div>
const Empty = () => <div className="flex h-8 items-center justify-center rounded-md border border-dashed border-[var(--tsr-border-primary)] text-[var(--tsr-text-subtle)]">nothing listed</div>

function Task({ n }: { n: string }) {
  if (n === '1')
    return (
      <div className="flex gap-3">
        <Pane title="Now" tone="now"><Field text="dune" /><Count text="0 books" /><Empty /></Pane>
        <Pane title="Expected" tone="want"><Field text="dune" /><Count text="1 books" /><Book title="Dune" /></Pane>
      </div>
    )
  if (n === '2')
    return (
      <div className="flex gap-3">
        <Pane title="Now, after a click on the star" tone="now"><Count text="10 books · 0 favorites" /><Book title="Dune" star="☆" /></Pane>
        <Pane title="Expected" tone="want"><Count text="10 books · 1 favorites" /><Book title="Dune" star="★" /></Pane>
      </div>
    )
  return (
    <div className="flex gap-3">
      <Pane title="Now" tone="now"><Field text="Search by title…" /><Count text="no way to sort" /><Book title="Cherry" /><Book title="Apple" /><Book title="Banana" /></Pane>
      <Pane title="Expected, with Title (A-Z) chosen" tone="want">
        <div className="flex items-center gap-2">Sort by <span className="flex h-7 items-center gap-2 rounded border border-[var(--tsr-interactive-primary)] px-2">Title (A-Z) <span className="text-[var(--tsr-text-subtle)]">▾</span></span></div>
        <Count text="Default · Title (A-Z) · Year (newest first) · Rating (highest first)" />
        <Book title="Apple" /><Book title="Banana" /><Book title="Cherry" />
      </Pane>
    </div>
  )
}

function Picture({ id, alt }: { id: string; alt: string }) {
  const [kind, name] = id.split('/')
  return (
    <figure className="my-3">
      {kind === 'task' ? <Task n={name} /> : <Where at={name as Part} label={alt} />}
      <figcaption className="mt-1.5 t-p3 text-[var(--tsr-text-subtle)]">{alt}</figcaption>
    </figure>
  )
}

function Link({ to, children }: { to: string; children: ReactNode }) {
  const open = useContext(OpenFile)
  const inProject = !/^[a-z]+:/i.test(to) || to.startsWith('tab:')
  if (inProject && open) return <button data-md-link={to} type="button" onClick={() => open(to.replace(/^\.?\//, ''))} className="font-medium text-[var(--tsr-interactive-link)] hover:underline">{children}</button>
  return <span className="font-medium text-[var(--tsr-interactive-link)]">{children}</span>
}

export const inline = (s: string): ReactNode[] =>
  s.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).map((p, i) => {
    if (p.startsWith('`')) return <code key={i} className="mono rounded bg-[var(--tsr-bg-elevated)] px-1 text-[0.9em]">{p.slice(1, -1)}</code>
    if (p.startsWith('**')) return <b key={i} className="font-medium">{p.slice(2, -2)}</b>
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(p)
    if (link) return <Link key={i} to={link[2]}>{link[1]}</Link>
    return p
  })

// A line that is being spoken about gets a band; the test is a plain substring of the markdown source.
const band = (l: string, hl?: string) => (hl && l.includes(hl) ? 'line-band' : '')
const NUM = /^\d+\. /
const IMG = /^!\[([^\]]*)\]\(illustration:([^)]+)\)$/

// The blocks under a heading.
export function Body({ lines, hl }: { lines: string[]; hl?: string }) {
  const out: ReactNode[] = []
  let i = 0
  while (i < lines.length) {
    const raw = lines[i]
    const l = raw.trim()
    const indent = raw.length - raw.trimStart().length
    const img = IMG.exec(l)
    if (l.startsWith('```embed ')) {
      // A fence opened with "```embed src/App.jsx :: an anchor" and closed on the next line: lines of a project file,
      // live, around the first line holding the anchor.
      const [file, anchor] = l.slice(9).split('::').map((x) => x.trim())
      i++
      while (i < lines.length && !lines[i++].trim().startsWith('```'));
      out.push(<Embed key={out.length} file={file} anchor={anchor ?? ''} />)
    } else if (l.startsWith('```')) {
      const code: string[] = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        const c = lines[i++]
        code.push(c.slice(Math.min(indent, c.length - c.trimStart().length)))
      }
      i++
      out.push(
        <pre key={out.length} className="mono my-2 rounded-lg bg-[var(--tsr-bg-muted)] p-4 t-p2" style={{ marginLeft: indent ? 28 : 0 }}>
          {code.map((c, k) => (
            <div key={k} className={`-mx-2 rounded px-2 transition-colors duration-300 ${band(c, hl)}`}>{c}</div>
          ))}
        </pre>,
      )
    } else if (img) {
      out.push(<Picture key={out.length} id={img[2]} alt={img[1]} />)
      i++
    } else if (l === '---') {
      out.push(<hr key={out.length} className="my-4 border-[var(--tsr-border-subtle)]" />)
      i++
    } else if (l.startsWith('| ')) {
      const rows: string[][] = []
      while (i < lines.length && lines[i].trim().startsWith('| ')) rows.push(lines[i++].split('|').slice(1, -1).map((c) => c.trim()))
      const [head, , ...body] = rows
      out.push(
        <table key={out.length} className="my-2 w-full t-p2">
          <thead><tr>{head.map((c) => <th key={c} className="border-b border-[var(--tsr-border-subtle)] py-1.5 text-left font-medium">{c}</th>)}</tr></thead>
          <tbody>{body.map((r, ri) => <tr key={ri} className={band(r.join('|'), hl)}>{r.map((c, ci) => <td key={ci} className="border-b border-[var(--tsr-border-subtle)] py-1.5 pr-4">{inline(c)}</td>)}</tr>)}</tbody>
        </table>,
      )
    } else if (l.startsWith('- ') || NUM.test(l)) {
      const numbered = NUM.test(l)
      out.push(
        <div key={out.length} className={`flex gap-2 rounded px-2 py-0.5 t-p1 transition-colors duration-300 ${band(l, hl)}`} style={{ marginLeft: 4 + indent * 10 }}>
          <span className="tabular w-4 shrink-0 text-[var(--tsr-text-subtle)]">{numbered ? NUM.exec(l)![0].trim() : '•'}</span>
          <span>{inline(l.replace(numbered ? NUM : /^- /, ''))}</span>
        </div>,
      )
      i++
    } else if (l) {
      out.push(<p key={out.length} className={`my-2 rounded px-2 t-p1 transition-colors duration-300 ${band(l, hl)}`} style={{ marginLeft: indent ? 28 : 0 }}>{inline(l)}</p>)
      i++
    } else i++
  }
  return <>{out}</>
}

// Code from a project file shown in the brief, as it is in the file now (Mani on 1 Dec: "a file embed snippet"):
// the line with the anchor, one line before it and two after, with their numbers; Open goes to that line in the
// editor. If the anchor is no longer in the file (the candidate has changed it), it says so and still opens the file.
function Embed({ file, anchor }: { file: string; anchor: string }) {
  const files = useContext(ProjectFiles)
  const open = useContext(OpenFile)
  const lines = (files?.find((f) => f.name === file)?.value ?? '').split('\n')
  const at = anchor ? lines.findIndex((x) => x.includes(anchor)) : 0
  const from = Math.max(0, at - 1)
  const shown = at < 0 ? [] : lines.slice(from, at + 3)
  return (
    <figure data-embed={file} className="my-3 overflow-hidden rounded-lg border border-[var(--tsr-border-subtle)]">
      <figcaption className="flex h-9 items-center gap-2 border-b border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-muted)] px-3 t-p3 text-[var(--tsr-text-body)]">
        <span className="mono font-medium text-[var(--tsr-text-primary)]">{file}</span>
        {at >= 0 && <span className="tabular">lines {from + 1} to {from + shown.length}</span>}
        {open && (
          <button type="button" data-act="embed-open" onClick={() => open(at >= 0 ? `${file}#L${at + 1}` : file)} className="ml-auto font-medium text-[var(--tsr-interactive-link)] hover:underline">
            Open
          </button>
        )}
      </figcaption>
      {at < 0 ? (
        <p className="px-3 py-2 t-p2 text-[var(--tsr-text-body)]">This code has changed since the brief was written.</p>
      ) : (
        <pre className="mono overflow-x-auto bg-[var(--tsr-bg-surface)] py-2 t-p2">
          {shown.map((c, k) => (
            <div key={k} className={`flex px-3 ${from + k === at ? 'bg-[var(--tsr-bg-accent)]' : ''}`}>
              <span className="tabular w-8 shrink-0 select-none text-right text-[var(--tsr-text-subtle)]">{from + k + 1}</span>
              <span className="pl-4">{c}</span>
            </div>
          ))}
        </pre>
      )}
    </figure>
  )
}

// A markdown file split at its headings: the title block first, then one part per `##`.
export type MdSection = { id: string; title: string; level: 1 | 2; body: string[] }
export function sections(md: string): MdSection[] {
  const out: MdSection[] = []
  let fenced = false
  for (const line of md.split('\n')) {
    if (line.trim().startsWith('```')) fenced = !fenced
    if (!fenced && line.startsWith('## ')) out.push({ id: line.slice(3).toLowerCase().replace(/[^a-z0-9]+/g, '-'), title: line.slice(3), level: 2, body: [] })
    else if (!fenced && line.startsWith('# ')) out.push({ id: 'top', title: line.slice(2), level: 1, body: [] })
    else if (out.length) out[out.length - 1].body.push(line)
    else out.push({ id: 'top', title: '', level: 1, body: [line] })
  }
  return out
}
// The same two heading styles wherever a markdown file is shown.
export const Heading = ({ s }: { s: MdSection }) => (s.level === 1 ? (s.title ? <h2 className="t-h2">{s.title}</h2> : null) : <h3 className="mt-3 t-h4 font-medium">{s.title}</h3>)

// A whole file, rendered: what the editor shows for a markdown file until the candidate asks for the source.
// `focus` is for the walkthrough of the brief: the sections named are lit and scrolled to, the rest dim, and with
// `onConfirm` the last lit section ends in a button for the candidate to say they have read it. A name matches a
// section by its id or the start of it ('task-1' is "Task 1: Search is too strict").
export function Markdown({ source, focus, onConfirm }: { source: string; focus?: string[] | null; onConfirm?: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const lit = (id: string) => !!focus?.some((f) => id === f || id.startsWith(f + '-'))
  const key = focus?.join(' ') ?? ''
  useEffect(() => {
    if (key) box.current?.querySelector('[data-focus]')?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [key])
  const parts = sections(source)
  const last = focus ? parts.map((x) => lit(x.id)).lastIndexOf(true) : -1
  return (
    <div ref={box}>
      {parts.map((s, i) => (
        <div key={s.id + i} data-section={s.id} {...(lit(s.id) ? { 'data-focus': '' } : {})} className={`scroll-mt-3 rounded-lg px-3 py-1 transition-[opacity,background-color,box-shadow] duration-300 ${focus ? (lit(s.id) ? 'bg-[var(--tsr-bg-accent)] shadow-[inset_0_0_0_1px_var(--tsr-border-accent-subtle)]' : 'opacity-35') : ''}`}>
          <Heading s={s} />
          <Body lines={s.body} />
          {onConfirm && i === last && (
            <div className="flex justify-end pb-2 pt-1">
              <TsrButton type="primary" icon="o-check" data-act="got-it" onClick={onConfirm}>
                Got it
              </TsrButton>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
