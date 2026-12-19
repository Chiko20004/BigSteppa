import { ChevronDown, Pencil, Share } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useAppData } from '../../app/AppData'
import { HOME_GYM } from '../../app/config'
import { useLibrary } from '../../app/Library'
import { haptic } from '../../lib/haptics'
import { shareFile, storyFile } from '../../lib/story'
import type { Plaque } from '../../logic/music'
import { bestsBefore, findPRs, workoutStats } from '../../logic/prs'
import { compareSets, workingSets } from '../../logic/progression'
import type { Workout, WorkSet } from '../../model/types'
import { Cover } from '../../ui/Cover'
import { formatInt, formatLongDate, formatShortDate, setText } from '../../ui/format'
import { NewSingleTag, SectionTitle } from '../../ui/music'
import { Stage } from '../../ui/Stage'
import { PlaqueCard } from '../progress/Plaques'

/**
 * A finished session as an album: the cover, the tracklist, liner notes and
 * a story-sized image to share. Right after you wrap a session it says
 * "Session released", and any plaque you just earned is presented.
 */
export function AlbumSheet({
  workout: given,
  fresh = false,
  certified = [],
  onClose,
  onEdit,
}: {
  workout: Workout
  fresh?: boolean
  certified?: Plaque[]
  onClose: () => void
  onEdit: () => void
}) {
  const { exercisesById } = useAppData()
  const { all, coverFor, vols } = useLibrary()
  // The library catches up with the saved version a moment after a finish,
  // and has any later edits: use it once it's at least as new.
  const saved = all.find((w) => w.id === given.id)
  const workout = saved && saved.durationMin !== null && saved.updatedAt >= given.updatedAt ? saved : given
  const cover = coverFor(workout, vols.get(workout.id))
  const [plaque, setPlaque] = useState<Plaque | null>(null)
  const [file, setFile] = useState<File | 'failed' | null>(null)
  const [shareNote, setShareNote] = useState<string | null>(null)

  const tracks = useMemo(() => {
    if (workout.type !== 'gym') return []
    return workout.entries.map((e) => {
      const sets = workingSets(e.sets)
      const best = [...sets].sort(compareSets)[0] ?? null
      const prs = findPRs(e.sets, bestsBefore(all, e.exerciseId, workout))
      const prSet: WorkSet | null = [...prs.keys()].map((i) => e.sets[i]).filter((s): s is WorkSet => !!s).at(-1) ?? null
      return {
        id: e.exerciseId,
        name: exercisesById.get(e.exerciseId)?.name ?? 'Removed exercise',
        sets,
        warmup: e.sets.some((s) => s.warmup),
        best,
        prSet,
      }
    })
  }, [workout, all, exercisesById])
  const singles = tracks.filter((t) => t.prSet)
  const stats = workout.type === 'gym' ? workoutStats(workout.entries) : null
  const headline = singles[0]

  // Present a plaque earned by this session, a beat after the page lands.
  useEffect(() => {
    if (!fresh || certified.length === 0) return
    const t = window.setTimeout(() => {
      haptic()
      setPlaque(certified[0] ?? null)
    }, 1500)
    return () => window.clearTimeout(t)
  }, [fresh, certified])

  // Draw the story image ahead of time, so sharing opens straight away.
  useEffect(() => {
    let cancelled = false
    storyFile(
      {
        cover,
        meta: `Vol. ${cover.vol}, recorded at ${HOME_GYM}, ${workout.durationMin ?? 0} min${stats ? `, ${stats.sets} sets` : ''}`,
        tracks: tracks.map((t) => ({ name: t.name, best: t.best ? setText(t.best) : '' })),
        date: formatShortDate(workout.date),
      },
      `bigsteppa-vol-${cover.vol}.png`,
    )
      .then((f) => !cancelled && setFile(f))
      .catch(() => !cancelled && setFile('failed'))
    return () => {
      cancelled = true
    }
    // Redraw only when what's on the image changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cover.title, cover.vol, cover.kind, workout.durationMin, workout.date, JSON.stringify(tracks.map((t) => [t.name, t.best]))])

  async function share() {
    if (!file || file === 'failed') return
    haptic()
    const result = await shareFile(file)
    if (result === 'saved') setShareNote('Saved the image. Post it from your photos.')
  }

  return (
    <Stage label={cover.title} onClose={onClose} tint={cover.kind === 'legs' ? '#39322a' : cover.kind === 'pull' ? '#6a0b0e' : 'var(--color-red-deep)'}>
      <div className="grid grid-cols-[44px_1fr_44px] items-center">
        <button type="button" onClick={onClose} aria-label="Close" className="flex size-11 items-center justify-center rounded-full active:bg-iron-2">
          <ChevronDown size={26} />
        </button>
        <p className="text-center text-[15px] font-bold">{fresh ? 'Session released' : `Vol. ${cover.vol}`}</p>
        <span />
      </div>

      <div className="relative mx-auto mt-4 w-full max-w-[320px]">
        <Cover spec={cover} className="shadow-[0_30px_70px_-20px_rgb(227_23_28/0.35),0_24px_50px_-20px_#000]" />
        {headline?.prSet && (
          <div
            className={`sticker top-[6%] -right-[3%] w-[40%] p-[10%] text-[clamp(11px,3.2vw,13.5px)] ${cover.kind === 'pull' ? 'ink' : cover.kind === 'legs' ? 'red' : ''} ${fresh ? 'animate-slap [animation-delay:500ms]' : ''}`}
          >
            <span>
              Includes the new single
              <small className="mt-1 block text-[0.78em] font-semibold">
                {headline.name} {setText(headline.prSet)}
              </small>
            </span>
          </div>
        )}
      </div>

      <div className="mt-6 text-center">
        <h1 className="goth text-[38px]">{cover.title}</h1>
        <p className="mt-2 text-[14.5px] text-muted">
          BigSteppa, Vol. {cover.vol}, {formatLongDate(workout.date)}
        </p>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={share}
          disabled={!file || file === 'failed'}
          className="press flex h-[50px] items-center justify-center gap-2 rounded-full bg-plate-red font-extrabold text-iron disabled:opacity-50"
        >
          <Share size={18} strokeWidth={2.4} aria-hidden="true" />
          {file === null ? 'Pressing…' : 'Share to story'}
        </button>
        <button type="button" onClick={onEdit} className="press flex h-[50px] items-center justify-center gap-2 rounded-full bg-iron-3 font-extrabold">
          <Pencil size={17} strokeWidth={2.4} aria-hidden="true" />
          Edit
        </button>
      </div>
      {(shareNote || file === 'failed') && (
        <p className="mt-2 text-center text-[13px] text-muted">
          {file === 'failed' ? 'The story image couldn’t be made on this phone.' : shareNote}
        </p>
      )}

      <dl className="mt-6 grid grid-cols-3 divide-x divide-iron-3 border-y border-iron-3">
        {[
          { label: workout.durationMin === 1 ? 'Minute' : 'Minutes', value: String(workout.durationMin ?? '–') },
          stats
            ? { label: 'Sets', value: String(stats.sets) }
            : { label: 'km', value: workout.type === 'sport' && workout.distanceKm !== null ? String(workout.distanceKm) : '–' },
          { label: 'kg moved', value: stats ? formatInt(stats.volumeKg) : '–' },
        ].map((s) => (
          <div key={s.label} className="py-3.5 text-center">
            <dd className="numeral text-[30px]">{s.value}</dd>
            <dt className="label mt-1">{s.label}</dt>
          </div>
        ))}
      </dl>

      {tracks.length > 0 && (
        <>
          <SectionTitle title="Tracklist" note={`${tracks.length} ${tracks.length === 1 ? 'track' : 'tracks'}`} />
          <ol>
            {tracks.map((t, i) => (
              <li key={`${t.id}-${i}`} className="grid grid-cols-[34px_1fr_auto] items-center gap-3 border-b border-iron-3 py-[11px] last:border-0">
                <span className="numeral text-[18px] text-faint">{String(i + 1).padStart(2, '0')}</span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-x-2 font-bold">
                    {t.name}
                    {t.prSet && <NewSingleTag />}
                  </span>
                  <span className="block text-[13.5px] text-muted">
                    {t.sets.map(setText).join(', ')}
                    {t.warmup ? ', plus warmup' : ''}
                  </span>
                </span>
                <span className="numeral text-[18px]">{t.best ? setText(t.best) : ''}</span>
              </li>
            ))}
          </ol>
        </>
      )}

      <div className="mt-9 rounded-[4px] bg-chalk p-[18px] text-[13.5px] leading-relaxed text-[#1a1714]">
        <h3 className="goth mb-2 text-[22px] text-plate-red">Liner notes</h3>
        <p>
          Recorded at {HOME_GYM}, {formatLongDate(workout.date)}. {workout.durationMin ?? 0} minutes
          {stats ? `, ${stats.sets} working sets, ${formatInt(stats.volumeKg)} kg moved` : ''}
          {workout.type === 'sport' && workout.distanceKm !== null ? `, ${workout.distanceKm} km` : ''}.
        </p>
        <p className="mt-1.5">Produced and performed by BigSteppa.{stats ? ' Warmups not counted.' : ''}</p>
        {singles.length > 0 && (
          <p className="mt-1.5">
            Includes {singles.length === 1 ? 'the new single' : `${singles.length} new singles`}:{' '}
            {singles.map((t) => `${t.name} ${t.prSet ? setText(t.prSet) : ''}`).join(', ')}.
          </p>
        )}
        {workout.notes && <p className="mt-1.5">Notes: {workout.notes}</p>}
      </div>

      {plaque && (
        <div
          role="dialog"
          aria-label={`Certified ${plaque.kind}`}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-iron/95 p-8 text-center backdrop-blur-md"
          onClick={() => setPlaque(null)}
        >
          <div>
            <PlaqueCard plaque={plaque} className="animate-plaque-in mx-auto w-[min(78vw,300px)]" shine />
            <h2 className="goth text-gold mt-7 text-[44px]">Certified {plaque.kind}</h2>
            <p className="mt-2.5 text-muted">
              {plaque.name}. Presented to BigSteppa, recorded at {HOME_GYM}.
            </p>
            <button type="button" className="press mx-auto mt-7 flex h-[54px] w-56 items-center justify-center rounded-full bg-plate-red font-extrabold text-iron">
              Hang it up
            </button>
          </div>
        </div>
      )}
    </Stage>
  )
}
