import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChevronDown } from 'lucide-react'
import {
  fmtDate,
  fmtDateShort,
  fmtInt,
  fmtNum,
  fmtPct,
  fmtSigned,
} from '../lib/format.js'
import { changeTextClass } from '../lib/tone.js'

const NIFTY_SESSIONS = 30

const AXIS_TICK = {
  fill: 'var(--axis)',
  fontSize: 10.5,
  fontFamily: 'var(--font-mono)',
}

/**
 * Turn the stored NIFTY 50 closes into the last 30 sessions plus one earlier
 * close as the change baseline. Rows without a finite index close are skipped
 * (never filled), so a shorter history simply yields a shorter window.
 */
function buildModel(history) {
  const source = Array.isArray(history) ? history : []
  const series = source.filter(
    (row) => row && row.date && typeof row.nifty === 'number' && Number.isFinite(row.nifty),
  )
  if (series.length === 0) {
    return {
      rows: [],
      hasData: false,
      hasChart: false,
      latest: null,
      highRow: null,
      lowRow: null,
      periodChange: null,
      periodPct: null,
      dayChange: null,
      dayPct: null,
      domain: [0, 1],
      xTicks: [],
    }
  }

  const windowRows = series.slice(-NIFTY_SESSIONS)
  const baselineRow =
    series.length > windowRows.length ? series[series.length - windowRows.length - 1] : null
  let previous = baselineRow ? baselineRow.nifty : null
  const rows = windowRows.map((row) => {
    const change = previous !== null ? row.nifty - previous : null
    const changePct = previous !== null && previous > 0 ? (row.nifty / previous - 1) * 100 : null
    const item = { date: row.date, close: row.nifty, change, changePct }
    previous = row.nifty
    return item
  })

  const latest = rows[rows.length - 1]
  let highRow = rows[0]
  let lowRow = rows[0]
  for (const row of rows) {
    if (row.close > highRow.close) highRow = row
    if (row.close < lowRow.close) lowRow = row
  }

  const periodChange = baselineRow ? latest.close - baselineRow.nifty : null
  const periodPct =
    baselineRow && baselineRow.nifty > 0 ? (latest.close / baselineRow.nifty - 1) * 100 : null

  const closes = rows.map((row) => row.close)
  const lo = Math.min(...closes)
  const hi = Math.max(...closes)
  const span = hi - lo
  let domain
  if (span <= 0) {
    domain = [lo - 1, hi + 1]
  } else {
    const pad = span * 0.16
    const step = span > 2000 ? 250 : span > 600 ? 100 : span > 150 ? 25 : span > 30 ? 5 : 1
    domain = [Math.floor((lo - pad) / step) * step, Math.ceil((hi + pad) / step) * step]
  }

  // Evenly spaced session ticks (first and last included) so the date axis
  // stays readable from 320px phones up to wide desktops.
  const tickCount = Math.min(5, rows.length)
  const tickIndices = []
  for (let i = 0; i < tickCount; i += 1) {
    const idx = tickCount === 1 ? 0 : Math.round((i * (rows.length - 1)) / (tickCount - 1))
    if (!tickIndices.includes(idx)) tickIndices.push(idx)
  }
  const xTicks = tickIndices.map((idx) => rows[idx].date)

  return {
    rows,
    hasData: true,
    hasChart: rows.length >= 2,
    latest,
    highRow,
    lowRow,
    periodChange,
    periodPct,
    dayChange: latest.change,
    dayPct: latest.changePct,
    domain,
    xTicks,
  }
}

