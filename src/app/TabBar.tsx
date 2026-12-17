import { ChartLine, Dumbbell, House, Utensils, type LucideIcon } from 'lucide-react'
import { haptic } from '../lib/haptics'
import { TABS, type Tab } from './tabs'

const ITEMS: Record<Tab, { label: string; Icon: LucideIcon }> = {
  home: { label: 'Home', Icon: House },
  train: { label: 'Train', Icon: Dumbbell },
  food: { label: 'Food', Icon: Utensils },
  progress: { label: 'Progress', Icon: ChartLine },
}

/** Floating bar at the bottom. The chalk pill slides to the tab you pick. */
export function TabBar({ current, onChange }: { current: Tab; onChange: (tab: Tab) => void }) {
  const index = TABS.indexOf(current)

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-[max(calc(var(--safe-bottom)-10px),12px)] z-40 px-4"
    >
      <ul className="glass relative mx-auto grid h-[64px] max-w-lg grid-cols-4 rounded-full p-1.5">
        <li
          aria-hidden="true"
          className="absolute inset-y-1.5 left-1.5 w-[calc((100%-12px)/4)] rounded-full bg-chalk transition-transform duration-300 ease-[var(--ease-snap)]"
          style={{ transform: `translateX(${index * 100}%)` }}
        />
        {TABS.map((tab) => {
          const { label, Icon } = ITEMS[tab]
          const active = tab === current
          return (
            <li key={tab} className="relative">
              <button
                type="button"
                onClick={() => {
                  if (!active) haptic()
                  onChange(tab)
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex size-full flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold transition-colors duration-200 ${
                  active ? 'text-iron' : 'text-muted'
                }`}
              >
                <Icon size={22} strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
                {label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
