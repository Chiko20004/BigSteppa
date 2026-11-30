import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'

interface SheetProps {
  title: string
  onClose: () => void
  children: ReactNode
  /** Pinned to the bottom, above the home indicator (e.g. the save button). */
  footer?: ReactNode
}

/** A full-screen panel that slides up over the current tab. */
export function Sheet({ title, onClose, children, footer }: SheetProps) {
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
      className="animate-sheet-in fixed inset-0 z-50 flex flex-col bg-iron pt-[env(safe-area-inset-top)]"
    >
      <header className="flex items-center justify-between px-5 pt-3 pb-2">
        <h2 className="text-[22px] font-bold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-mr-2 flex size-11 items-center justify-center rounded-full text-muted active:bg-iron-2"
        >
          <X size={24} />
        </button>
      </header>
      <div className="flex-1 overflow-y-auto px-5 pb-6">{children}</div>
      {footer && (
        <footer className="border-t border-iron-3 px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          {footer}
        </footer>
      )}
    </div>
  )
}
