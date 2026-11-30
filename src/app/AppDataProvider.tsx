import { useEffect, useMemo, type ReactNode } from 'react'
import { useLiveDoc, useLiveQuery } from '../hooks/useLive'
import { useToday } from '../hooks/useToday'
import { exercisesCol, settingsRef } from '../lib/refs'
import { ensureUserSetup } from '../lib/setup'
import { latestWeighInQuery } from '../lib/weighIns'
import { normalizeSettings } from '../model/types'
import { AppDataContext, type AppData } from './AppData'

export function AppDataProvider({ uid, children }: { uid: string; children: ReactNode }) {
  const today = useToday()

  useEffect(() => {
    ensureUserSetup(uid).catch((error: unknown) => console.error('First-time setup failed', error))
  }, [uid])

  const settings = useLiveDoc(`settings/${uid}`, () => settingsRef(uid))
  const exercises = useLiveQuery(`exercises/${uid}`, () => exercisesCol(uid))
  const weighIns = useLiveQuery(`latestWeighIn/${uid}`, () => latestWeighInQuery(uid))

  const value = useMemo<AppData | null>(() => {
    if (settings.status === 'loading' || exercises.status !== 'ready') return null
    const list = [...exercises.data].sort((a, b) => a.name.localeCompare(b.name))
    return {
      uid,
      today,
      settings: normalizeSettings(settings.status === 'ready' ? settings.data : null),
      exercises: list,
      exercisesById: new Map(list.map((e) => [e.id, e])),
      latestWeighIn: weighIns.status === 'ready' ? (weighIns.data[0] ?? null) : null,
    }
  }, [uid, today, settings, exercises, weighIns])

  if (!value) {
    const failed = settings.status === 'error' || exercises.status === 'error'
    return (
      <p className="px-6 pt-24 text-muted">
        {failed ? 'Couldn’t load your data. Check your connection and reopen the app.' : ''}
      </p>
    )
  }
  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}
