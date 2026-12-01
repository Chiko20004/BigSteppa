import { useState } from 'react'
import { useAppData } from '../../app/AppData'
import { useLiveDoc } from '../../hooks/useLive'
import { parseSteps, parseSyncTime, shortcutRunUrl } from '../../logic/steps'
import { stepsRef } from '../../lib/refs'
import { formatInt } from '../../ui/format'
import { StepSyncSheet } from '../settings/StepSyncSheet'

/** Today's steps from the Health app, sent by the Apple Shortcut. */
export function StepsCard() {
  const { uid, today } = useAppData()
  const live = useLiveDoc(`steps/${uid}/${today}`, () => stepsRef(uid, today))
  const [setup, setSetup] = useState(false)
  const doc = live.status === 'ready' ? live.data : null
  const steps = doc ? parseSteps(doc.steps) : null
  const time = doc ? parseSyncTime(doc.time) : null

  return (
    <section className="rounded-2xl bg-iron-2 px-4 py-3.5" aria-label="Total steps today">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[15px] text-muted">Total steps today</h2>
          {steps !== null ? (
            <p className="mt-1 flex items-baseline gap-2">
              <span className="numeral text-[36px]">{formatInt(steps)}</span>
              {time && <span className="text-[14px] text-muted">at {time}</span>}
            </p>
          ) : (
            <p className="mt-1 text-[15px]">{live.status === 'loading' ? ' ' : 'Not synced yet today.'}</p>
          )}
        </div>
        <a
          href={shortcutRunUrl()}
          className="shrink-0 rounded-full bg-iron-3 px-4 py-2.5 text-[15px] font-semibold active:opacity-80"
        >
          Sync now
        </a>
      </div>
      {steps === null && live.status !== 'loading' && (
        <button type="button" onClick={() => setSetup(true)} className="mt-2 text-[14px] text-muted underline underline-offset-4">
          Set up step sync
        </button>
      )}
      {setup && <StepSyncSheet onClose={() => setSetup(false)} />}
    </section>
  )
}
