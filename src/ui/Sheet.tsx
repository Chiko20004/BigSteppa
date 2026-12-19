import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'

interface SheetProps {
  title: string
  onClose: () => void
  children: ReactNode
  /** Pinned to the bottom, above the home indicator (e.g. the save button). */
  footer?: ReactNode
  /** Something to show next to the title, like the workout clock. */
  aside?: ReactNode
}

/** A full-screen panel that slides up over the current tab. */
export function Sheet({ title, onClose, children, footer, aside }: SheetProps) {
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
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="animate-sheet-in fixed inset-0 z-50 flex flex-col bg-iron pt-[var(--safe-top)]"
    >
      <header className="flex items-center gap-3 px-5 pt-3 pb-3">
        <h2 className="goth min-w-0 flex-1 truncate pt-1 text-[34px]">{title}</h2>
        {aside}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="press -mr-1 flex size-10 shrink-0 items-center justify-center rounded-full bg-iron-2 text-chalk"
        >
          <X size={20} strokeWidth={2.4} />
        </button>
      </header>
      <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-8">{children}</div>
      {footer && (
        <footer className="relative px-5 pt-3 pb-[max(12px,var(--safe-bottom))]">
          {/* Content fades out under the footer instead of a hard line. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-8 h-8 bg-gradient-to-t from-iron to-transparent"
          />
          {footer}
        </footer>
      )}
    </div>
  )
}
