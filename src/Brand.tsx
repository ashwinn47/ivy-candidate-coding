import { COMPANY } from './task'

// The company that sent the invitation, as its logo: a mark and its name. Northwind is made up, so the mark is
// too (a north arrow in a square); in the product this is the tenant's own logo.
export function CompanyMark({ size = 72 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" aria-hidden className="shrink-0">
      <rect width="72" height="72" rx="16" fill="var(--tsr-text-primary)" />
      <path d="M36 14 52 54 36 45 20 54Z" fill="var(--tsr-bg-surface)" />
      <path d="M36 14v31l16 9Z" fill="var(--tsr-bg-surface)" opacity="0.55" />
    </svg>
  )
}
export function CompanyLogo({ size = 72, className = '' }: { size?: number; className?: string }) {
  return (
    <span role="img" aria-label={`${COMPANY} logo`} className={`flex items-center text-[var(--tsr-text-primary)] ${className}`} style={{ gap: Math.round(size * 0.28) }}>
      <CompanyMark size={size} />
      <span className="font-semibold tracking-tight" style={{ fontFamily: 'var(--tsr-font)', fontSize: Math.round(size * 0.6), lineHeight: 1 }}>
        {COMPANY}
      </span>
    </span>
  )
}
