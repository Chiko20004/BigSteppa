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

  return (
    <div
      role="timer"
      aria-live={over ? 'assertive' : 'off'}
      className={`relative mb-3 overflow-hidden rounded-xl ${over ? 'bg-plate-yellow text-iron' : 'bg-iron-2'}`}
    >
      {!over && (
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 bg-plate-green/25 transition-[width] duration-300 ease-linear"
          style={{ width: `${fraction * 100}%` }}
        />
      )}
      <div className="relative flex items-center justify-between gap-2 px-4 py-2">
        <p className="flex items-baseline gap-2">
          <span className="text-[15px]">{over ? 'Rest over' : 'Rest'}</span>
          {!over && <span className="numeral text-[28px]">{formatClock(left)}</span>}
        </p>
        <div className="flex items-center gap-1">
          {!over && (
            <>
              <button
                type="button"
                onClick={() => adjustRest(-REST_STEP_SECONDS)}
                aria-label="15 seconds less"
                className="rounded-full px-3 py-2 text-[15px] font-medium active:bg-iron-3"
              >
                −15
              </button>
              <button
                type="button"
                onClick={() => adjustRest(REST_STEP_SECONDS)}
                aria-label="15 seconds more"
                className="rounded-full px-3 py-2 text-[15px] font-medium active:bg-iron-3"
              >
                +15
              </button>
            </>
          )}
          <button
            type="button"
            onClick={stopRest}
            className={`rounded-full px-3 py-2 text-[15px] font-semibold ${over ? '' : 'text-muted'}`}
          >
            {over ? 'Dismiss' : 'Skip'}
          </button>
        </div>
      </div>
    </div>
  )
}
