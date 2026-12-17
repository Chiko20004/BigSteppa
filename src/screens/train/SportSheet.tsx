import { useState } from 'react'
import { useAppData } from '../../app/AppData'
import {
  parseSportForm,
  SPORT_SUGGESTIONS,
  type SportErrors,
  type SportForm,
} from '../../logic/workoutEditor'
import { deleteWorkout, newWorkoutId, saveWorkout } from '../../lib/workouts'
import type { SportWorkout } from '../../model/types'
import { Field, NumberInput, PrimaryButton } from '../../ui/fields'
import { Sheet } from '../../ui/Sheet'

/** Log a new sport session, or edit one (when `workout` is given). */
export function SportSheet({ workout, onClose }: { workout?: SportWorkout; onClose: () => void }) {
  const { uid, today } = useAppData()
  const [form, setForm] = useState<SportForm>({
    activity: workout?.activity ?? '',
    date: workout?.date ?? today,
    durationMin: workout?.durationMin ? String(workout.durationMin) : '',
    distanceKm: workout?.distanceKm ? String(workout.distanceKm) : '',
    notes: workout?.notes ?? '',
  })
  const [errors, setErrors] = useState<SportErrors>({})
  const [confirmDelete, setConfirmDelete] = useState(false)

  const set = <K extends keyof SportForm>(key: K) => (value: SportForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }

  function save() {
    const result = parseSportForm(form, today)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    const now = Date.now()
    saveWorkout(uid, {
      id: workout?.id ?? newWorkoutId(uid),
      type: 'sport',
      startedAt: workout?.startedAt ?? now,
      updatedAt: now,
      ...result.value,
    })
    onClose()
  }

  return (
    <Sheet
      title={workout ? 'Edit session' : 'Sport session'}
      onClose={onClose}
      footer={<PrimaryButton onClick={save}>{workout ? 'Save changes' : 'Save session'}</PrimaryButton>}
    >
      <div className="flex flex-col gap-5 pt-1">
        <Field label="Activity" error={errors.activity}>
          <input
            type="text"
            value={form.activity}
            onChange={(e) => set('activity')(e.target.value)}
            placeholder="Running, football…"
            className="w-full h-[54px] rounded-2xl bg-iron-2 px-4 text-[17px] outline-none placeholder:text-muted/60"
          />
        </Field>
        <div className="-mt-2 flex flex-wrap gap-2">
          {SPORT_SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={form.activity === s}
              onClick={() => set('activity')(s)}
              className={`rounded-full px-3.5 py-2 text-[15px] ${
                form.activity === s ? 'bg-chalk font-semibold text-iron' : 'bg-iron-2'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Duration" error={errors.durationMin}>
            <NumberInput value={form.durationMin} onChange={set('durationMin')} suffix="min" invalid={!!errors.durationMin} />
          </Field>
          <Field label="Distance (optional)" error={errors.distanceKm}>
            <NumberInput value={form.distanceKm} onChange={set('distanceKm')} suffix="km" decimals invalid={!!errors.distanceKm} />
          </Field>
        </div>
        <Field label="Date" error={errors.date}>
          <input
            type="date"
            value={form.date}
            max={today}
            onChange={(e) => set('date')(e.target.value)}
            className="w-full h-[54px] rounded-2xl bg-iron-2 px-4 text-[17px] [color-scheme:dark]"
          />
        </Field>
        <Field label="Notes (optional)">
          <textarea
            value={form.notes}
            onChange={(e) => set('notes')(e.target.value)}
            rows={3}
            className="w-full resize-none rounded-2xl bg-iron-2 px-4 py-3 text-[17px] outline-none"
          />
        </Field>
      </div>

      {workout && (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => {
              if (!confirmDelete) return setConfirmDelete(true)
              deleteWorkout(uid, workout.id, false)
              onClose()
            }}
            onBlur={() => setConfirmDelete(false)}
            className={`rounded-full px-5 py-2.5 text-[15px] ${
              confirmDelete ? 'bg-plate-red font-semibold' : 'text-muted underline underline-offset-4'
            }`}
          >
            {confirmDelete ? 'Tap again to delete for good' : 'Delete session'}
          </button>
        </div>
      )}
    </Sheet>
  )
}
