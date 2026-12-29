import { useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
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
import { getInternalsTakeaways } from '../lib/insights.js'
import SectionHeading from './SectionHeading.jsx'

const TIMEFRAMES = [
  { key: '1W', label: '1W', sessions: 6 },
  { key: '1M', label: '1M', sessions: 22 },
  { key: '3M', label: '3M', sessions: 66 },
  { key: '6M', label: '6M', sessions: 126 },
  { key: '1Y', label: '1Y', sessions: 252 },
]

const AXIS_TICK = {
  fill: 'var(--axis)',
  fontSize: 10.5,
  fontFamily: 'var(--font-mono)',
}

function niceDomain(values, { symmetric = false, pad = 0.08 } = {}) {
  const nums = values.filter((v) => typeof v === 'number' && Number.isFinite(v))
  if (nums.length === 0) return [-1, 1]
  let lo = Math.min(...nums)
  let hi = Math.max(...nums)
  if (symmetric) {
    const m = Math.max(Math.abs(lo), Math.abs(hi), 1)
    lo = -m
    hi = m
  } else {
    lo = Math.min(0, lo)
    hi = Math.max(0, hi)
  }
  if (lo === hi) return [lo - 1, hi + 1]
  const span = hi - lo
  return [lo - span * pad, hi + span * pad]
}

/* ----------------------------- Custom tooltip ----------------------------- */

function TooltipShell({ title, children }) {
  return (
    <div className="pointer-events-none min-w-[168px] rounded-xl border border-[var(--tip-line)] bg-[var(--tip-bg)] px-3.5 py-3 text-[var(--tip-fg)] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.55)]">
      <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[var(--tip-muted)]">
        {title}
      </p>
      <div className="mt-2 space-y-1.5">{children}</div>
    </div>
  )
}

function TipRow({ color, label, value, muted = false }) {
  return (
    <div className="flex items-center justify-between gap-5 text-[12px] leading-none">
      <span className="flex items-center gap-2 text-[var(--tip-muted)]">
        {color ? (
          <span
            className="inline-block h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: color }}
            aria-hidden="true"
          />
        ) : null}
        {label}
      </span>
      <span
        className={`num font-mono text-[12px] font-semibold ${muted ? 'text-[var(--tip-muted)]' : ''}`}
      >
        {value}
      </span>
    </div>
  )
}

function ParticipationTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <TooltipShell title={fmtDate(row.date)}>
      <TipRow color="var(--chart-50)" label="Above 50-DMA" value={fmtPct(row.pct50, 1)} />
      <TipRow color="var(--chart-200)" label="Above 200-DMA" value={fmtPct(row.pct200, 1)} />
      <div className="!mt-2.5 border-t border-[var(--tip-line)] pt-2">
        <TipRow label="NIFTY 50" value={fmtNum(row.nifty, 2)} muted />
      </div>
    </TooltipShell>
  )
}

function PressureTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  const net = row.adv - row.dec
  return (
    <TooltipShell title={fmtDate(row.date)}>
      <TipRow color="var(--up-fill)" label="Advances" value={fmtInt(row.adv)} />
      <TipRow color="var(--down-fill)" label="Declines" value={fmtInt(row.dec)} />
      <TipRow color="var(--flat-fill)" label="Unchanged" value={fmtInt(row.unch)} />
      <div className="!mt-2.5 border-t border-[var(--tip-line)] pt-2">
        <TipRow
          label="Net advances"
          value={fmtSigned(net, 0)}
        />
      </div>
    </TooltipShell>
  )
}

function AdLineTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <TooltipShell title={row.isBase ? 'Window start' : fmtDate(row.date)}>
      <TipRow color="var(--chart-50)" label="Cumulative A/D" value={fmtSigned(row.adLine, 0)} />
      {row.isBase ? (
        <p className="pt-0.5 text-[11px] leading-snug text-[var(--tip-muted)]">
          The line begins at zero on the first session in this window.
        </p>
      ) : (
        <div className="!mt-2.5 border-t border-[var(--tip-line)] pt-2">
          <TipRow label="Session net" value={fmtSigned(row.adv - row.dec, 0)} muted />
          <TipRow label="NIFTY 50" value={fmtNum(row.nifty, 2)} muted />
        </div>
      )}
    </TooltipShell>
  )
}

function HighsLowsTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <TooltipShell title={fmtDate(row.date)}>
      <TipRow color="var(--up-fill)" label="52W highs" value={fmtInt(row.highs)} />
      <TipRow color="var(--down-fill)" label="52W lows" value={fmtInt(row.lows)} />
      <div className="!mt-2.5 border-t border-[var(--tip-line)] pt-2">
        <TipRow
          color="var(--chart-50)"
          label="Net H − L"
          value={fmtSigned(row.highs - row.lows, 0)}
        />
      </div>
    </TooltipShell>
  )
}

/* ------------------------------ Chart shell ------------------------------- */

function ChartCard({
  index,
  title,
  subtitle,
  takeaway,
  insight,
  legend,
  summary,
  table,
  className = '',
  delay = 0,
  children,
}) {
  const [open, setOpen] = useState(false)
  return (
    <figure
      className={`reveal relative flex min-w-0 flex-col rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-soft)] sm:p-6 ${className}`}
      style={{ '--reveal-delay': `${delay}ms` }}
      aria-label={`${title}. ${insight}`}
    >
      <figcaption className="flex flex-col">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-medium tracking-[0.08em] text-subtle">
              {index}
            </p>
            <h3 className="mt-1.5 font-display text-[19px] font-bold leading-[1.05] tracking-[-0.025em] text-ink sm:text-[21px]">
              {title}
            </h3>
          </div>
          {legend ? <div className="hidden shrink-0 sm:block">{legend}</div> : null}
        </div>
        <p className="mt-2.5 text-[12.5px] leading-[1.55] text-muted">{subtitle}</p>
      </figcaption>

      <div className="mt-4 min-h-0 flex-1">{children}</div>

      {legend ? <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 sm:hidden">{legend}</div> : null}

      <p className="mt-4 border-t border-line pt-3.5 text-[12.5px] font-medium leading-[1.55] text-ink-2">
        {takeaway}
      </p>

      <details
        className="group mt-3"
        onToggle={(event) => setOpen(event.currentTarget.open)}
      >
        <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1.5 text-[11.5px] font-semibold text-muted transition-colors hover:text-ink [&::-webkit-details-marker]:hidden">
          <ChevronDown
            size={13}
            strokeWidth={2.4}
            aria-hidden="true"
            className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
          {open ? 'Hide data table' : 'View data as a table'}
        </summary>
        {open ? (
          <div className="mt-2 max-h-[260px] overflow-auto rounded-xl border border-line scroll-slim">
            {table}
          </div>
        ) : null}
      </details>

      <p className="sr-only">{summary}</p>
    </figure>
  )
}

function LegendChip({ color, label, line = true }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] font-medium leading-none text-muted">
      {line ? (
        <span
          className="inline-block h-[3px] w-4 rounded-full"
          style={{ backgroundColor: color }}
          aria-hidden="true"
        />
      ) : (
        <span
          className="inline-block h-2.5 w-2.5 rounded-[3px]"
          style={{ backgroundColor: color }}
          aria-hidden="true"
        />
      )}
      {label}
    </span>
  )
}

