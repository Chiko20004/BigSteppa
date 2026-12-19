import { Plus, Play } from 'lucide-react'
import { useAppData } from '../../app/AppData'
import { HOME_GYM } from '../../app/config'
import { useLibrary } from '../../app/Library'
import { useWorkoutLauncher } from '../../app/WorkoutLauncher'
import { haptic } from '../../lib/haptics'
import { sessionLabel } from '../../logic/home'
import { setlists } from '../../logic/music'
import type { Workout } from '../../model/types'
import { Cover } from '../../ui/Cover'
import { formatShortDate } from '../../ui/format'
import { Equalizer, LiveClock, SectionTitle } from '../../ui/music'
import { StepsCard } from './StepsCard'

const month = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' })

/** Steps, the way in to a session, and every session you've released as a cover. */
export function TrainScreen() {
  const { exercisesById } = useAppData()
  const { done, ready, coverFor } = useLibrary()
  const { active, startOrResume, logSport, open } = useWorkoutLauncher()
  const up = setlists(done, exercisesById)[0]

  const months: { label: string; items: Workout[] }[] = []
  for (const w of done) {
    const [y, m] = w.date.split('-').map(Number) as [number, number]
    const label = month.format(new Date(y, m - 1, 1))
    const last = months.at(-1)
    if (last?.label === label) last.items.push(w)
    else months.push({ label, items: [w] })
  }

  return (
    <div className="px-5 pt-3 pb-6">
      <h1 className="goth text-[48px]">Train</h1>

      <StepsCard />

      <button
        type="button"
        onClick={() => {
          haptic()
          startOrResume()
        }}
        className="press mt-7 grid w-full grid-cols-[auto_1fr] items-center gap-4 rounded-[18px] bg-iron-2 p-3.5 text-left"
      >
        <span className="flex size-16 items-center justify-center rounded-full bg-plate-red text-iron shadow-[0_12px_30px_-10px_rgb(227_23_28/0.6)]">
          {active ? <Equalizer className="h-6 gap-[3px]" bar="w-[5px] bg-iron" /> : <Play size={28} fill="currentColor" strokeWidth={0} className="ml-1" />}
        </span>
        <span className="min-w-0">
          <span className="block text-[18px] font-bold">{active ? `Recording at ${HOME_GYM}` : 'Start workout'}</span>
          <span className="block text-[13.5px] text-muted">
            {active ? (
              <>
                <LiveClock startedAt={active.startedAt} />, tap to go back in
              </>
            ) : up ? (
              `Up next in your rotation: ${sessionLabel(up, exercisesById)}`
            ) : (
              'Press play and record your first session'
            )}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={logSport}
        className="press mt-2.5 flex h-[54px] w-full items-center justify-center gap-2 rounded-full bg-iron-3 font-extrabold"
      >
        <Plus size={19} strokeWidth={2.6} aria-hidden="true" /> Log sport
      </button>

      <SectionTitle title="Discography" note={ready ? `${done.length} ${done.length === 1 ? 'release' : 'releases'}` : undefined} />
      {ready && done.length === 0 && <p className="text-[15px] text-muted">Every session you finish shows up here with its own cover.</p>}
      {months.map((m) => (
        <section key={m.label} aria-label={m.label}>
          <h3 className="label mt-6 mb-3">{m.label}</h3>
          <ul className="grid grid-cols-2 gap-x-3.5 gap-y-5">
            {m.items.map((w) => {
              const c = coverFor(w)
              return (
                <li key={w.id}>
                  <button type="button" onClick={() => open(w)} className="press w-full text-left">
                    <Cover spec={c} />
                    <span className="mt-2.5 block truncate text-[14.5px] font-bold">{c.title}</span>
                    <span className="block text-[12.5px] text-muted">
                      Vol. {c.vol}, {formatShortDate(w.date)}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
