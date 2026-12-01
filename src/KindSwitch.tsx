import { useEffect, useRef, useState } from 'react'
import { Fa, TsrMenu, TsrMenuItem } from './tessera'
import { KIND, KINDS, LOOK, VERSIONS, VERSION_NOW, switchKind } from './kind'
import { track } from './analytics'

// The presenter's dropdown of versions, in the strip that opens on v: the button says which version is on, and
// the menu (Tessera's, opening upward, since the strip is at the foot of the window) lists them all. Picking
// another opens that version from its landing page.
export function KindSwitch() {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const out = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', out)
    document.addEventListener('keydown', key)
    return () => (document.removeEventListener('mousedown', out), document.removeEventListener('keydown', key))
  }, [open])
  return (
    <div ref={box} data-kind-switch={KIND} className="relative">
      <button type="button" data-act="kind-switch" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} title="Switch version" className="glass-btn glass-text t-p3 w-auto! gap-1.5 px-2.5 font-medium">
        {VERSION_NOW?.label ?? KINDS[KIND].label}
        <Fa name="o-chevron-down" size={12} />
      </button>
      {open && (
        <div className="absolute bottom-[calc(100%+8px)] left-0 z-[70]">
          <TsrMenu width={220}>
            {VERSIONS.map((v) => (
              <TsrMenuItem
                key={v.label}
                radio
                selected={v === VERSION_NOW}
                onClick={() => {
                  setOpen(false)
                  if (v === VERSION_NOW) return
                  track('Version Switched', { from: `${KIND} ${LOOK}`, to: `${v.kind} ${v.look}` })
                  switchKind(v.kind, v.look)
                }}
              >
                <span data-kind={v.kind} data-look={v.look}>{v.label}</span>
              </TsrMenuItem>
            ))}
          </TsrMenu>
        </div>
      )}
    </div>
  )
}