function DataTable({ columns, rows }) {
  return (
    <table className="w-full border-collapse text-left text-[11.5px]">
      <thead className="sticky top-0 bg-surface-2">
        <tr>
          {columns.map((col) => (
            <th
              key={col.key}
              scope="col"
              className="whitespace-nowrap border-b border-line px-3 py-2 font-semibold text-muted"
            >
              {col.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={`${row.date}-${i}`} className="border-b border-line last:border-b-0">
            {columns.map((col) => (
              <td
                key={col.key}
                className={`num whitespace-nowrap px-3 py-1.5 font-mono text-[11px] ${
                  col.key === 'date' ? 'text-ink' : 'text-ink-2'
                }`}
              >
                {col.value(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/* --------------------------------- Charts --------------------------------- */

export default function BreadthHistory({ history, label = 'All NSE Equities' }) {
  const [timeframe, setTimeframe] = useState('6M')
  const sessions = TIMEFRAMES.find((t) => t.key === timeframe)?.sessions ?? 126

  const rows = useMemo(() => {
    const source = Array.isArray(history) ? history : []
    return source.slice(-sessions)
  }, [history, sessions])

  const derived = useMemo(() => {
    let running = 0
    let started = false
    const withLines = rows.map((row) => {
      const hasNet = Number.isFinite(row.adv) && Number.isFinite(row.dec)
      if (hasNet) {
        running += row.adv - row.dec
        started = true
      }
      return {
        ...row,
        net: hasNet ? row.adv - row.dec : null,
        adLine: hasNet || started ? running : null,
        negLows: Number.isFinite(row.lows) ? -row.lows : null,
        hlNet: Number.isFinite(row.highs) && Number.isFinite(row.lows) ? row.highs - row.lows : null,
      }
    })
    const adLineRows =
      rows.length > 0
        ? [
            {
              date: rows[0].date,
              isBase: true,
              adLine: 0,
              adv: null,
              dec: null,
              nifty: null,
              label: 'Start',
            },
            ...withLines,
          ]
        : []
    return { withLines, adLineRows }
  }, [rows])

  const takeaways = useMemo(() => getInternalsTakeaways(derived.withLines), [derived.withLines])
  const n = rows.length
  /* Short windows (1W = 6 sessions) get visible dots/markers and capped bar widths. */
  const shortSeries = n > 0 && n <= 12
  const dot50 = shortSeries
    ? { r: 3, strokeWidth: 1.5, stroke: 'var(--surface)', fill: 'var(--chart-50)' }
    : false
  const dot200 = shortSeries
    ? { r: 3, strokeWidth: 1.5, stroke: 'var(--surface)', fill: 'var(--chart-200)' }
    : false
  const dotLine = shortSeries
    ? { r: 3.1, strokeWidth: 1.5, stroke: 'var(--surface)', fill: 'var(--chart-50)' }
    : false

  const pressureDomain = useMemo(
    () => niceDomain(derived.withLines.map((r) => r.net)),
    [derived.withLines],
  )
  const adDomain = useMemo(
    () => niceDomain(derived.adLineRows.map((r) => r.adLine)),
    [derived.adLineRows],
  )
  const hlDomain = useMemo(() => {
    const vals = derived.withLines.flatMap((r) => [r.highs, r.negLows, r.hlNet])
    return niceDomain(vals)
  }, [derived.withLines])

  const windowStart = rows[0]?.date
  const windowEnd = rows[rows.length - 1]?.date

  /* Text alternatives (also used as chart aria labels) */
  const participationSummary = `Line chart of the share of eligible ${label} stocks above their 50-day and 200-day moving averages over the last ${n} sessions, from ${fmtDate(windowStart)} to ${fmtDate(windowEnd)}. ${takeaways.participation}`
  const pressureSummary = `Diverging bar chart of daily net advances, advances minus declines, over the last ${n} sessions. ${takeaways.pressure}`
  const adLineSummary = `Area chart of the cumulative advance–decline line, starting at zero at the beginning of the ${n}-session window. ${takeaways.adLine}`
  const highsLowsSummary = `Mirrored bar chart of 52-week highs and 52-week lows with a line for net highs minus lows, over the last ${n} sessions. ${takeaways.highsLows}`

  return (
    <section className="pt-12 sm:pt-16 lg:pt-20" aria-labelledby="internals-title">
      <SectionHeading
        id="internals-title"
        title="Market internals"
        description={`Four views of the same ${label} tape. Change the window once and every panel follows.`}
        aside={
          <div className="flex flex-col gap-2">
            <span
              id="timeframe-label"
              className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted"
            >
              Timeframe · trading sessions
            </span>
            <div
              role="group"
              aria-labelledby="timeframe-label"
              className="inline-flex w-full rounded-full border border-line bg-surface p-1 shadow-[var(--shadow-soft)] sm:w-auto"
            >
              {TIMEFRAMES.map((tf) => {
                const selected = tf.key === timeframe
                return (
                  <button
                    key={tf.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setTimeframe(tf.key)}
                    className={`press num inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2 font-mono text-[12px] font-semibold sm:min-w-[58px] sm:flex-none sm:px-3.5 ${
                      selected
                        ? 'bg-ink text-canvas shadow-sm'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {tf.label}
                    <span
                      className={`hidden font-mono text-[9.5px] font-medium sm:inline ${
                        selected ? 'opacity-70' : 'opacity-55'
                      }`}
                    >
                      {tf.sessions}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        }
      />

      <p className="mt-4 flex items-center gap-2 text-[11.5px] text-muted lg:hidden">
        <span aria-hidden="true">←</span>
        Swipe the deck for all four views
        <span aria-hidden="true">→</span>
      </p>

      <div className="deck-bleed mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 scroll-slim lg:mx-0 lg:mt-8 lg:grid lg:grid-cols-12 lg:gap-5 lg:overflow-visible lg:px-0 lg:pb-0">
        {/* 01 — Participation trend */}
        <ChartCard
          index="01 / 04"
          title="Participation trend"
          subtitle="Share of eligible stocks above their 50-day and 200-day moving averages. Shaded bands mark the 20% and 80% advisory zones."
          takeaway={takeaways.participation}
          insight={participationSummary}
          summary={participationSummary}
          delay={40}
          className="w-[86vw] max-w-[420px] shrink-0 snap-center lg:col-span-7 lg:w-auto lg:max-w-none lg:shrink"
          legend={
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
              <LegendChip color="var(--chart-50)" label="50-DMA" />
              <LegendChip color="var(--chart-200)" label="200-DMA" />
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium leading-none text-muted">
                <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-down-soft ring-1 ring-inset ring-down-fill/25" aria-hidden="true" />
                80 overbought
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium leading-none text-muted">
                <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-up-soft ring-1 ring-inset ring-up-fill/25" aria-hidden="true" />
                20 oversold
              </span>
            </div>
          }
          table={
            <DataTable
              columns={[
                { key: 'date', label: 'Session', value: (r) => fmtDate(r.date) },
                { key: 'pct50', label: 'Above 50-DMA', value: (r) => fmtPct(r.pct50, 1) },
                { key: 'pct200', label: 'Above 200-DMA', value: (r) => fmtPct(r.pct200, 1) },
                { key: 'nifty', label: 'NIFTY 50', value: (r) => fmtNum(r.nifty, 2) },
              ]}
              rows={rows}
            />
          }
        >
          <div className="h-[254px] w-full sm:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 2, left: -14 }}>
                <CartesianGrid vertical={false} stroke="var(--grid)" />
                <ReferenceArea y1={80} y2={100} fill="var(--down-fill)" fillOpacity={0.055} />
                <ReferenceArea y1={0} y2={20} fill="var(--up-fill)" fillOpacity={0.065} />
                <XAxis
                  dataKey="date"
                  tickFormatter={fmtDateShort}
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={32}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 20, 40, 60, 80, 100]}
                  tickFormatter={(v) => `${v}`}
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  width={46}
                />
                <ReferenceLine y={50} stroke="var(--line-strong)" strokeDasharray="2 4" />
                <Tooltip
                  content={<ParticipationTooltip />}
                  cursor={{ stroke: 'var(--line-strong)', strokeWidth: 1 }}
                  wrapperStyle={{ outline: 'none', zIndex: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="pct50"
                  name="Above 50-DMA"
                  stroke="var(--chart-50)"
                  strokeWidth={2.6}
                  dot={dot50}
                  activeDot={{ r: 4.5, strokeWidth: 2, stroke: 'var(--surface)', fill: 'var(--chart-50)' }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="pct200"
                  name="Above 200-DMA"
                  stroke="var(--chart-200)"
                  strokeWidth={2.1}
                  dot={dot200}
                  activeDot={{ r: 4.5, strokeWidth: 2, stroke: 'var(--surface)', fill: 'var(--chart-200)' }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* 02 — Daily A/D pressure */}
        <ChartCard
          index="02 / 04"
          title="Daily A/D pressure"
          subtitle="Net advances each session: advances minus declines. Bars above zero show more stocks rose than fell."
          takeaway={takeaways.pressure}
          insight={pressureSummary}
          summary={pressureSummary}
          delay={110}
          className="w-[86vw] max-w-[420px] shrink-0 snap-center lg:col-span-5 lg:w-auto lg:max-w-none lg:shrink"
          legend={
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
              <LegendChip color="var(--up-fill)" label="More advances" line={false} />
              <LegendChip color="var(--down-fill)" label="More declines" line={false} />
            </div>
          }
          table={
            <DataTable
              columns={[
                { key: 'date', label: 'Session', value: (r) => fmtDate(r.date) },
                { key: 'adv', label: 'Advances', value: (r) => fmtInt(r.adv) },
                { key: 'dec', label: 'Declines', value: (r) => fmtInt(r.dec) },
                { key: 'unch', label: 'Unch.', value: (r) => fmtInt(r.unch) },
                { key: 'net', label: 'Net', value: (r) => fmtSigned(r.net, 0) },
              ]}
              rows={derived.withLines}
            />
          }
        >
          <div className="h-[254px] w-full sm:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={derived.withLines} margin={{ top: 8, right: 8, bottom: 2, left: -4 }}>
                <CartesianGrid vertical={false} stroke="var(--grid)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={fmtDateShort}
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={34}
                />
                <YAxis
                  domain={pressureDomain}
                  tickFormatter={(v) => fmtInt(v)}
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  width={54}
                />
                <ReferenceLine y={0} stroke="var(--line-strong)" strokeWidth={1} />
                <Tooltip
                  content={<PressureTooltip />}
                  cursor={{ fill: 'var(--surface-2)' }}
                  wrapperStyle={{ outline: 'none', zIndex: 5 }}
                />
                <Bar
                  dataKey="net"
                  name="Net advances"
                  radius={shortSeries ? [3, 3, 3, 3] : [2, 2, 2, 2]}
                  maxBarSize={shortSeries ? 34 : undefined}
                  isAnimationActive={false}
                >
                  {derived.withLines.map((row, i) => (
                    <Cell
                      key={`${row.date}-${i}`}
                      fill={
                        row.net === null
                          ? 'transparent'
                          : row.net > 0
                            ? 'var(--up-fill)'
                            : row.net < 0
                              ? 'var(--down-fill)'
                              : 'var(--flat-fill)'
                      }
                      fillOpacity={row.net === 0 ? 0.6 : 0.88}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* 03 — Cumulative A/D line */}
        <ChartCard
          index="03 / 04"
          title="Cumulative A/D line"
          subtitle="A running total of advances minus declines, started at zero on the first session of the window. A rising line means participation is broadening."
          takeaway={takeaways.adLine}
          insight={adLineSummary}
          summary={adLineSummary}
          delay={180}
          className="w-[86vw] max-w-[420px] shrink-0 snap-center lg:col-span-5 lg:w-auto lg:max-w-none lg:shrink"
          legend={<LegendChip color="var(--chart-50)" label="Cumulative net advances" />}
          table={
            <DataTable
              columns={[
                { key: 'date', label: 'Session', value: (r) => (r.isBase ? 'Window start' : fmtDate(r.date)) },
                { key: 'adLine', label: 'Cumulative A/D', value: (r) => fmtSigned(r.adLine, 0) },
                { key: 'net', label: 'Session net', value: (r) => (r.isBase ? '—' : fmtSigned(r.adv - r.dec, 0)) },
              ]}
              rows={derived.adLineRows}
            />
          }
        >
          <div className="h-[254px] w-full sm:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={derived.adLineRows}
                margin={{ top: 8, right: 8, bottom: 2, left: -2 }}
              >
                <defs>
                  <linearGradient id="adFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-50)" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="var(--chart-50)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--grid)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value, index) =>
                    derived.adLineRows[index]?.isBase ? 'Start' : fmtDateShort(value)
                  }
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={34}
                />
                <YAxis
                  domain={adDomain}
                  tickFormatter={(v) => fmtSigned(v, 0)}
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  width={58}
                />
                <ReferenceLine y={0} stroke="var(--line-strong)" strokeDasharray="2 4" />
                <Tooltip
                  content={<AdLineTooltip />}
                  cursor={{ stroke: 'var(--line-strong)', strokeWidth: 1 }}
                  wrapperStyle={{ outline: 'none', zIndex: 5 }}
                />
                <Area
                  type="monotone"
                  dataKey="adLine"
                  name="Cumulative A/D"
                  stroke="var(--chart-50)"
                  strokeWidth={2.5}
                  fill="url(#adFill)"
                  dot={dotLine}
                  activeDot={{ r: 4.5, strokeWidth: 2, stroke: 'var(--surface)', fill: 'var(--chart-50)' }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        {/* 04 — 52-week highs vs lows */}
        <ChartCard
          index="04 / 04"
          title="52-week highs vs lows"
          subtitle="New 52-week highs sit above the zero line, new lows below it. The line tracks net highs minus lows."
          takeaway={takeaways.highsLows}
          insight={highsLowsSummary}
          summary={highsLowsSummary}
          delay={250}
          className="w-[86vw] max-w-[420px] shrink-0 snap-center lg:col-span-7 lg:w-auto lg:max-w-none lg:shrink"
          legend={
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
              <LegendChip color="var(--up-fill)" label="52W highs" line={false} />
              <LegendChip color="var(--down-fill)" label="52W lows" line={false} />
              <LegendChip color="var(--chart-50)" label="Net H − L" />
            </div>
          }
          table={
            <DataTable
              columns={[
                { key: 'date', label: 'Session', value: (r) => fmtDate(r.date) },
                { key: 'highs', label: '52W highs', value: (r) => fmtInt(r.highs) },
                { key: 'lows', label: '52W lows', value: (r) => fmtInt(r.lows) },
                { key: 'hlNet', label: 'Net H − L', value: (r) => fmtSigned(r.hlNet, 0) },
              ]}
              rows={derived.withLines}
            />
          }
        >
          <div className="h-[254px] w-full sm:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={derived.withLines}
                margin={{ top: 8, right: 8, bottom: 2, left: -2 }}
                stackOffset="sign"
              >
                <CartesianGrid vertical={false} stroke="var(--grid)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={fmtDateShort}
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={34}
                />
                <YAxis
                  domain={hlDomain}
                  tickFormatter={(v) => fmtInt(Math.abs(v))}
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  width={46}
                />
                <ReferenceLine y={0} stroke="var(--line-strong)" strokeWidth={1} />
                <Tooltip
                  content={<HighsLowsTooltip />}
                  cursor={{ fill: 'var(--surface-2)' }}
                  wrapperStyle={{ outline: 'none', zIndex: 5 }}
                />
                <Bar
                  dataKey="highs"
                  name="52W highs"
                  stackId="hl"
                  fill="var(--up-fill)"
                  fillOpacity={0.82}
                  radius={[2, 2, 0, 0]}
                  maxBarSize={shortSeries ? 26 : undefined}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="negLows"
                  name="52W lows"
                  stackId="hl"
                  fill="var(--down-fill)"
                  fillOpacity={0.82}
                  radius={[0, 0, 2, 2]}
                  maxBarSize={shortSeries ? 26 : undefined}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="hlNet"
                  name="Net H − L"
                  stroke="var(--chart-50)"
                  strokeWidth={2.2}
                  dot={dotLine}
                  activeDot={{ r: 4.5, strokeWidth: 2, stroke: 'var(--surface)', fill: 'var(--chart-50)' }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-subtle">
        Window: {fmtDate(windowStart)} to {fmtDate(windowEnd)} · {fmtInt(n)} stored trading sessions.
        1W is six stored sessions (the latest five plus the baseline session five sessions earlier);
        1M, 3M, 6M and 1Y correspond to approximately 22, 66, 126 and 252 sessions. Short windows
        show a dot on every session. Hover, tap or drag across a chart for the exact session
        readings.
      </p>
    </section>
  )
}
