import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useAppData } from '../../app/AppData'
import { findDuplicateExercise, tidyExerciseName } from '../../data/builtInExercises'
import { muscleLabel } from '../../logic/home'
import { addCustomExercise } from '../../lib/exercises'
import { EQUIPMENT, MUSCLE_GROUPS, type Equipment, type Exercise, type MuscleGroup } from '../../model/types'
import { PrimaryButton } from '../../ui/fields'
import { Sheet } from '../../ui/Sheet'
import { ExerciseList, ExerciseSearchField } from './ExerciseList'
import { useExerciseGroups } from './useExerciseGroups'

const EQUIPMENT_LABEL: Record<Equipment, string> = {
  barbell: 'Barbell',
  dumbbell: 'Dumbbell',
  machine: 'Machine',
  cable: 'Cable',
  smith: 'Smith machine',
  bodyweight: 'Bodyweight',
}

function Chips<T extends string>({
  label,
  options,
  value,
  onChange,
  name,
}: {
  label: string
  options: readonly T[]
  value: T | null
  onChange: (v: T) => void
  name: (v: T) => string
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-[15px] text-muted">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={value === o}
            onClick={() => onChange(o)}
            className={`rounded-full px-3.5 py-2 text-[15px] ${
              value === o ? 'bg-chalk font-semibold text-iron' : 'bg-iron-2'
            }`}
          >
            {name(o)}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** Pick an exercise to add, or create one that isn't in the list yet. */
export function ExercisePickerSheet({
  onPick,
  onClose,
  exclude = [],
}: {
  onPick: (exercise: Exercise) => void
  onClose: () => void
  /** Already in the workout: shown dimmed. */
  exclude?: readonly string[]
}) {
  const { uid, exercises } = useAppData()
  const [search, setSearch] = useState('')
  const [creating, setCreating] = useState<string | null>(null)
  const [group, setGroup] = useState<MuscleGroup | null>(null)
  const [equipment, setEquipment] = useState<Equipment | null>(null)
  const groups = useExerciseGroups(search)

  const name = tidyExerciseName(search)
  const exact = name !== '' ? findDuplicateExercise(name, exercises) : undefined

  if (creating !== null) {
    const ready = group !== null && equipment !== null
    return (
      <Sheet
        title="New exercise"
        onClose={() => setCreating(null)}
        footer={
          <PrimaryButton
            onClick={() => {
              if (!group || !equipment) return
              onPick(addCustomExercise(uid, { name: creating, muscleGroup: group, equipment }))
            }}
          >
            {ready ? 'Create and add' : 'Pick a muscle group and equipment'}
          </PrimaryButton>
        }
      >
        <p className="pt-1 text-[22px] font-semibold">{creating}</p>
        <div className="mt-6 flex flex-col gap-6">
          <Chips label="Main muscle group" options={MUSCLE_GROUPS} value={group} onChange={setGroup} name={muscleLabel} />
          <Chips label="Equipment" options={EQUIPMENT} value={equipment} onChange={setEquipment} name={(e) => EQUIPMENT_LABEL[e]} />
        </div>
      </Sheet>
    )
  }

  return (
    <Sheet title="Add exercise" onClose={onClose}>
      <ExerciseSearchField value={search} onChange={setSearch} />
      {name !== '' && !exact && (
        <button
          type="button"
          onClick={() => setCreating(name)}
          className="mb-1 flex w-full items-center gap-3 rounded-2xl border border-dashed border-iron-4 px-4 py-3 text-left"
        >
          <Plus size={20} className="text-plate-green" aria-hidden="true" />
          <span>
            Create “{name}”
          </span>
        </button>
      )}
      {groups.length === 0 && name === '' && <p className="pt-4 text-muted">No exercises yet.</p>}
      <ExerciseList groups={groups} onPick={onPick} disabled={(e) => exclude.includes(e.id)} />
    </Sheet>
  )
}
