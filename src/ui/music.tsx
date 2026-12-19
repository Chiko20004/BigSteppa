import { Volume1, Volume2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useNow } from '../hooks/useNow'
import { elapsedClock } from '../logic/workoutEditor'

/** A section title in blackletter, with a small note or action on the right. */
export function SectionTitle({ title, note, action }: { title: string; note?: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="mt-11 mb-3.5 flex items-baseline justify-between gap-3">
      <h2 className="goth text-[30px]">{title}</h2>
      {action ? (
        <button type="button" onClick={action.onClick} className="-my-2 py-2 text-[15px] font-semibold">
          {action.label}
        </button>
      ) : (
        note && <span className="text-right text-[13px] text-muted">{note}</span>
      )}
    </div>
  )
}

export function Equalizer({ className = 'h-[34px] gap-1', bar = 'w-1.5 bg-iron' }: { className?: string; bar?: string }) {
  return (
    <span aria-hidden="true" className={`flex items-end ${className}`}>
      {[0, -0.3, -0.6, -0.15].map((d) => (
        <span key={d} className={`animate-eq rounded-sm ${bar}`} style={{ animationDelay: `${d}s` }} />
      ))}
    </span>
  )
}

export function Track({
  n,
  title,
  sub,
  length,
  bonus,
  kind,
  today,
  onClick,
}: {
  n: ReactNode
  title: string
  sub: string
  length?: string
  bonus?: boolean
  kind?: 'rest' | 'future'
  today?: boolean
  onClick?: () => void
}) {
  const body = (
    <>
      <span className={`numeral text-[18px] ${today ? 'text-plate-red' : 'text-faint'}`}>{n}</span>
      <span className="min-w-0">
        <span
          className={`block truncate text-[16px] ${
            kind === 'rest' ? 'font-medium text-muted italic' : kind === 'future' ? 'font-medium text-faint' : 'font-bold'
          }`}
        >
          {title}
          {bonus && <span className="font-medium text-faint"> (bonus track)</span>}
        </span>
        <span className="block text-[13.5px] text-muted">{sub}</span>
      </span>
      <span className={`numeral text-[18px] ${length ? 'text-muted' : 'text-faint'}`}>{length ?? ''}</span>
    </>
  )
  const cls = 'grid w-full grid-cols-[34px_1fr_auto] items-center gap-3 border-b border-iron-3 py-[11px] text-left'
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} active:bg-iron-2`}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  )
}

export function NewSingleTag() {
  return (
    <span className="inline-block -rotate-3 rounded-[3px] bg-plate-red px-1.5 py-0.5 text-[10.5px] font-extrabold whitespace-nowrap text-iron">
      New single
    </span>
  )
}


/** Calories as a song playing through the day: eaten on the left, what's left on the right. */
export function Scrubber({ value, shown, goal }: { value: number; shown: number; goal: number }) {
  const share = Math.min(value / goal, 1)
  const left = Math.round(goal - value)
  return (
    <div role="progressbar" aria-label="Calories" aria-valuenow={Math.round(value)} aria-valuemax={goal}>
      <div className="mb-2.5 flex justify-between text-[13px] text-muted">
        <span>Calories</span>
        <span>of {goal.toLocaleString('en-GB')}</span>
      </div>
      <div className="relative h-[5px] rounded-full bg-iron-4">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-plate-red transition-[width] duration-1000 ease-[var(--ease-out-soft)]"
          style={{ width: `${share * 100}%` }}
        />
        <div
          className="absolute top-1/2 -mt-[7.5px] -ml-[7.5px] size-[15px] rounded-full bg-chalk shadow-[0_2px_8px_rgb(0_0_0/0.6)] transition-[left] duration-1000 ease-[var(--ease-out-soft)]"
          style={{ left: `${share * 100}%` }}
        />
      </div>
      <div className="mt-2.5 flex items-baseline justify-between">
        <span>
          <span className="numeral text-[24px]">{Math.round(shown).toLocaleString('en-GB')}</span>
          <span className="ml-1 text-[13px] text-muted">kcal</span>
        </span>
        <span>
          <span className="numeral text-[24px]">{left >= 0 ? `−${left.toLocaleString('en-GB')}` : `+${(-left).toLocaleString('en-GB')}`}</span>
          <span className="ml-1 text-[13px] text-muted">{left >= 0 ? 'left' : 'over'}</span>
        </span>
      </div>
    </div>
  )
}

/** Protein as the volume slider. */
export function VolumeBar({ value, goal }: { value: number; goal: number }) {
  const share = Math.min(value / goal, 1)
  return (
    <div role="progressbar" aria-label="Protein" aria-valuenow={Math.round(value)} aria-valuemax={goal}>
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 text-muted">
        <Volume1 size={18} aria-hidden="true" />
        <div className="relative h-[7px] rounded-full bg-iron-4">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-chalk transition-[width] duration-1000 ease-[var(--ease-out-soft)]"
            style={{ width: `${share * 100}%` }}
          />
        </div>
        <Volume2 size={18} aria-hidden="true" />
      </div>
      <div className="mt-2 flex justify-between text-[13px] text-muted">
        <span>Protein</span>
        <span>
          <b className="text-chalk">{Math.round(value).toLocaleString('en-GB')}</b> / {Math.round(goal).toLocaleString('en-GB')} g
          {value >= goal ? ', maxed out' : ''}
        </span>
      </div>
    </div>
  )
}

/** A running stopwatch from the start of a session. Ticks on its own, so the page around it doesn't re-render. */
export function LiveClock({ startedAt }: { startedAt: number }) {
  const now = useNow(1000)
  return <span className="tabular-nums">{elapsedClock(startedAt, now)}</span>
}
