import { ChevronLeft, ChevronRight, ScanBarcode } from 'lucide-react'
import { useState } from 'react'
import { useAppData } from '../../app/AppData'
import { dataOr, useLiveDoc, useLiveQuery } from '../../hooks/useLive'
import { addDays } from '../../logic/dates'
import { resolveGoals } from '../../logic/goals'
import { relativeDay } from '../../logic/home'
import { dayTotals, remaining, timeline } from '../../logic/nutrition'
import { daysSinceQuery } from '../../lib/foodLog'
import { dayRef } from '../../lib/refs'
import { dayStreak } from '../../logic/streaks'
import type { FoodLogEntry } from '../../model/types'
import { formatInt, formatKg, formatShortDate } from '../../ui/format'
import { EntrySheet } from './EntrySheet'
import { FoodFlow } from './FoodFlow'

const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

export function FoodScreen() {
  const { uid, today, settings, latestWeighIn } = useAppData()
  const [date, setDate] = useState(today)
  const [flow, setFlow] = useState<'add' | 'scan' | null>(null)
  const [editing, setEditing] = useState<FoodLogEntry | null>(null)

  const day = dataOr(
    useLiveDoc(`day/${uid}/${date}`, () => dayRef(uid, date)),
    null,
  )
  const totals = dayTotals(day)
  const entries = timeline(day)
  const goals = resolveGoals(settings, latestWeighIn?.kg ?? null, Number(today.slice(0, 4)))
  const isToday = date === today
  const dayLabel = isToday || date === addDays(today, -1) ? relativeDay(date, today) : formatShortDate(date)

  return (
    <div className="flex flex-col gap-6 px-5 pt-3 pb-6">
      <header className="flex items-center justify-between">
        <h1 className="text-[28px] leading-none font-black tracking-tight [font-stretch:62%]">Food</h1>
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setDate(addDays(date, -1))}
            aria-label="Previous day"
            className="flex size-10 items-center justify-center rounded-full text-muted active:bg-iron-2"
          >
            <ChevronLeft size={22} />
          </button>
          <span className="min-w-[92px] text-center text-[15px] font-medium first-letter:uppercase">{dayLabel}</span>
          <button
            type="button"
            onClick={() => setDate(addDays(date, 1))}
            disabled={isToday}
            aria-label="Next day"
            className="flex size-10 items-center justify-center rounded-full text-muted active:bg-iron-2 disabled:opacity-30"
          >
            <ChevronRight size={22} />
          </button>
        </div>
      </header>

      <section className="flex flex-col gap-3" aria-label="Totals">
        <MacroBar label="Calories" unit="kcal" value={totals.kcal} goal={goals.calories?.value ?? null} color="bg-plate-red" />
        <MacroBar label="Protein" unit="g" value={totals.proteinG} goal={goals.proteinG?.value ?? null} color="bg-plate-blue" />
        {goals.proteinG && <ProteinStreak goal={goals.proteinG.value} />}
      </section>

      <div className="grid grid-cols-[1fr_auto] gap-3">
        <button
          type="button"
          onClick={() => setFlow('add')}
          className="rounded-2xl bg-chalk py-3.5 text-[17px] font-semibold text-iron active:opacity-80"
        >
          Add food
        </button>
        <button
          type="button"
          onClick={() => setFlow('scan')}
          aria-label="Scan barcode"
          className="flex items-center justify-center rounded-2xl bg-iron-2 px-5 active:bg-iron-3"
        >
          <ScanBarcode size={24} />
        </button>
      </div>

      <section>
        <h2 className="mb-2 text-[15px] text-muted">{isToday ? 'Today' : 'That day'}</h2>
        {entries.length === 0 ? (
          <p className="text-muted">{isToday ? 'Nothing logged yet today.' : 'Nothing logged that day.'}</p>
        ) : (
          <ul className="overflow-hidden rounded-xl bg-iron-2">
            {entries.map((e, i) => (
              <li key={e.id} className={i > 0 ? 'border-t border-iron-3' : ''}>
                <button
                  type="button"
                  onClick={() => setEditing(e)}
                  className="grid w-full grid-cols-[44px_1fr_auto] items-baseline gap-3 px-4 py-3 text-left"
                >
                  <span className="text-[14px] text-muted tabular-nums">{clock.format(e.loggedAt)}</span>
                  <span className="min-w-0">
                    <span className="block truncate">{e.name}</span>
                    {e.grams !== null && <span className="block text-[14px] text-muted">{formatKg(e.grams)} g</span>}
                  </span>
                  <span className="text-right">
                    <span className="block tabular-nums">{formatInt(e.kcal)} kcal</span>
                    <span className="block text-[14px] text-muted tabular-nums">{formatKg(e.proteinG)} g protein</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {flow && <FoodFlow date={date} start={flow} onClose={() => setFlow(null)} />}
      {editing && <EntrySheet entry={editing} date={date} onClose={() => setEditing(null)} />}
    </div>
  )
}

function MacroBar({
  label,
  unit,
  value,
  goal,
  color,
}: {
  label: string
  unit: string
  value: number
  goal: number | null
  color: string
}) {
  const left = remaining(goal, value)
  const fraction = goal ? Math.min(value / goal, 1) : 0
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-[15px]">
          {label}{' '}
          <span className="numeral text-[22px]">{formatInt(value)}</span>
          <span className="text-muted">{goal !== null ? ` / ${formatInt(goal)} ${unit}` : ` ${unit}`}</span>
        </span>
        {left !== null && (
          <span className={`text-[14px] ${left < 0 ? 'text-plate-yellow' : 'text-muted'}`}>
            {left >= 0 ? `${formatInt(left)} left` : `${formatInt(-left)} over`}
          </span>
        )}
      </div>
      <div
        className="h-2.5 overflow-hidden rounded-full bg-iron-2"
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={goal ?? undefined}
      >
        <div className={`h-full ${color} transition-[width] duration-500`} style={{ width: `${fraction * 100}%` }} />
      </div>
    </div>
  )
}

/** How far back the protein streak looks; a longer one shows as "60+". */
const PROTEIN_STREAK_DAYS = 60

/** Days in a row you've hit your protein goal (today counts once it's hit). */
function ProteinStreak({ goal }: { goal: number }) {
  const { uid, today } = useAppData()
  const from = addDays(today, -PROTEIN_STREAK_DAYS)
  const days = dataOr(useLiveQuery(`proteinDays/${uid}/${from}`, () => daysSinceQuery(uid, from)), [])
  const met = new Set(days.filter((d) => dayTotals(d).proteinG >= goal).map((d) => d.date))
  const streak = dayStreak(met, today)
  if (streak === 0) return null
  return (
    <p className="flex items-baseline gap-1.5 text-[15px] text-muted">
      <span className="numeral text-[20px] text-plate-blue">{streak >= PROTEIN_STREAK_DAYS ? `${PROTEIN_STREAK_DAYS}+` : streak}</span>
      {streak === 1 ? 'day' : 'days in a row'} hitting your protein goal
    </p>
  )
}
