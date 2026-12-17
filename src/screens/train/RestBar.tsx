import { useEffect, useRef } from 'react'
import { useWorkoutLauncher } from '../../app/WorkoutLauncher'
import { useNow } from '../../hooks/useNow'
import { beep } from '../../lib/beep'
import { formatClock, REST_STEP_SECONDS, secondsLeft } from '../../logic/restTimer'

/** How long "Rest over" stays up before the bar hides itself. */
const OVER_VISIBLE_MS = 15_000

/** The rest countdown above the Finish button. Starts when you log a set. */
export function RestBar() {
  const { rest, adjustRest, stopRest } = useWorkoutLauncher()
  const now = useNow(250)
  const left = rest ? secondsLeft(rest.endsAt, now) : 0
  const over = rest !== null && left === 0

  // Beep once when it reaches zero, then tidy up a little later.
  const beeped = useRef<number | null>(null)
  useEffect(() => {
    if (!rest || !over || beeped.current === rest.endsAt) return
    beeped.current = rest.endsAt
    beep()
    const timer = window.setTimeout(stopRest, OVER_VISIBLE_MS)
    return () => window.clearTimeout(timer)
  }, [rest, over, stopRest])

  if (!rest) return null
  const fraction = rest.totalSeconds > 0 ? left / rest.totalSeconds : 0
  const round = 'press flex h-11 min-w-11 items-center justify-center rounded-full px-3 text-[15px] font-bold'

  return (
    <div
      role="timer"
      aria-live={over ? 'assertive' : 'off'}
      className={`animate-rise relative mb-3 overflow-hidden rounded-3xl transition-colors duration-300 ${
        over ? 'bg-plate-yellow text-iron' : 'bg-iron-2'
      }`}
    >
      <div className="relative flex items-center gap-3 py-2.5 pr-2.5 pl-4">
        <p className="flex min-w-0 flex-1 items-baseline gap-2.5">
          {over ? (
            <span className="display text-[34px]">Rest over</span>
          ) : (
            <>
              <span className="display w-[3.2ch] text-[44px]">{formatClock(left)}</span>
              <span className="label">Rest</span>
            </>
          )}
        </p>
        {!over && (
          <>
            <button type="button" onClick={() => adjustRest(-REST_STEP_SECONDS)} aria-label="15 seconds less" className={`${round} bg-iron-3`}>
              −15
            </button>
            <button type="button" onClick={() => adjustRest(REST_STEP_SECONDS)} aria-label="15 seconds more" className={`${round} bg-iron-3`}>
              +15
            </button>
          </>
        )}
        <button type="button" onClick={stopRest} className={`${round} ${over ? 'bg-iron text-chalk' : 'text-muted'}`}>
          {over ? 'Go' : 'Skip'}
        </button>
      </div>
      {/* Drains from full to empty as the rest runs out. */}
      {!over && (
        <div aria-hidden="true" className="h-1.5 bg-iron-3">
          <div
            className="h-full rounded-r-full bg-plate-green transition-[width] duration-300 ease-linear"
            style={{ width: `${fraction * 100}%` }}
          />
        </div>
      )}
    </div>
  )
}
