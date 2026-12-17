import { useEffect, useRef, useState } from 'react'

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/**
 * A number that counts up to its value when it first appears and glides to
 * new values after. Returns the value straight away with reduced motion.
 */
export function useCountUp(target: number, durationMs = 900): number {
  const reduce = reducedMotion()
  const [shown, setShown] = useState(() => (reduce ? target : 0))
  const from = useRef(shown)

  useEffect(() => {
    if (reduce) return
    const start = performance.now()
    const origin = from.current
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min((now - start) / durationMs, 1)
      // Ease out: fast at first, settling at the end, like a plate rolling to a stop.
      const eased = 1 - Math.pow(1 - t, 3)
      const value = origin + (target - origin) * eased
      from.current = value
      setShown(value)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, durationMs, reduce])

  return reduce ? target : shown
}
