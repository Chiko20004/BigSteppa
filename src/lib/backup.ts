import { collection, getDocFromServer, getDocsFromServer } from 'firebase/firestore'
import { backupFileName, buildBackup, type Backup } from '../logic/backup'
import type { DayLog, LocalDate } from '../model/types'
import { db } from './firebase'
import { exercisesCol, foodsCol, settingsRef, weighInsCol, workoutsCol } from './refs'

/**
 * Reads every document you own straight from the server, so a backup made
 * offline can't silently miss anything: it fails instead.
 */
export async function fetchBackup(uid: string): Promise<Backup> {
  const [settings, exercises, workouts, foods, days, weighIns] = await Promise.all([
    getDocFromServer(settingsRef(uid)),
    getDocsFromServer(exercisesCol(uid)),
    getDocsFromServer(workoutsCol(uid)),
    getDocsFromServer(foodsCol(uid)),
    getDocsFromServer(collection(db, 'users', uid, 'days')),
    getDocsFromServer(weighInsCol(uid)),
  ])
  return buildBackup(
    {
      settings: settings.exists() ? settings.data() : null,
      exercises: exercises.docs.map((d) => d.data()),
      workouts: workouts.docs.map((d) => d.data()),
      foods: foods.docs.map((d) => d.data()),
      days: days.docs.map((d) => d.data() as DayLog),
      weighIns: weighIns.docs.map((d) => d.data()),
    },
    new Date(),
  )
}

/**
 * Hands the file to the iPhone share sheet ("Save to Files", AirDrop, Mail…),
 * or downloads it where sharing files isn't supported.
 */
export async function saveBackupFile(backup: Backup, today: LocalDate): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const name = backupFileName(today)
  const file = new File([JSON.stringify(backup, null, 2)], name, { type: 'application/json' })

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      // Fall through to a plain download.
    }
  }
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'downloaded'
}
