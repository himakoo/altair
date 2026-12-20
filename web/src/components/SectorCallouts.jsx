import { Activity, Scale, Trophy } from 'lucide-react'
import { getSectorCallouts } from '../lib/insights.js'

const ICONS = {
  trophy: Trophy,
  activity: Activity,
  split: Scale,
}

/**
 * Two or three factual readings of the current sector payload. Each note is
 * derived at render time; a note is omitted when its condition does not hold.
 */
export default function SectorCallouts({ sectors, current, benchmark }) {
  const callouts = getSectorCallouts(sectors, current, benchmark)
  if (callouts.length === 0) return null

  return (
    <div
      role="group"
      aria-label="Sector readings from this session"
      className={`grid grid-cols-1 overflow-hidden rounded-[22px] border border-line bg-surface shadow-[var(--shadow-soft)] ${
        callouts.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
      }`}
    >
      {callouts.map((item, idx) => {
        const Icon = ICONS[item.icon] ?? Activity
        return (
          <article
            key={item.id}
            className={`reveal relative flex gap-3.5 p-5 sm:p-6 ${
              idx > 0 ? 'border-t border-line md:border-l md:border-t-0' : ''
            }`}
            style={{ '--reveal-delay': `${80 + idx * 70}ms` }}
          >
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cobalt-soft text-cobalt"
              aria-hidden="true"
            >
              <Icon size={16} strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-medium tracking-[0.08em] text-subtle">
                READING 0{idx + 1}
              </p>
              <h3 className="mt-1.5 text-[13.5px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                {item.title}
              </h3>
              <p className="mt-1.5 text-[12.5px] leading-[1.6] text-muted">{item.text}</p>
            </div>
          </article>
        )
      })}
    </div>
  )
}
