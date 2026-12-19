import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { useAppData } from '../../app/AppData'
import { useCountUp } from '../../hooks/useCountUp'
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
  const shown = useCountUp(steps ?? 0, 1100)

  return (
    <section className="relative mt-5" aria-label="Total steps today">
      <div className="relative flex items-start justify-between gap-3">
        <h2 className="label pt-1">Total steps today</h2>
        <a
          href={shortcutRunUrl()}
          className="press -mt-1 flex items-center gap-1.5 rounded-full bg-iron-2 px-3.5 py-2 text-[14px] font-bold"
        >
          <RefreshCw size={15} strokeWidth={2.4} aria-hidden="true" />
          Sync
        </a>
      </div>
      {steps !== null ? (
        <div className="relative mt-1">
          <p className="display text-[92px]">{formatInt(Math.round(shown))}</p>
          {time && <p className="mt-1 text-[14px] text-muted">Synced at {time}</p>}
        </div>
      ) : (
        <div className="relative mt-2">
          <p className="display text-[92px] text-iron-4">0</p>
          {live.status !== 'loading' && (
            <p className="mt-1 text-[14px] text-muted">
              Not synced yet today.{' '}
              <button type="button" onClick={() => setSetup(true)} className="font-semibold text-chalk underline underline-offset-4">
                Set up step sync
              </button>
            </p>
          )}
        </div>
      )}
      {setup && <StepSyncSheet onClose={() => setSetup(false)} />}
    </section>
  )
}
