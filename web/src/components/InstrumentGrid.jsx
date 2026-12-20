import { ArrowDown, ArrowUp, Minus } from 'lucide-react'
import {
  clampPct,
  fmtDateShort,
  fmtInt,
  fmtPct,
  fmtSigned,
  round1,
} from '../lib/format.js'
import { levelColorVar, tone } from '../lib/tone.js'
import SectionHeading from './SectionHeading.jsx'

function DeltaBadge({ value }) {
  if (value === null || value === undefined) {
    return (
      <span className="inline-flex shrink-0 items-center rounded-full bg-chip px-2.5 py-1.5 text-[10.5px] font-semibold leading-none text-muted">
        no prior session
      </span>
    )
  }
  const rounded = Number(value.toFixed(1))
  const cls =
    rounded > 0
      ? 'bg-up-soft text-up'
      : rounded < 0
        ? 'bg-down-soft text-down'
        : 'bg-chip text-muted'
  const Icon = rounded > 0 ? ArrowUp : rounded < 0 ? ArrowDown : Minus
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[10.5px] font-semibold leading-none ${cls}`}
      title="Change in percentage points versus the previous trading session"
    >
      <Icon size={11} strokeWidth={2.8} aria-hidden="true" />
      {fmtSigned(rounded, 1)} pp
    </span>
  )
}

/** Horizontal 0–100% participation gauge with advisory ticks at 20% and 80%. */
function Gauge2080({ value }) {
  const hasValue = value !== null && value !== undefined && !Number.isNaN(value)
  const width = hasValue ? clampPct(value) : 0
  return (
    <div>
      <div
        className="relative h-2.5 rounded-full bg-chip"
        role="img"
        aria-label={
          hasValue
            ? `${fmtPct(value, 1)} of eligible stocks above the 50-day average. Advisory thresholds: 20 oversold, 80 overbought.`
            : '50-day participation unavailable.'
        }
      >
        {hasValue && (
          <div
            className="width-ease absolute inset-y-0 left-0 rounded-full"
            style={{ width: `${width}%`, backgroundColor: levelColorVar(value) }}
          />
        )}
        {[20, 80].map((marker) => (
          <span
            key={marker}
            className="absolute -top-1 h-[18px] w-[2px] -translate-x-1/2 rounded-full bg-ink/55"
            style={{ left: `${marker}%` }}
            aria-hidden="true"
          />
        ))}
      </div>
      <div className="relative mt-2.5 h-3.5 text-[10px] font-medium leading-none text-muted">
        <span className="absolute left-[20%] -translate-x-1/2 whitespace-nowrap">20 oversold</span>
        <span className="absolute left-[80%] -translate-x-1/2 whitespace-nowrap">80 overbought</span>
      </div>
    </div>
  )
}

/** Three-zone gauge: Weak <40, Mixed 40–60, Broad >60. */
function ZoneGauge({ value }) {
  const hasValue = value !== null && value !== undefined && !Number.isNaN(value)
  return (
    <div>
      <div
        className="relative h-2.5"
        role="img"
        aria-label={
          hasValue
            ? `${fmtPct(value, 1)} of eligible stocks above the 200-day average. Zones: below 40 weak, 40 to 60 mixed, above 60 broad.`
            : '200-day participation unavailable.'
        }
      >
        <div className="absolute inset-0 flex overflow-hidden rounded-full">
          <div className="h-full w-[40%] bg-down-soft" style={{ boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--down-fill) 16%, transparent)' }} />
          <div className="h-full w-[20%] bg-amber-soft" style={{ boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--amber-fill) 18%, transparent)' }} />
          <div className="h-full w-[40%] bg-up-soft" style={{ boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--up-fill) 18%, transparent)' }} />
        </div>
        {hasValue && (
          <span
            className="absolute top-1/2 h-4 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink shadow-[0_0_0_2px_var(--surface)]"
            style={{ left: `${clampPct(value)}%` }}
            aria-hidden="true"
          />
        )}
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-1 text-[10px] font-medium leading-none text-muted">
        <span className="whitespace-nowrap">Weak &lt;40</span>
        <span className="whitespace-nowrap">Mixed 40–60</span>
        <span className="whitespace-nowrap">Broad &gt;60</span>
      </div>
    </div>
  )
}

/** Ten-session net highs minus lows, drawn as diverging bars around zero. */
function SparkBars({ values, dates }) {
  if (!values.length) {
    return (
      <div className="flex h-[62px] items-center justify-end text-right text-[11px] leading-snug text-subtle">
        No stored sessions for the 10-session sparkline.
      </div>
    )
  }
  const list = values
  const slot = 240 / list.length
  const barWidth = Math.max(8, slot * 0.5)
  const maxAbs = Math.max(1, ...list.map((v) => Math.abs(v)))
  const mid = 30
  const maxHeight = 24
  const first = dates?.[0]
  const last = dates?.[dates.length - 1]
  const summary = list
    .map((v, i) => `${dates?.[i] ? `${fmtDateShort(dates[i])}: ` : ''}${fmtSigned(v, 0)}`)
    .join('; ')

  return (
    <div>
      <svg
        viewBox="0 0 240 60"
        preserveAspectRatio="none"
        className="h-[62px] w-full overflow-visible"
        role="img"
        aria-label={`Net 52-week highs minus lows over the last ${list.length} sessions: ${summary}.`}
      >
        <line
          x1="0"
          x2="240"
          y1={mid}
          y2={mid}
          stroke="var(--line-strong)"
          strokeWidth="1"
          strokeDasharray="2 3"
          vectorEffect="non-scaling-stroke"
        />
        {list.map((v, i) => {
          const height = v === 0 ? 1.5 : Math.max(2.5, (Math.abs(v) / maxAbs) * maxHeight)
          const x = i * slot + (slot - barWidth) / 2
          const y = v >= 0 ? mid - height : mid
          const fill = v > 0 ? 'var(--up-fill)' : v < 0 ? 'var(--down-fill)' : 'var(--flat-fill)'
          const isLatest = i === list.length - 1
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={barWidth}
              height={height}
              rx={2}
              fill={fill}
              fillOpacity={v === 0 ? 0.55 : isLatest ? 1 : 0.62}
            >
              <title>{`${dates?.[i] ? `${dates[i]} · ` : ''}Net H−L ${fmtSigned(v, 0)}`}</title>
            </rect>
          )
        })}
      </svg>
      <div className="mt-1 flex items-center justify-between font-mono text-[10px] leading-none text-subtle">
        <span>{first ? fmtDateShort(first) : ''}</span>
        <span className="text-muted">net H−L · 10 sessions</span>
        <span>{last ? fmtDateShort(last) : ''}</span>
      </div>
    </div>
  )
}

function SupportingCard({ title, children, className = '', delay = 0, strong = false }) {
  return (
    <article
      className={`reveal flex flex-col rounded-[24px] border p-5 sm:p-6 ${
        strong
          ? 'border-transparent bg-panel-strong text-on-strong'
          : 'border-line bg-surface shadow-[var(--shadow-soft)]'
      } ${className}`}
      style={{ '--reveal-delay': `${delay}ms` }}
    >
      {children}
    </article>
  )
}

export default function InstrumentGrid({ active, history, meta }) {
  const c = active.current
  const hasCounts = [c.adv, c.dec, c.unch].every(
    (value) => typeof value === 'number' && Number.isFinite(value),
  )
  const countedTotal = hasCounts ? c.adv + c.dec + c.unch : null
  const total =
    typeof c.total === 'number' && c.total > 0 ? c.total : countedTotal

  /* Missing counts stay missing — never displayed as a zero-filled share. */
  const shareOf = (value) =>
    hasCounts && total > 0 ? round1((100 * value) / total) : null
  const advPct =
    c.advPct !== null && c.advPct !== undefined ? c.advPct : shareOf(c.adv)
  const decPct =
    c.decPct !== null && c.decPct !== undefined ? c.decPct : shareOf(c.dec)
  const unchPct = shareOf(c.unch)
  const barReady = hasCounts && total > 0
  const advWidth = barReady ? clampPct((100 * c.adv) / total) : 0
  const unchWidth = barReady ? clampPct((100 * c.unch) / total) : 0
  const decWidth = barReady ? Math.max(0, 100 - advWidth - unchWidth) : 0

  const netAdvClass =
    c.netAdvances > 0 ? 'text-up' : c.netAdvances < 0 ? 'text-down' : 'text-ink'
  const netHlClass =
    c.netHighLow > 0 ? 'text-up' : c.netHighLow < 0 ? 'text-down' : 'text-ink'
  const regimeTone = tone(c.regime200?.tone)

  const recent = (history ?? [])
    .filter(
      (row) =>
        typeof row.highs === 'number' &&
        Number.isFinite(row.highs) &&
        typeof row.lows === 'number' &&
        Number.isFinite(row.lows),
    )
    .slice(-10)
  const sparkValues = recent.map((row) => row.highs - row.lows)
  const sparkDates = recent.map((row) => row.date)

  const ratio =
    c.advDecRatio === null || c.advDecRatio === undefined
      ? '—'
      : Number(c.advDecRatio).toFixed(2)

  return (
    <section className="pt-10 sm:pt-14 lg:pt-16" aria-labelledby="tape-title">
      <SectionHeading
        id="tape-title"
        title="Today’s tape"
        description="How widely All NSE Equities moved, and how much of the market sits above its medium- and long-term averages."
      />

      <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-8 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
        {/* Lead instrument: Advance vs Decline */}
        <article
          className="reveal flex flex-col overflow-hidden rounded-[24px] bg-panel-strong p-5 text-on-strong shadow-[var(--shadow-soft)] sm:p-6 md:col-span-2 lg:col-span-6 lg:row-span-2 lg:p-7"
          style={{ '--reveal-delay': '40ms' }}
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[13px] font-semibold leading-none text-on-strong-muted">
              Advance vs Decline
            </h3>
            <span className="num font-mono text-[11px] font-medium leading-none text-on-strong-muted">
              {fmtInt(total)} stocks
            </span>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-x-4 sm:mt-9">
            <div>
              <p className="num font-display text-[clamp(46px,13vw,78px)] font-bold leading-[0.86] tracking-[-0.045em] text-up-on-hero">
                {fmtInt(c.adv)}
              </p>
              <p className="mt-3 text-[12px] leading-none text-on-strong-muted">
                advances <span className="num font-mono text-[11px] text-on-strong">{fmtPct(advPct, 1)}</span>
              </p>
            </div>
            <div className="text-right">
              <p className="num font-display text-[clamp(46px,13vw,78px)] font-bold leading-[0.86] tracking-[-0.045em] text-down-on-hero">
                {fmtInt(c.dec)}
              </p>
              <p className="mt-3 text-[12px] leading-none text-on-strong-muted">
                <span className="num font-mono text-[11px] text-on-strong">{fmtPct(decPct, 1)}</span> declines
              </p>
            </div>
          </div>

          <div className="mt-7 sm:mt-9">
            <div
              className="bar-grow flex h-4 w-full overflow-hidden rounded-[5px] bg-white/10"
              role="img"
              aria-label={`Of ${fmtInt(total)} stocks, ${fmtInt(c.adv)} advanced (${fmtPct(advPct, 1)}), ${fmtInt(c.dec)} declined (${fmtPct(decPct, 1)}) and ${fmtInt(c.unch)} were unchanged (${fmtPct(unchPct, 1)}).`}
            >
              <div className="h-full bg-up-fill" style={{ width: `${advWidth}%` }} />
              <div
                className="h-full"
                style={{ width: `${unchWidth}%`, backgroundColor: 'color-mix(in srgb, var(--on-strong) 28%, transparent)' }}
              />
              <div className="h-full bg-down-fill" style={{ width: `${decWidth}%` }} />
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] leading-none text-on-strong-muted">
              <span><span className="num font-mono text-up-on-hero">{fmtPct(advPct, 1)}</span> up</span>
              <span><span className="num font-mono text-on-strong">{fmtPct(unchPct, 1)}</span> flat</span>
              <span><span className="num font-mono text-down-on-hero">{fmtPct(decPct, 1)}</span> down</span>
            </div>
          </div>

          <dl className="mt-auto grid grid-cols-3 gap-3 border-t border-white/10 pt-6 sm:pt-7">
            <div>
              <dt className="text-[11px] leading-none text-on-strong-muted">A/D ratio</dt>
              <dd className="num mt-2.5 font-mono text-[17px] font-semibold leading-none text-on-strong">
                {ratio}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] leading-none text-on-strong-muted">Net advances</dt>
              <dd className={`num mt-2.5 font-mono text-[17px] font-semibold leading-none ${netAdvClass === 'text-down' ? 'text-down-on-hero' : netAdvClass === 'text-up' ? 'text-up-on-hero' : 'text-on-strong'}`}>
                {fmtSigned(c.netAdvances, 0)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] leading-none text-on-strong-muted">Unchanged</dt>
              <dd className="num mt-2.5 font-mono text-[17px] font-semibold leading-none text-on-strong">
                {fmtInt(c.unch)}
              </dd>
            </div>
          </dl>
        </article>

        {/* Supporting reading: % above 50-DMA */}
        <SupportingCard className="lg:col-span-3" delay={120}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-[13px] font-semibold leading-snug text-muted">
                % above 50-day average
              </h3>
              <p className="num mt-3.5 font-display text-[clamp(43px,8vw,59px)] font-bold leading-[0.88] tracking-[-0.04em] text-ink">
                {fmtPct(c.pct50, 1)}
              </p>
            </div>
            <DeltaBadge value={c.deltaPct50} />
          </div>
          <p className="mt-3.5 text-[12.5px] leading-relaxed text-muted">
            <span className="num font-semibold text-ink">{fmtInt(c.above50Count)}</span> of{' '}
            <span className="num font-semibold text-ink">{fmtInt(c.dma50Count)}</span> stocks trade
            above their 50-day average
          </p>
          <div className="mt-auto pt-7">
            <Gauge2080 value={c.pct50} />
          </div>
        </SupportingCard>

        {/* Supporting reading: % above 200-DMA */}
        <SupportingCard className="lg:col-span-3" delay={200}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-[13px] font-semibold leading-snug text-muted">
                % above 200-day average
              </h3>
              <p className="num mt-3.5 font-display text-[clamp(43px,8vw,59px)] font-bold leading-[0.88] tracking-[-0.04em] text-ink">
                {fmtPct(c.pct200, 1)}
              </p>
            </div>
            <DeltaBadge value={c.deltaPct200} />
          </div>
          <p className="mt-3.5 text-[12.5px] leading-relaxed text-muted">
            <span className="num font-semibold text-ink">{fmtInt(c.above200Count)}</span> of{' '}
            <span className="num font-semibold text-ink">{fmtInt(c.dma200Count)}</span> stocks trade
            above their 200-day average
          </p>
          <div className="mt-auto space-y-3.5 pt-7">
            <ZoneGauge value={c.pct200} />
            <p className="flex items-center gap-2 text-[12px] font-semibold leading-none text-ink">
              <span className={`h-2 w-2 shrink-0 rounded-full ${regimeTone.dot}`} aria-hidden="true" />
              {c.regime200?.label || 'Insufficient history'}
            </p>
          </div>
        </SupportingCard>

        {/* Supporting reading: 52-week highs vs lows */}
        <SupportingCard className="md:col-span-2 lg:col-span-6" delay={280}>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-stretch sm:justify-between sm:gap-8">
            <div className="min-w-0">
              <h3 className="text-[13px] font-semibold leading-snug text-muted">
                52-week highs vs lows
              </h3>
              <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-2">
                <p className="flex items-baseline gap-2 leading-none">
                  <span className="num font-display text-[clamp(38px,7vw,48px)] font-bold leading-[0.86] tracking-[-0.04em] text-up">
                    {fmtInt(c.highs)}
                  </span>
                  <span className="text-[12px] font-medium text-muted">highs</span>
                </p>
                <p className="flex items-baseline gap-2 leading-none">
                  <span className="num font-display text-[clamp(38px,7vw,48px)] font-bold leading-[0.86] tracking-[-0.04em] text-down">
                    {fmtInt(c.lows)}
                  </span>
                  <span className="text-[12px] font-medium text-muted">lows</span>
                </p>
              </div>
              <p className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted">
                <span>Net highs − lows</span>
                <span className={`num font-mono text-[13px] font-semibold ${netHlClass}`}>
                  {fmtSigned(c.netHighLow, 0)}
                </span>
              </p>
            </div>
            <div className="w-full shrink-0 sm:w-[46%] sm:min-w-[190px] sm:self-end">
              <SparkBars values={sparkValues} dates={sparkDates} />
            </div>
          </div>
        </SupportingCard>
      </div>
    </section>
  )
}
