import type { ReactNode } from 'react'

// Small layout helpers for the stories: a labelled row of states, and a column of rows.
export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      <span className="t-p3 w-36 shrink-0 text-[var(--tsr-text-subtle)]">{label}</span>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  )
}

export function Sheet({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-4">{children}</div>
}