function buildTakeaway(model) {
  if (!model.hasData) return 'Daily NIFTY 50 closes are not available in the stored history.'
  const n = model.rows.length
  const latest = model.latest
  const sentences = []
  if (model.periodPct === null || model.periodChange === null) {
    sentences.push(`The NIFTY 50 closed at ${fmtNum(latest.close, 2)} on ${fmtDate(latest.date)}.`)
  } else if (model.periodPct > 0) {
    sentences.push(
      `The NIFTY 50 rose ${fmtPct(model.periodPct, 2)} over the last ${n} sessions to ${fmtNum(latest.close, 2)}, up ${fmtNum(model.periodChange, 2)} points from the close before the window.`,
    )
  } else if (model.periodPct < 0) {
    sentences.push(
      `The NIFTY 50 fell ${fmtPct(Math.abs(model.periodPct), 2)} over the last ${n} sessions to ${fmtNum(latest.close, 2)}, down ${fmtNum(Math.abs(model.periodChange), 2)} points from the close before the window.`,
    )
  } else {
    sentences.push(
      `The NIFTY 50 was unchanged over the last ${n} sessions at ${fmtNum(latest.close, 2)}.`,
    )
  }
  if (n >= 2) {
    sentences.push(
      `The window’s highest close was ${fmtNum(model.highRow.close, 2)} on ${fmtDate(model.highRow.date)}; its lowest was ${fmtNum(model.lowRow.close, 2)} on ${fmtDate(model.lowRow.date)}.`,
    )
  }
  return sentences.join(' ')
}

function NiftyTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  const tone =
    row.change === null
      ? 'text-[var(--tip-fg)]'
      : row.change > 0
        ? 'text-[var(--tip-up)]'
        : row.change < 0
          ? 'text-[var(--tip-down)]'
          : 'text-[var(--tip-fg)]'
  return (
    <div className="pointer-events-none min-w-[176px] rounded-xl border border-[var(--tip-line)] bg-[var(--tip-bg)] px-3.5 py-3 text-[var(--tip-fg)] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.55)]">
      <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[var(--tip-muted)]">
        {fmtDate(row.date)}
      </p>
      <div className="mt-2 space-y-1.5">
        <div className="flex items-center justify-between gap-5 text-[12px] leading-none">
          <span className="flex items-center gap-2 text-[var(--tip-muted)]">
            <span
              className="inline-block h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: 'var(--chart-50)' }}
              aria-hidden="true"
            />
            NIFTY 50
          </span>
          <span className="num font-mono text-[12px] font-semibold">{fmtNum(row.close, 2)}</span>
        </div>
        <div className="flex items-center justify-between gap-5 text-[12px] leading-none">
          <span className="text-[var(--tip-muted)]">Day change</span>
          <span className={`num font-mono text-[12px] font-semibold ${tone}`}>
            {row.change === null || row.changePct === null
              ? '—'
              : `${fmtSigned(row.change, 2)} (${fmtSigned(row.changePct, 2, '%')})`}
          </span>
        </div>
      </div>
    </div>
  )
}

