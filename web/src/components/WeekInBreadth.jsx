import { useMemo } from 'react'
import { ArrowDown, ArrowUp, Minus } from 'lucide-react'
import { fmtDate, fmtInt, fmtPct, fmtSigned } from '../lib/format.js'
import { TREND_RULE_TEXT, getWeekStrip } from '../lib/insights.js'
import { levelTextClass, tone } from '../lib/tone.js'
import SectionHeading from './SectionHeading.jsx'

const isNum = (value) => typeof value === 'number' && Number.isFinite(value)

const NET_ADV_TITLE =
  'Change in net advances (advances minus declines), in stocks, over five stored trading sessions.'
const HL_TITLE =
  'Change in net 52-week highs minus lows (highs minus lows), in stocks, over five stored trading sessions.'

function TrendBadge({
  delta,
  status = null,
  unit = 'pp',
  digits = 1,
  title = TREND_RULE_TEXT,
}) {
  const missing = !isNum(delta)
  const rounded = missing ? null : Number(delta.toFixed(digits))
  const directionTone = missing
    ? 'neutral'
    : rounded > 0
      ? 'bullish'
      : rounded < 0
        ? 'bearish'
        : 'neutral'
  const styles = tone(status?.tone ?? directionTone)
  const Icon = missing || rounded === 0 ? Minus : rounded > 0 ? ArrowUp : ArrowDown
  return (
    <span
      title={missing ? `${title} Unavailable: no comparable stored session or reading.` : title}
      className={`inline-flex max-w-full flex-wrap items-center gap-x-1 gap-y-0.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold leading-none ${styles.bg} ${styles.text}`}
    >
      <span className="inline-flex items-center gap-1 whitespace-nowrap font-mono">
        <Icon size={11} strokeWidth={2.8} aria-hidden="true" />
        {missing ? '—' : `${fmtSigned(rounded, digits)} ${unit}`}
      </span>
      {status && status.key !== 'missing' ? (
        <span className="whitespace-nowrap font-sans">· {status.label}</span>
      ) : null}
    </span>
  )
}

function NetValue({ value }) {
  if (!isNum(value)) return <span className="text-muted">—</span>
  const cls = value > 0 ? 'text-up' : value < 0 ? 'text-down' : 'text-ink'
  return <span className={`num font-mono ${cls}`}>{fmtSigned(value, 0)}</span>
}

function PctValue({ value }) {
  if (!isNum(value)) return <span className="text-muted">—</span>
  return <span className={`num font-mono ${levelTextClass(value)}`}>{fmtPct(value, 1)}</span>
}

function latestClass(value, pct = false) {
  if (!isNum(value)) return 'text-muted'
  if (pct) return levelTextClass(value)
  return value > 0 ? 'text-up' : value < 0 ? 'text-down' : 'text-ink'
}

function formatLatest(value, pct = false) {
  if (!isNum(value)) return '—'
  return pct ? fmtPct(value, 1) : fmtSigned(value, 0)
}

