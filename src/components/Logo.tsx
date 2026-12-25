/** LifeOS mark: a lime and lavender ring with a check. `check` sets the check colour (defaults to the page text colour). */
export function Logo({ size = 64, check = 'var(--tx)', title }: { size?: number; check?: string; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} focusable="false">
      <path d="M12 32A20 20 0 0 1 52 32" fill="none" stroke="#CADB78" strokeWidth="9" strokeLinecap="round" />
      <path d="M52 32A20 20 0 0 1 12 32" fill="none" stroke="#ABA1D9" strokeWidth="9" strokeLinecap="round" />
      <path d="M24 33l6 6 11-13" fill="none" stroke={check} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
