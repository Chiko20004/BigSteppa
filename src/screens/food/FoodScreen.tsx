import { ChevronLeft, ChevronRight, Plus, ScanBarcode } from 'lucide-react'
import { Fragment, useState } from 'react'
import { useAppData } from '../../app/AppData'
import { dataOr, useLiveDoc, useLiveQuery } from '../../hooks/useLive'
import { addDays } from '../../logic/dates'
import { resolveGoals } from '../../logic/goals'
import { relativeDay } from '../../logic/home'
import { dayTotals, timeline } from '../../logic/nutrition'
import { daysSinceQuery } from '../../lib/foodLog'
import { dayRef } from '../../lib/refs'
import { dayStreak } from '../../logic/streaks'
import type { FoodLogEntry } from '../../model/types'
import { formatInt, formatKg, formatShortDate } from '../../ui/format'
import { useCountUp } from '../../hooks/useCountUp'
import { useNow } from '../../hooks/useNow'
import { Scrubber, SectionTitle, VolumeBar } from '../../ui/music'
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
  const now = useNow(60_000)
  const shownKcal = useCountUp(totals.kcal)
  const dayLabel = isToday || date === addDays(today, -1) ? relativeDay(date, today) : formatShortDate(date)

  const kcalGoal = goals.calories?.value ?? null
  const proteinGoal = goals.proteinG?.value ?? null
  // The "now" line goes between what you've eaten and anything logged for later.
  const lastBite = entries.filter((e) => e.loggedAt <= now).at(-1)
  const since = lastBite ? Math.round((now - lastBite.loggedAt) / 60_000) : null
  const nowIndex = isToday ? entries.findIndex((e) => e.loggedAt > now) : -2

  const playhead = (
    <li key="now" className="grid grid-cols-[52px_1fr] items-center gap-3 py-2.5" aria-label="Now">
      <span className="numeral text-[17px] text-plate-red">{clock.format(now)}</span>
      <span className="flex items-center gap-2">
        <span className="h-0.5 flex-1 bg-plate-red" />
        <span className="text-[13px] font-bold whitespace-nowrap text-plate-red">
          Now{since !== null ? `, ${since >= 60 ? `${Math.floor(since / 60)} h ${since % 60} min` : `${since} min`} since you ate` : ''}
        </span>
      </span>
    </li>
  )

  return (
    <div className="px-5 pt-3 pb-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="goth text-[48px]">Food</h1>
        <div className="flex items-center rounded-full bg-iron-2 p-1">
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

      <section className="mt-5 flex flex-col gap-6" aria-label="Totals">
        {kcalGoal !== null ? (
          <Scrubber value={totals.kcal} shown={shownKcal} goal={kcalGoal} />
        ) : (
          <p>
            <span className="display text-[60px]">{formatInt(totals.kcal)}</span> <span className="text-muted">kcal</span>
          </p>
        )}
        {proteinGoal !== null ? (
          <VolumeBar value={totals.proteinG} goal={proteinGoal} />
        ) : (
          <p className="text-muted">{formatKg(totals.proteinG)} g protein</p>
        )}
        {goals.proteinG && <ProteinStreak goal={goals.proteinG.value} />}
      </section>

      <div className="mt-6 grid grid-cols-[1fr_auto] gap-2.5">
        <button
          type="button"
          onClick={() => setFlow('add')}
          className="press flex h-[56px] items-center justify-center gap-2 rounded-full bg-chalk text-[17px] font-extrabold text-iron"
        >
          <Plus size={20} strokeWidth={2.6} aria-hidden="true" />
          Add food
        </button>
        <button
          type="button"
          onClick={() => setFlow('scan')}
          aria-label="Scan barcode"
          className="press flex size-[56px] items-center justify-center rounded-full bg-iron-3"
        >
          <ScanBarcode size={24} />
        </button>
      </div>

      <section>
        <SectionTitle
          title={isToday ? 'Today’s setlist' : 'Setlist'}
          note={entries.length > 0 ? `${entries.length} ${entries.length === 1 ? 'track' : 'tracks'}` : undefined}
        />
        {entries.length === 0 ? (
          <p className="text-muted">{isToday ? 'Nothing on the setlist yet today.' : 'Nothing logged that day.'}</p>
        ) : (
          <ol>
            {entries.map((e, i) => (
              <Fragment key={e.id}>
                {i === nowIndex && playhead}
                <li>
                  <button
                    type="button"
                    onClick={() => setEditing(e)}
                    className="grid w-full grid-cols-[52px_1fr_auto] items-center gap-3 border-b border-iron-3 py-3 text-left active:bg-iron-2"
                  >
                    <span className="numeral text-[17px] text-muted">{clock.format(e.loggedAt)}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-bold">{e.name}</span>
                      <span className="block text-[13px] text-muted">
                        {formatKg(e.proteinG)} g protein{e.grams !== null ? `, ${formatKg(e.grams)} g` : ''}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="numeral block text-[22px]">{formatInt(e.kcal)}</span>
                      <span className="block text-[11px] font-semibold text-muted">kcal</span>
                    </span>
                  </button>
                </li>
              </Fragment>
            ))}
            {nowIndex === -1 && playhead}
          </ol>
        )}
      </section>

      {flow && <FoodFlow date={date} start={flow} onClose={() => setFlow(null)} />}
      {editing && <EntrySheet entry={editing} date={date} onClose={() => setEditing(null)} />}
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
