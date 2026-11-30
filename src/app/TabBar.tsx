import { ChartLine, Dumbbell, House, Utensils, type LucideIcon } from 'lucide-react'
import type { Tab } from './tabs'

const ITEMS: readonly { tab: Tab; label: string; Icon: LucideIcon }[] = [
  { tab: 'home', label: 'Home', Icon: House },
  { tab: 'train', label: 'Train', Icon: Dumbbell },
  { tab: 'food', label: 'Food', Icon: Utensils },
  { tab: 'progress', label: 'Progress', Icon: ChartLine },
]

export function TabBar({ current, onChange }: { current: Tab; onChange: (tab: Tab) => void }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-iron-3 bg-iron/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {ITEMS.map(({ tab, label, Icon }) => {
          const active = tab === current
          return (
            <li key={tab}>
              <button
                type="button"
                onClick={() => onChange(tab)}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full flex-col items-center gap-1 pt-2.5 pb-2 text-[12px] ${
                  active ? 'font-semibold text-chalk' : 'text-muted'
                }`}
              >
                <Icon size={24} strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
                {label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
