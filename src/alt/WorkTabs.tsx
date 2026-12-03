import type { ReactNode } from 'react'
import { Fa, type FaName } from '../tessera'
import { Markdown, OpenFile } from '../Markdown'

// One workspace for every section (v253, Mani on 1 Dec: "whiteboard is also a tab ... it's all the same editor, same
// stack ... just like preview, tests, code, whiteboard"). The whiteboard and spreadsheet versions open in the coding
// workspace's own tab strip: the brief as README.md, beside the board or the sheet. The strip is drawn as the
// coding workspace's is (icon or file tag, name, a 2px line under the open tab), 45 high to line up with the side
// panel's header.
export type WorkTab = { id: string; label: string; icon?: FaName; tag?: string }
export function WorkTabs({ tabs, active, onPick }: { tabs: WorkTab[]; active: string; onPick: (id: string) => void }) {
  return (
    <div data-work-tabs role="tablist" className="flex h-[53px] shrink-0 items-end border-b border-[var(--tsr-border-subtle)] bg-[var(--tsr-bg-surface)]">
      {tabs.map((t) => {
        const on = t.id === active
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            data-act={'tab:' + t.id}
            onClick={() => onPick(t.id)}
            className={`relative flex h-10 shrink-0 items-center gap-1.5 border-r border-[var(--tsr-border-subtle)] px-3 t-p2 transition-colors duration-150 ${on ? 'bg-[var(--tsr-bg-elevated)] font-medium text-[var(--tsr-text-primary)]' : 'text-[var(--tsr-text-body)] hover:bg-[var(--tsr-bg-muted)] hover:text-[var(--tsr-text-primary)]'}`}
          >
            {/* The open tab is a filled box with a bar along its top (v276, as the workspace's tabs). */}
            {on && <span className="absolute inset-x-0 top-0 h-0.5 bg-[var(--tsr-interactive-primary)]" />}
            {t.icon ? <Fa name={t.icon} size={13} /> : <span className="mono rounded bg-[var(--tsr-bg-elevated)] px-1 t-p4 font-medium text-[var(--tsr-interactive-link)]">{t.tag}</span>}
            {t.label}
          </button>
        )
      })}
    </div>
  )
}

// The brief tab: the README, with its links to the other tab ("tab:whiteboard", "tab:sheet") switching to it.
export function BriefTab({ source, onLink, hidden }: { source: string; onLink: (to: string) => void; hidden: boolean }) {
  return (
    <div data-brief-tab className={hidden ? 'hidden' : 'absolute inset-0 overflow-auto bg-[var(--tsr-bg-surface)]'}>
      <div className="mx-auto max-w-[780px] px-5 py-3">
        <OpenFile.Provider value={onLink}>
          <Markdown source={source} />
        </OpenFile.Provider>
      </div>
    </div>
  )
}

// The other tab's pane, kept mounted while the brief is open so nothing drawn or typed is lost.
export function KeptPane({ hidden, children }: { hidden: boolean; children: ReactNode }) {
  // Excalidraw sets some of its controls visible on their own, so hiding the pane alone left its zoom buttons
  // over the brief; `data-kept-hidden` hides everything inside it (index.css).
  return <div {...(hidden ? { 'data-kept-hidden': '' } : {})} className={`absolute inset-0 ${hidden ? 'invisible' : ''}`}>{children}</div>
}