export default function NiftyChart({ history }) {
  const model = useMemo(() => buildModel(history), [history])
  const [open, setOpen] = useState(false)
  const takeaway = buildTakeaway(model)
  const n = model.rows.length
  const nLabel = `${n} ${n === 1 ? 'session' : 'sessions'}`
  const hasDay = model.dayChange !== null && model.dayPct !== null && model.latest !== null
  const hasPeriod = model.periodChange !== null && model.periodPct !== null
  const firstDate = model.rows[0]?.date
  const summary = model.hasChart
    ? `Daily area chart of the NIFTY 50 close over the last ${n} sessions, ${fmtDate(firstDate)} to ${fmtDate(model.latest.date)}. ${takeaway}`
    : takeaway

  return (
    <section className="pt-6 sm:pt-8" aria-labelledby="nifty-title">
      <figure
        className="reveal overflow-hidden rounded-[26px] border border-line bg-surface shadow-[var(--shadow-soft)]"
        style={{ '--reveal-delay': '60ms' }}
        aria-label={summary}
      >
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,310px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,342px)_minmax(0,1fr)]">
          {/* Headline readings */}
          <figcaption className="flex min-w-0 flex-col gap-4 border-b border-line bg-surface-2/50 px-5 pb-5 pt-5 sm:px-6 sm:pb-6 sm:pt-6 lg:border-b-0 lg:border-r">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <h2
                  id="nifty-title"
                  className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-subtle"
                >
                  NIFTY 50 · Daily chart
                </h2>
                <span className="inline-flex items-center rounded-full bg-cobalt-soft px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase leading-none tracking-[0.08em] text-cobalt">
                  {n > 0 ? nLabel : 'No data'}
                </span>
              </div>

              <p className="num mt-2.5 font-display text-[clamp(34px,8vw,42px)] font-bold leading-none tracking-[-0.035em] text-ink">
                {model.hasData ? fmtNum(model.latest.close, 2) : '—'}
              </p>

              {model.hasData ? (
                <p className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[11.5px] leading-none text-muted">
                  {hasDay ? (
                    <span
                      className={`num font-mono text-[12px] font-semibold ${changeTextClass(model.dayChange)}`}
                    >
                      {fmtSigned(model.dayChange, 2)}{' '}
                      <span className="opacity-85">({fmtSigned(model.dayPct, 2, '%')})</span>
                    </span>
                  ) : (
                    <span className="num font-mono text-[12px] font-semibold text-muted">—</span>
                  )}
                  <span>
                    on{' '}
                    <time dateTime={model.latest.date} className="num font-mono text-[11px] text-ink-2">
                      {fmtDate(model.latest.date)}
                    </time>
                  </span>
                </p>
              ) : (
                <p className="mt-2.5 text-[11.5px] leading-snug text-muted">
                  No official index close is stored for this series.
                </p>
              )}
            </div>

            {model.hasData ? (
              <dl className="grid grid-cols-3 gap-x-3 gap-y-2 border-t border-line pt-4">
                <div className="min-w-0">
                  <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.08em] text-subtle">
                    {n}-session
                  </dt>
                  <dd
                    className={`num mt-1.5 font-mono text-[13px] font-bold leading-none ${
                      hasPeriod ? changeTextClass(model.periodChange) : 'text-muted'
                    }`}
                  >
                    {hasPeriod ? fmtSigned(model.periodPct, 2, '%') : '—'}
                  </dd>
                  <dd className="num mt-1.5 font-mono text-[10px] leading-none text-muted">
                    {hasPeriod ? `${fmtSigned(model.periodChange, 2)} pts` : 'no prior close'}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.08em] text-subtle">
                    High
                  </dt>
                  <dd className="num mt-1.5 font-mono text-[13px] font-bold leading-none text-ink">
                    {fmtNum(model.highRow.close, 2)}
                  </dd>
                  <dd className="mt-1.5 text-[10px] leading-none text-muted">
                    {fmtDateShort(model.highRow.date)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.08em] text-subtle">
                    Low
                  </dt>
                  <dd className="num mt-1.5 font-mono text-[13px] font-bold leading-none text-ink">
                    {fmtNum(model.lowRow.close, 2)}
                  </dd>
                  <dd className="mt-1.5 text-[10px] leading-none text-muted">
                    {fmtDateShort(model.lowRow.date)}
                  </dd>
                </div>
              </dl>
            ) : null}
          </figcaption>

          {/* Daily close chart */}
          <div className="min-w-0 px-3 pb-4 pt-4 sm:px-5 sm:pb-5 sm:pt-5">
            {model.hasChart ? (
              <>
                <div className="h-[176px] w-full sm:h-[208px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={model.rows}
                      margin={{ top: 10, right: 26, bottom: 0, left: -12 }}
                    >
                      <defs>
                        <linearGradient id="niftyFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--chart-50)" stopOpacity={0.24} />
                          <stop offset="100%" stopColor="var(--chart-50)" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="var(--grid)" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={fmtDateShort}
                        tick={AXIS_TICK}
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        ticks={model.xTicks}
                        interval={0}
                      />
                      <YAxis
                        domain={model.domain}
                        tickFormatter={(v) => fmtInt(v)}
                        tick={AXIS_TICK}
                        tickLine={false}
                        axisLine={false}
                        width={56}
                      />
                      <Tooltip
                        content={<NiftyTooltip />}
                        cursor={{ stroke: 'var(--line-strong)', strokeWidth: 1 }}
                        wrapperStyle={{ outline: 'none', zIndex: 5 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="close"
                        name="NIFTY 50"
                        stroke="var(--chart-50)"
                        strokeWidth={2.6}
                        fill="url(#niftyFill)"
                        dot={false}
                        activeDot={{
                          r: 4.5,
                          strokeWidth: 2,
                          stroke: 'var(--surface)',
                          fill: 'var(--chart-50)',
                        }}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <p className="mt-2 border-t border-line pt-3 text-[12.5px] font-medium leading-[1.55] text-ink-2">
                  {takeaway}
                </p>

                <details
                  className="group mt-2"
                  onToggle={(event) => setOpen(event.currentTarget.open)}
                >
                  <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1.5 text-[11.5px] font-semibold text-muted transition-colors hover:text-ink [&::-webkit-details-marker]:hidden">
                    <ChevronDown
                      size={13}
                      strokeWidth={2.4}
                      aria-hidden="true"
                      className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                    />
                    {open ? 'Hide daily closes' : 'View daily closes as a table'}
                  </summary>
                  {open ? (
                    <div className="mt-1 max-h-[240px] overflow-auto rounded-xl border border-line scroll-slim">
                      <table className="w-full border-collapse text-left text-[11.5px]">
                        <caption className="sr-only">
                          NIFTY 50 daily closes for the last {n} sessions, newest first
                        </caption>
                        <thead className="sticky top-0 bg-surface-2">
                          <tr>
                            <th
                              scope="col"
                              className="whitespace-nowrap border-b border-line px-3 py-2 font-semibold text-muted"
                            >
                              Session
                            </th>
                            <th
                              scope="col"
                              className="whitespace-nowrap border-b border-line px-3 py-2 text-right font-semibold text-muted"
                            >
                              Close
                            </th>
                            <th
                              scope="col"
                              className="whitespace-nowrap border-b border-line px-3 py-2 text-right font-semibold text-muted"
                            >
                              Day change
                            </th>
                            <th
                              scope="col"
                              className="whitespace-nowrap border-b border-line px-3 py-2 text-right font-semibold text-muted"
                            >
                              Day %
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {[...model.rows].reverse().map((row) => (
                            <tr key={row.date} className="border-b border-line last:border-b-0">
                              <td className="num whitespace-nowrap px-3 py-1.5 font-mono text-[11px] text-ink">
                                {fmtDate(row.date)}
                              </td>
                              <td className="num whitespace-nowrap px-3 py-1.5 text-right font-mono text-[11px] text-ink-2">
                                {fmtNum(row.close, 2)}
                              </td>
                              <td
                                className={`num whitespace-nowrap px-3 py-1.5 text-right font-mono text-[11px] ${
                                  row.change === null ? 'text-muted' : changeTextClass(row.change)
                                }`}
                              >
                                {row.change === null ? '—' : fmtSigned(row.change, 2)}
                              </td>
                              <td
                                className={`num whitespace-nowrap px-3 py-1.5 text-right font-mono text-[11px] ${
                                  row.change === null ? 'text-muted' : changeTextClass(row.change)
                                }`}
                              >
                                {row.change === null ? '—' : fmtSigned(row.changePct, 2, '%')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : null}
                </details>
              </>
            ) : (
              <p className="flex h-full min-h-[170px] items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface-2/60 px-5 py-8 text-center text-[12.5px] leading-relaxed text-muted">
                {model.hasData
                  ? 'Only one stored session carries a NIFTY 50 close, so a daily line cannot be drawn yet. Nothing is estimated or filled in.'
                  : 'Daily NIFTY 50 closes are not available in the stored history. Nothing is estimated or filled in.'}
              </p>
            )}
          </div>
        </div>
      </figure>
    </section>
  )
}
