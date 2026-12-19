import { Disc3, Dumbbell, House, Utensils, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { haptic } from '../lib/haptics'
import { TABS, type Tab } from './tabs'

const ITEMS: Record<Tab, { label: string; Icon: LucideIcon }> = {
  home: { label: 'Home', Icon: House },
  train: { label: 'Train', Icon: Dumbbell },
  food: { label: 'Food', Icon: Utensils },
  progress: { label: 'Progress', Icon: Disc3 },
}

/** The bar at the bottom, like a music app's, with the session in progress above it. */
export function TabBar({ current, onChange, children }: { current: Tab; onChange: (tab: Tab) => void; children?: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-iron from-70% to-transparent px-3 pt-5 pb-[max(calc(var(--safe-bottom)-8px),8px)]">
      <div className="mx-auto max-w-lg">
        {children}
        <nav aria-label="Main" className="grid grid-cols-4">
          {TABS.map((tab) => {
            const { label, Icon } = ITEMS[tab]
            const active = tab === current
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  if (!active) haptic()
                  onChange(tab)
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center gap-1 py-1.5 text-[11px] font-semibold transition-colors ${
                  active ? 'text-chalk' : 'text-faint'
                }`}
              >
                <Icon size={23} strokeWidth={active ? 2.3 : 1.9} className={active ? 'text-plate-red' : ''} aria-hidden="true" />
                {label}
              </button>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
