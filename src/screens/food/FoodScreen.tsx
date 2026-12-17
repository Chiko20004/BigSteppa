import { ChevronLeft, ChevronRight, Plus, ScanBarcode } from 'lucide-react'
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
import { useCountUp } from '../../hooks/useCountUp'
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
    <div className="flex flex-col gap-7 px-5 pt-4 pb-6">
      <header className="flex items-end justify-between gap-3">
        <h1 className="display text-[52px]">Food</h1>
        <div className="mb-1 flex items-center rounded-full bg-iron-2 p-1">
          <button
            type="button"
            onClick={() => setDate(addDays(date, -1))}
            aria-label="Previous day"
            className="press flex size-9 items-center justify-center rounded-full text-chalk active:bg-iron-3"
          >
            <ChevronLeft size={20} strokeWidth={2.4} />
          </button>
          <span className="min-w-[86px] text-center text-[14px] font-semibold first-letter:uppercase">{dayLabel}</span>
          <button
            type="button"
            onClick={() => setDate(addDays(date, 1))}
            disabled={isToday}
            aria-label="Next day"
            className="press flex size-9 items-center justify-center rounded-full text-chalk active:bg-iron-3 disabled:opacity-25"
          >
            <ChevronRight size={20} strokeWidth={2.4} />
          </button>
        </div>
      </header>

      <section className="flex flex-col gap-5" aria-label="Totals">
        <MacroBar label="Calories" unit="kcal" value={totals.kcal} goal={goals.calories?.value ?? null} color="var(--color-plate-red)" big />
        <MacroBar label="Protein" unit="g" value={totals.proteinG} goal={goals.proteinG?.value ?? null} color="var(--color-plate-blue)" />
        {goals.proteinG && <ProteinStreak goal={goals.proteinG.value} />}
      </section>

      <div className="grid grid-cols-[1fr_auto] gap-3">
        <button
          type="button"
          onClick={() => setFlow('add')}
          className="press flex h-[60px] items-center justify-center gap-2 rounded-full bg-chalk text-[17px] font-bold text-iron shadow-[0_10px_28px_-12px_rgb(243_240_232/0.5)]"
        >
          <Plus size={20} strokeWidth={2.6} aria-hidden="true" />
          Add food
        </button>
        <button
          type="button"
          onClick={() => setFlow('scan')}
          aria-label="Scan barcode"
          className="press flex size-[60px] items-center justify-center rounded-full bg-iron-2"
        >
          <ScanBarcode size={24} />
        </button>
      </div>

      <section>
        <h2 className="label mb-4 flex justify-between">
          <span>{isToday ? 'Today' : 'That day'}</span>
          {entries.length > 0 && (
            <span>
              {entries.length} {entries.length === 1 ? 'item' : 'items'}
            </span>
          )}
        </h2>
        {entries.length === 0 ? (
          <p className="text-muted">{isToday ? 'Nothing logged yet today.' : 'Nothing logged that day.'}</p>
        ) : (
          // A real timeline: times on the left, a rail with a dot per thing eaten.
          <ol className="relative">
            <span aria-hidden="true" className="absolute top-3 bottom-3 left-[57px] w-0.5 rounded-full bg-iron-3" />
            {entries.map((e) => (
              <li key={e.id} className="relative grid grid-cols-[46px_24px_1fr] items-center py-1">
                <span className="numeral text-[16px] text-muted">{clock.format(e.loggedAt)}</span>
                <span aria-hidden="true" className="relative z-10 mx-auto size-3 rounded-full border-[3px] border-iron bg-chalk" />
                <button
                  type="button"
                  onClick={() => setEditing(e)}
                  className="press grid grid-cols-[1fr_auto] items-center gap-3 rounded-2xl bg-iron-2 px-4 py-3 text-left"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{e.name}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[13.5px] text-muted">
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-plate-blue" />
                      {formatKg(e.proteinG)} g protein
                      {e.grams !== null && <span className="text-faint">{formatKg(e.grams)} g</span>}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="numeral block text-[22px]">{formatInt(e.kcal)}</span>
                    <span className="block text-[11px] text-muted">kcal</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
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
  big = false,
}: {
  label: string
  unit: string
  value: number
  goal: number | null
  color: string
  big?: boolean
}) {
  const left = remaining(goal, value)
  const fraction = goal ? Math.min(value / goal, 1) : 0
  const shown = useCountUp(value)
  const over = left !== null && left < 0
  return (
    <div>
      <div className="mb-2.5 flex items-end justify-between gap-3">
        <div>
          <p className="label">{label}</p>
          <p className="mt-1.5 flex items-baseline gap-1.5">
            <span className={`display ${big ? 'text-[60px]' : 'text-[40px]'}`}>{formatInt(Math.round(shown))}</span>
            <span className="text-[15px] text-muted">{goal !== null ? `/ ${formatInt(goal)} ${unit}` : unit}</span>
          </p>
        </div>
        {left !== null && (
          <p className={`pb-1 text-right ${over ? 'text-plate-yellow' : ''}`}>
            <span className={`numeral block ${big ? 'text-[28px]' : 'text-[22px]'}`}>{formatInt(Math.abs(left))}</span>
            <span className={`block text-[12px] ${over ? '' : 'text-muted'}`}>
              {unit} {over ? 'over' : 'left'}
            </span>
          </p>
        )}
      </div>
      <div
        className={`overflow-hidden rounded-full bg-iron-2 ${big ? 'h-4' : 'h-3'}`}
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={goal ?? undefined}
      >
        <div
          className="h-full rounded-full transition-[width] duration-700 ease-[var(--ease-out-soft)]"
          style={{
            width: `${fraction * 100}%`,
            background: over ? `linear-gradient(90deg, ${color} 85%, var(--color-plate-yellow))` : color,
          }}
        />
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
    <p className="-mt-1 flex items-baseline gap-1.5 text-[15px] text-muted">
      <span className="numeral text-[22px] text-chalk">{streak >= PROTEIN_STREAK_DAYS ? `${PROTEIN_STREAK_DAYS}+` : streak}</span>
      {streak === 1 ? 'day' : 'days in a row'} hitting your protein goal
    </p>
  )
}
