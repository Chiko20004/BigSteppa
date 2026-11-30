import { Check, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useAppData } from '../../app/AppData'
import { normalizeExerciseName } from '../../data/builtInExercises'
import { muscleLabel } from '../../logic/home'
import { updateSettings } from '../../lib/settings'
import { MUSCLE_GROUPS } from '../../model/types'
import { PrimaryButton } from '../../ui/fields'
import { Sheet } from '../../ui/Sheet'

/** Home has room for four lift cards without scrolling. */
export const MAX_TRACKED_LIFTS = 4

export function TrackedLiftsSheet({ onClose }: { onClose: () => void }) {
  const { uid, settings, exercises } = useAppData()
  const [chosen, setChosen] = useState<string[]>(settings.trackedExerciseIds)
  const [search, setSearch] = useState('')

  const groups = useMemo(() => {
    const term = normalizeExerciseName(search)
    const visible = exercises.filter(
      (e) => !e.archived && (term === '' || normalizeExerciseName(e.name).includes(term)),
    )
    return MUSCLE_GROUPS.map((group) => ({
      group,
      items: visible.filter((e) => e.muscleGroup === group),
    })).filter((g) => g.items.length > 0)
  }, [exercises, search])

  const full = chosen.length >= MAX_TRACKED_LIFTS
  const toggle = (id: string) =>
    setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : full ? c : [...c, id]))

  function save() {
    updateSettings(uid, { trackedExerciseIds: chosen })
    onClose()
  }

  return (
    <Sheet
      title="Tracked lifts"
      onClose={onClose}
      footer={<PrimaryButton onClick={save}>Save lifts</PrimaryButton>}
    >
      <p className="pt-1 text-[15px] text-muted">
        {full
          ? `${MAX_TRACKED_LIFTS} of ${MAX_TRACKED_LIFTS} chosen. Untick one to swap it.`
          : `Choose up to ${MAX_TRACKED_LIFTS}. They show on Home with your latest best set.`}
      </p>
      <div className="sticky top-0 z-10 bg-iron pt-4 pb-3">
        <div className="flex items-center gap-2 rounded-lg bg-iron-2 px-3">
          <Search size={18} className="text-muted" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search exercises"
            aria-label="Search exercises"
            className="min-w-0 flex-1 bg-transparent py-3 text-[17px] outline-none placeholder:text-muted/60"
          />
        </div>
      </div>
      {groups.length === 0 && <p className="pt-4 text-muted">No exercise matches “{search}”.</p>}
      {groups.map(({ group, items }) => (
        <section key={group} className="mt-4">
          <h3 className="mb-1.5 text-[15px] text-muted">{muscleLabel(group)}</h3>
          <ul className="overflow-hidden rounded-lg bg-iron-2">
            {items.map((e, i) => {
              const on = chosen.includes(e.id)
              return (
                <li key={e.id} className={i > 0 ? 'border-t border-iron-3' : ''}>
                  <button
                    type="button"
                    aria-pressed={on}
                    disabled={!on && full}
                    onClick={() => toggle(e.id)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left disabled:opacity-40"
                  >
                    <span>{e.name}</span>
                    {on && <Check size={20} className="text-plate-green" aria-hidden="true" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </Sheet>
  )
}
