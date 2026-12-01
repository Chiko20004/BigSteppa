import { Search } from 'lucide-react'
import type { ReactNode } from 'react'
import { MUSCLE_NAME, musclesFor } from '../../data/exerciseMuscles'
import { muscleLabel } from '../../logic/home'
import type { Exercise } from '../../model/types'
import { MuscleThumb } from '../../ui/MuscleMap'
import type { ExerciseGroup } from './useExerciseGroups'

export function ExerciseSearchField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="sticky top-0 z-10 bg-iron pt-3 pb-3">
      <div className="flex items-center gap-2 rounded-lg bg-iron-2 px-3">
        <Search size={18} className="text-muted" aria-hidden="true" />
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search exercises"
          aria-label="Search exercises"
          className="min-w-0 flex-1 bg-transparent py-3 text-[17px] outline-none placeholder:text-muted/60"
        />
      </div>
    </div>
  )
}

export function ExerciseList({
  groups,
  onPick,
  trailing,
  disabled,
}: {
  groups: ExerciseGroup[]
  onPick: (exercise: Exercise) => void
  trailing?: (exercise: Exercise) => ReactNode
  disabled?: (exercise: Exercise) => boolean
}) {
  return (
    <>
      {groups.map(({ group, items }) => (
        <section key={group} className="mt-3">
          <h3 className="mb-1.5 text-[15px] text-muted">{muscleLabel(group)}</h3>
          <ul className="overflow-hidden rounded-lg bg-iron-2">
            {items.map((e, i) => {
              const targets = musclesFor(e)
              return (
                <li key={e.id} className={i > 0 ? 'border-t border-iron-3' : ''}>
                  <button
                    type="button"
                    disabled={disabled?.(e)}
                    onClick={() => onPick(e)}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left disabled:opacity-40"
                  >
                    <MuscleThumb targets={targets} />
                    <span className="min-w-0 flex-1">
                      <span className="block">
                        {e.name}
                        {e.custom && <span className="ml-2 text-[13px] text-muted">yours</span>}
                      </span>
                      <span className="block truncate text-[13px] text-muted first-letter:uppercase">
                        {targets.primary.map((m) => MUSCLE_NAME[m]).join(', ')}
                      </span>
                    </span>
                    {trailing?.(e)}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}
