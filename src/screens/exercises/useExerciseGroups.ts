import { useMemo } from 'react'
import { useAppData } from '../../app/AppData'
import { normalizeExerciseName } from '../../data/builtInExercises'
import { MUSCLE_GROUPS, type Exercise, type MuscleGroup } from '../../model/types'

export interface ExerciseGroup {
  group: MuscleGroup
  items: Exercise[]
}

/** Active exercises matching the search, grouped by muscle group. */
export function useExerciseGroups(search: string): ExerciseGroup[] {
  const { exercises } = useAppData()
  return useMemo(() => {
    const term = normalizeExerciseName(search)
    const visible = exercises.filter(
      (e) => !e.archived && (term === '' || normalizeExerciseName(e.name).includes(term)),
    )
    return MUSCLE_GROUPS.map((group) => ({ group, items: visible.filter((e) => e.muscleGroup === group) })).filter(
      (g) => g.items.length > 0,
    )
  }, [exercises, search])
}