export default function WeekInBreadth({ history, meta, label = 'All NSE Equities' }) {
  const strip = useMemo(() => getWeekStrip(history), [history])
  const { rows, delta, trend50, trend200, averageDelta, overall } = strip
  const rangeLabel =
    rows.length > 0 && rows[0].date && rows[rows.length - 1].date
      ? `${fmtDate(rows[0].date)} → ${fmtDate(rows[rows.length - 1].date)}`
      : null
  const baselineDate = delta.baseDate

  const tiles = [
    {
      key: 'netAdv',
      label: 'Net advances',
      latest: delta.latest?.netAdvances,
      pct: false,
      badge: (
        <TrendBadge delta={delta.netAdvances} unit="stocks" digits={0} title={NET_ADV_TITLE} />
      ),
    },
    {
      key: 'pct50',
      label: '% > 50-DMA',
      latest: delta.latest?.pct50,
      pct: true,
      badge: (
        <TrendBadge
          delta={delta.pct50}
          status={trend50}
          unit="pp"
          digits={1}
          title={`Change in the share of stocks above their 50-DMA over five stored sessions. ${TREND_RULE_TEXT}`}
        />
      ),
    },
    {
      key: 'pct200',
      label: '% > 200-DMA',
      latest: delta.latest?.pct200,
      pct: true,
      badge: (
        <TrendBadge
          delta={delta.pct200}
          status={trend200}
          unit="pp"
          digits={1}
          title={`Change in the share of stocks above their 200-DMA over five stored sessions. ${TREND_RULE_TEXT}`}
        />
      ),
    },
    {
      key: 'netHL',
      label: 'Net 52W H − L',
      latest: delta.latest?.netHighLow,
      pct: false,
      badge: (
        <TrendBadge delta={delta.netHighLow} unit="stocks" digits={0} title={HL_TITLE} />
      ),
    },
  ]

  return (
    <section className="pt-10 sm:pt-14" aria-labelledby="week-title">
      <SectionHeading
        id="week-title"
        title="This week in breadth"
        description={`The last six stored sessions for ${label} — one week plus its baseline — with the five-session change on each reading.`}
      />

      {rows.length === 0 ? (
        <p className="mt-6 rounded-[24px] border border-line bg-surface px-5 py-6 text-[13px] leading-relaxed text-muted shadow-[var(--shadow-soft)] sm:mt-8">
          No stored sessions are available for the weekly strip yet. Nothing is estimated or filled
          in.
        </p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-[26px] border border-line bg-surface shadow-[var(--shadow-soft)] sm:mt-8">
          {/* Summary: takeaway + overall chip */}
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8 sm:p-6">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-medium tracking-[0.08em] text-subtle">
                LAST {fmtInt(rows.length)} STORED {rows.length === 1 ? 'SESSION' : 'SESSIONS'}
                {rangeLabel ? ` · ${rangeLabel}` : ''}
              </p>
              <p className="mt-2.5 max-w-[70ch] text-[13px] leading-relaxed text-ink-2 sm:text-[13.5px]">
                {strip.takeaway}
              </p>
              <p className="mt-2 max-w-[70ch] text-[11.5px] leading-relaxed text-muted">
                {delta.available && baselineDate
                  ? `Δ 1W compares ${fmtDate(delta.latestDate)} with ${fmtDate(baselineDate)}, five stored sessions earlier. `
                  : 'A 1W comparison needs the latest session and the session five stored sessions earlier. '}
                Δ uses percentage points (pp) for the moving-average shares and stocks for the two
                net counts.
              </p>
            </div>
            <div className="shrink-0 sm:text-right">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
                Overall · avg 50 &amp; 200-DMA Δ
              </p>
              <p className="mt-2.5 flex sm:justify-end">
                <TrendBadge
                  delta={averageDelta}
                  status={overall}
                  unit="pp"
                  digits={1}
                  title={`Average of the five-session change in the 50-DMA and 200-DMA shares. ${TREND_RULE_TEXT}`}
                />
              </p>
            </div>
          </div>

          {/* Δ 1W tiles */}
          <dl className="grid grid-cols-2 gap-px border-t border-line bg-line lg:grid-cols-4">
            {tiles.map((tile) => (
              <div key={tile.key} className="min-w-0 bg-surface p-3.5 sm:p-5">
                <dt className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted">
                  {tile.label}
                </dt>
                <dd className={`num mt-2 font-mono text-[19px] font-bold leading-none sm:text-[22px] ${latestClass(tile.latest, tile.pct)}`}>
                  {formatLatest(tile.latest, tile.pct)}
                </dd>
                <dd className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {tile.badge}
                  <span className="sr-only">Change over one week.</span>
                </dd>
              </div>
            ))}
          </dl>

          {/* Session table: tablet / desktop */}
          <div className="hidden border-t border-line sm:block">
            <table className="w-full border-collapse text-left text-[12px]">
              <caption className="sr-only">
                Last {rows.length} stored trading sessions for {label}: net advances
                (advances minus declines), share of stocks above the 50-DMA and 200-DMA, and net
                52-week highs minus lows. The latest session is compared with the session five
                stored sessions earlier.
              </caption>
              <thead>
                <tr className="bg-surface-2/70">
                  <th
                    scope="col"
                    className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.07em] text-muted sm:px-6"
                  >
                    Session
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-3 text-right align-bottom text-[10px] font-semibold uppercase leading-tight tracking-[0.07em] text-muted sm:px-4"
                  >
                    Net advances
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-3 text-right align-bottom text-[10px] font-semibold uppercase leading-tight tracking-[0.07em] text-muted sm:px-4"
                  >
                    % &gt; 50-DMA
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-3 text-right align-bottom text-[10px] font-semibold uppercase leading-tight tracking-[0.07em] text-muted sm:px-4"
                  >
                    % &gt; 200-DMA
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right align-bottom text-[10px] font-semibold uppercase leading-tight tracking-[0.07em] text-muted sm:px-6"
                  >
                    Net 52W H − L
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const isLatest = index === rows.length - 1
                  const isBaseline = index === 0 && rows.length > 1
                  return (
                    <tr
                      key={`${row.date}-${index}`}
                      className={`border-t border-line ${isLatest ? 'bg-surface-2/50' : ''}`}
                    >
                      <th
                        scope="row"
                        className="whitespace-nowrap px-4 py-3 font-mono text-[11.5px] font-semibold text-ink sm:px-6"
                      >
                        {row.date ? fmtDate(row.date) : '—'}
                        {isLatest ? (
                          <span className="ml-2 inline-flex items-center rounded-full bg-cobalt-soft px-2 py-0.5 align-middle font-sans text-[9.5px] font-semibold uppercase tracking-[0.06em] text-cobalt">
                            Latest
                          </span>
                        ) : isBaseline ? (
                          <span className="ml-2 inline-flex items-center rounded-full bg-chip px-2 py-0.5 align-middle font-sans text-[9.5px] font-semibold uppercase tracking-[0.06em] text-muted">
                            1W baseline
                          </span>
                        ) : null}
                      </th>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-[11.5px] text-ink-2 sm:px-4">
                        <NetValue value={row.netAdvances} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-[11.5px] text-ink-2 sm:px-4">
                        <PctValue value={row.pct50} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-[11.5px] text-ink-2 sm:px-4">
                        <PctValue value={row.pct200} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-[11.5px] text-ink-2 sm:px-6">
                        <NetValue value={row.netHighLow} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Session mini-cards: phones */}
          <ol className="divide-y divide-line border-t border-line sm:hidden">
            {rows.map((row, index) => {
              const isLatest = index === rows.length - 1
              const isBaseline = index === 0 && rows.length > 1
              return (
                <li key={`${row.date}-${index}`} className={`px-4 py-4 ${isLatest ? 'bg-surface-2/50' : ''}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[11.5px] font-semibold leading-none text-ink">
                      {row.date ? fmtDate(row.date) : '—'}
                    </p>
                    {isLatest ? (
                      <span className="inline-flex items-center rounded-full bg-cobalt-soft px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.06em] text-cobalt">
                        Latest
                      </span>
                    ) : isBaseline ? (
                      <span className="inline-flex items-center rounded-full bg-chip px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.06em] text-muted">
                        1W baseline
                      </span>
                    ) : null}
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
                    <div className="flex min-w-0 items-baseline justify-between gap-2">
                      <dt className="text-[10.5px] leading-none text-muted">Net advances</dt>
                      <dd className="shrink-0 font-mono text-[11.5px] font-semibold leading-none">
                        <NetValue value={row.netAdvances} />
                      </dd>
                    </div>
                    <div className="flex min-w-0 items-baseline justify-between gap-2">
                      <dt className="text-[10.5px] leading-none text-muted">% &gt; 50-DMA</dt>
                      <dd className="shrink-0 font-mono text-[11.5px] font-semibold leading-none">
                        <PctValue value={row.pct50} />
                      </dd>
                    </div>
                    <div className="flex min-w-0 items-baseline justify-between gap-2">
                      <dt className="text-[10.5px] leading-none text-muted">% &gt; 200-DMA</dt>
                      <dd className="shrink-0 font-mono text-[11.5px] font-semibold leading-none">
                        <PctValue value={row.pct200} />
                      </dd>
                    </div>
                    <div className="flex min-w-0 items-baseline justify-between gap-2">
                      <dt className="text-[10.5px] leading-none text-muted">Net 52W H − L</dt>
                      <dd className="shrink-0 font-mono text-[11.5px] font-semibold leading-none">
                        <NetValue value={row.netHighLow} />
                      </dd>
                    </div>
                  </dl>
                </li>
              )
            })}
          </ol>

          {/* Notes */}
          <div className="flex flex-col gap-1.5 border-t border-line px-5 py-4 text-[11px] leading-[1.6] text-muted sm:px-6">
            {strip.hasMissing ? (
              <span role="note" className="font-medium text-ink-2">
                — marks a reading that is unavailable for that session (or a comparison without a
                matching earlier session). Nothing is estimated or zero-filled.
              </span>
            ) : null}
            <span>
              <span className="font-semibold text-ink">Strengthening / weakening:</span> over five
              stored sessions, Δ ≥ +2.0 pp is Strengthening, Δ ≤ −2.0 pp is Weakening, otherwise
              Stable. The overall chip averages the 50-DMA and 200-DMA deltas with the same ±2.0 pp
              band.
            </span>
            <span>
              Net advances = advances − declines; Net 52W H − L = 52-week highs − lows. 1W steps back
              five stored trading sessions, so exchange holidays are skipped automatically.
              {meta?.asOf ? ` Data as of ${fmtDate(meta.asOf)}.` : ''}
            </span>
          </div>
        </div>
      )}
    </section>
  )
}
