import type { DayLog, Exercise, Food, LocalDate, UserSettings, WeighIn, Workout } from '../model/types'

/** Bump when the backup's shape changes, so a future import knows what it's reading. */
export const BACKUP_FORMAT_VERSION = 1

/** Everything you own in the app, as one file. */
export interface Backup {
  app: 'BigSteppa'
  formatVersion: number
  exportedAt: string
  settings: UserSettings | null
  exercises: Exercise[]
  workouts: Workout[]
  foods: Food[]
  days: DayLog[]
  weighIns: WeighIn[]
}

export function buildBackup(
  data: Omit<Backup, 'app' | 'formatVersion' | 'exportedAt'>,
  now: Date,
): Backup {
  const byDate = <T extends { date: LocalDate }>(a: T, b: T) => a.date.localeCompare(b.date)
  return {
    app: 'BigSteppa',
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: now.toISOString(),
    settings: data.settings,
    exercises: [...data.exercises].sort((a, b) => a.name.localeCompare(b.name)),
    workouts: [...data.workouts].sort((a, b) => byDate(a, b) || a.startedAt - b.startedAt),
    foods: [...data.foods].sort((a, b) => a.name.localeCompare(b.name)),
    days: [...data.days].sort(byDate),
    weighIns: [...data.weighIns].sort(byDate),
  }
}

/** "bigsteppa-backup-2026-11-30.json" */
export const backupFileName = (date: LocalDate): string => `bigsteppa-backup-${date}.json`

/** "42 workouts, 118 days of food, 31 weigh-ins, 85 saved foods" */
export function backupSummary(b: Backup): string {
  const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`
  return [
    n(b.workouts.length, 'workout', 'workouts'),
    n(b.days.filter((d) => Object.keys(d.entries).length > 0).length, 'day of food', 'days of food'),
    n(b.weighIns.length, 'weigh-in', 'weigh-ins'),
    n(b.foods.length, 'saved food', 'saved foods'),
  ].join(', ')
}
