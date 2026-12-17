import { Activity, Bike, Dumbbell, Footprints, Goal, Volleyball, Waves, type LucideIcon } from 'lucide-react'
import type { Workout } from '../model/types'

const SPORTS: [RegExp, LucideIcon][] = [
  [/run|jog|walk|hike|marche|course/i, Footprints],
  [/foot|soccer|futsal|five/i, Goal],
  [/bik|cycl|vélo|velo|spin/i, Bike],
  [/swim|nata|pool/i, Waves],
  [/volley|basket|tennis|padel|hand/i, Volleyball],
]

/** A gym session is a chalk tile with a dumbbell; sports get their own icon. */
export function SessionIcon({ workout, size = 48 }: { workout: Workout; size?: number }) {
  const Icon = workout.type === 'gym' ? Dumbbell : (SPORTS.find(([re]) => re.test(workout.activity))?.[1] ?? Activity)
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`flex shrink-0 items-center justify-center rounded-2xl ${
        workout.type === 'gym' ? 'bg-chalk text-iron' : 'bg-iron-3 text-chalk'
      }`}
    >
      <Icon size={Math.round(size * 0.46)} strokeWidth={2.2} />
    </span>
  )
}
