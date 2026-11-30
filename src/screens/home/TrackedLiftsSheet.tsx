import { Check } from 'lucide-react'
import { useState } from 'react'
import { useAppData } from '../../app/AppData'
import { updateSettings } from '../../lib/settings'
import { PrimaryButton } from '../../ui/fields'
import { Sheet } from '../../ui/Sheet'
import { ExerciseList, ExerciseSearchField } from '../exercises/ExerciseList'
import { useExerciseGroups } from '../exercises/useExerciseGroups'

/** Home has room for four lift cards. */
export const MAX_TRACKED_LIFTS = 4

export function TrackedLiftsSheet({ onClose }: { onClose: () => void }) {
  const { uid, settings } = useAppData()
  const [chosen, setChosen] = useState<string[]>(settings.trackedExerciseIds)
  const [search, setSearch] = useState('')
  const groups = useExerciseGroups(search)

  const full = chosen.length >= MAX_TRACKED_LIFTS
  const toggle = (id: string) =>
    setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : full ? c : [...c, id]))

  function save() {
    updateSettings(uid, { trackedExerciseIds: chosen })
    onClose()
  }

  return (
    <Sheet title="Tracked lifts" onClose={onClose} footer={<PrimaryButton onClick={save}>Save lifts</PrimaryButton>}>
      <p className="pt-1 text-[15px] text-muted">
        {full
          ? `${MAX_TRACKED_LIFTS} of ${MAX_TRACKED_LIFTS} chosen. Untick one to swap it.`
          : `Choose up to ${MAX_TRACKED_LIFTS}. They show on Home with your latest best set.`}
      </p>
      <ExerciseSearchField value={search} onChange={setSearch} />
      {groups.length === 0 && <p className="pt-4 text-muted">No exercise matches “{search}”.</p>}
      <ExerciseList
        groups={groups}
        onPick={(e) => toggle(e.id)}
        disabled={(e) => full && !chosen.includes(e.id)}
        trailing={(e) =>
          chosen.includes(e.id) ? <Check size={20} className="text-plate-green" aria-label="Tracked" /> : null
        }
      />
    </Sheet>
  )
}
