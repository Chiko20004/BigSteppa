import { useEffect, type ReactNode } from 'react'

/**
 * A full-screen page that slides up over the tabs, with a glow of colour at
 * the top like a music app's player. For Now playing and album pages.
 */
export function Stage({
  label,
  tint = 'var(--color-red-deep)',
  onClose,
  children,
}: {
  label: string
  tint?: string
  onClose: () => void
  children: ReactNode
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose])

  return (
    <div role="dialog" aria-modal="true" aria-label={label} className="animate-sheet-in fixed inset-0 z-50 overflow-x-hidden overflow-y-auto overscroll-contain bg-iron">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[80vh]"
        style={{ background: `radial-gradient(120% 70% at 50% 0%, ${tint} 0%, transparent 70%)` }}
      />
      <div className="relative mx-auto max-w-lg px-5 pt-[calc(var(--safe-top)+8px)] pb-[calc(var(--safe-bottom)+40px)]">{children}</div>
    </div>
  )
}
