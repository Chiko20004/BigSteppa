import { useAppData } from '../../app/AppData'
import { useLibrary } from '../../app/Library'
import { isCertified, plaques, type Plaque } from '../../logic/music'
import { formatLoad } from '../../ui/format'
import { SectionTitle } from '../../ui/music'

/** A framed gold or platinum record with its engraved plate. Dark until earned. */
export function PlaqueCard({ plaque, className = '', shine = false }: { plaque: Plaque; className?: string; shine?: boolean }) {
  const done = isCertified(plaque)
  return (
    <div
      className={`rounded-md bg-gradient-to-br from-[#1d1d1d] to-[#0b0b0b] px-3.5 pt-4 pb-3.5 text-center shadow-[inset_0_0_0_1px_#2c2c2c,0_14px_30px_-14px_#000] ${className}`}
    >
      <div
        aria-hidden="true"
        className={`relative mx-auto aspect-square w-[78%] overflow-hidden rounded-full shadow-[0_6px_16px_rgb(0_0_0/0.6)] ${
          done ? (plaque.kind === 'gold' ? 'disc-gold' : 'disc-platinum') : 'bg-[repeating-radial-gradient(circle,#111_0_1px,#070707_1px_3px)]'
        }`}
      >
        <span className={`absolute inset-[36%] rounded-full shadow-[0_0_0_2px_rgb(0_0_0/0.25)] ${done ? 'bg-plate-red' : 'bg-iron-3'}`} />
        {shine && done && (
          <span className="absolute -inset-1/2 animate-[shine_2.4s_0.6s_ease-in-out_infinite] bg-[linear-gradient(110deg,transparent_40%,rgb(255_255_255/0.6)_50%,transparent_60%)]" />
        )}
      </div>
      <p
        className={`mt-3 rounded-[3px] px-1.5 py-1.5 text-[11px] leading-tight font-extrabold ${
          done ? (plaque.kind === 'gold' ? 'plate-gold' : 'plate-platinum') : 'bg-iron-3 text-muted'
        }`}
      >
        {done ? `Certified ${plaque.kind}` : 'Not certified yet'}
        <br />
        {plaque.name}
      </p>
      {!done && (
        <>
          <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-iron-4">
            <div className="h-full bg-plate-red" style={{ width: `${Math.min(plaque.have / plaque.need, 1) * 100}%` }} />
          </div>
          <p className="label mt-1.5">
            {formatLoad(plaque.have)} of {plaque.need}
            {plaque.unit ? ` ${plaque.unit}` : ''}
          </p>
        </>
      )}
    </div>
  )
}

/** Your wall of plaques: milestones from every session you've released. */
export function PlaquesSection() {
  const { today, settings } = useAppData()
  const { done, ready } = useLibrary()
  const list = plaques(done, today, settings.weeklyTarget)
  const certified = list.filter(isCertified).length
  return (
    <section>
      <SectionTitle title="Plaques" note={`${certified} certified`} />
      {ready && (
        <div className="grid grid-cols-2 gap-3.5">
          {list.map((p) => (
            <PlaqueCard key={p.id} plaque={p} />
          ))}
        </div>
      )}
    </section>
  )
}
