import { ArrowDown, ArrowUp, Minus } from 'lucide-react'
import { clampPct, fmtInt, fmtPct, fmtSigned } from '../lib/format.js'
import {
  TREND_RULE_TEXT,
  breadthTrend,
  sectorBreadthDelta1W,
  sectorChangeText,
  sectorChangeTitle,
} from '../lib/insights.js'
import { changeTone, levelBarClass, levelTextClass, tone } from '../lib/tone.js'

export const SECTOR_COLUMNS = [
  {
    key: 'name',
    label: 'Sector',
    shortLabel: 'Sector',
    compactLabel: 'Sector',
    sortLabel: 'Sector',
    align: 'left',
    srLabel: 'sector name',
    sortValue: (s) => s.name,
  },
  {
    key: 'change1d',
    label: '1D Change',
    shortLabel: '1D',
    compactLabel: '1-day change',
    sortLabel: '1D Change',
    align: 'right',
    srLabel: '1-day change',
    sortValue: (s) => s.change1d,
  },
  {
    key: 'change1w',
    label: '1W Return',
    shortLabel: '1W',
    compactLabel: '1-week return',
    sortLabel: '1W Return',
    align: 'right',
    srLabel: '1-week return',
    sortValue: (s) => s.change1w,
  },
  {
    key: 'change3m',
    label: '3M Return',
    shortLabel: '3M',
    compactLabel: '3-month return',
    sortLabel: '3M Return',
    align: 'right',
    srLabel: '3-month return',
    sortValue: (s) => s.change3m,
  },
  {
    key: 'advances',
    label: 'Advance / Decline',
    shortLabel: 'A/D',
    compactLabel: 'Adv − Dec',
    sortLabel: 'Net Adv − Dec',
    align: 'left',
    srLabel: 'net advances (advances minus declines)',
    sortValue: (s) =>
      Number.isFinite(s.advances) && Number.isFinite(s.declines)
        ? s.advances - s.declines
        : null,
  },
  {
    key: 'pct50',
    label: '% Above 50-DMA',
    shortLabel: '% >50',
    compactLabel: 'Above 50-DMA',
    sortLabel: '% >50-DMA',
    align: 'right',
    srLabel: 'percent of stocks above 50-DMA',
    sortValue: (s) => s.pct50,
  },
  {
    key: 'deltaPct50_1w',
    label: 'Δ % > 50-DMA (1W)',
    shortLabel: 'Δ50 1W',
    compactLabel: 'Δ % > 50-DMA (1W)',
    sortLabel: 'Δ % > 50-DMA (1W)',
    align: 'right',
    srLabel: 'one-week change in percent of stocks above 50-DMA (percentage points)',
    sortValue: (s) => sectorBreadthDelta1W(s),
  },
  {
    key: 'pct200',
    label: '% Above 200-DMA',
    shortLabel: '% >200',
    compactLabel: 'Above 200-DMA',
    sortLabel: '% >200-DMA',
    align: 'right',
    srLabel: 'percent of stocks above 200-DMA',
    sortValue: (s) => s.pct200,
  },
  {
    key: 'highlow',
    label: '52W Highs / Lows',
    shortLabel: '52W H/L',
    compactLabel: 'Net 52W H − L',
    sortLabel: 'Net 52W H − L',
    align: 'right',
    srLabel: 'net 52-week highs minus lows',
    sortValue: (s) => s.netHighLow,
  },
]

export const DEFAULT_SORT_KEY = 'change3m'

export function sectorAriaSort(activeKey, sortKey, sortDir) {
  if (activeKey !== sortKey) return 'none'
  return sortDir === 'asc' ? 'ascending' : 'descending'
}

export function sortSectors(sectors, sortKey, sortDir) {
  const column =
    SECTOR_COLUMNS.find((c) => c.key === sortKey) ??
    SECTOR_COLUMNS.find((c) => c.key === DEFAULT_SORT_KEY)
  const list = [...(sectors ?? [])]
  list.sort((a, b) => {
    const va = column.sortValue(a)
    const vb = column.sortValue(b)
    // Missing readings sink to the bottom whichever direction is active.
    if (va === null || va === undefined) return vb === null || vb === undefined ? 0 : 1
    if (vb === null || vb === undefined) return -1
    let cmp
    if (typeof va === 'string') cmp = va.localeCompare(vb)
    else cmp = va - vb
    return sortDir === 'asc' ? cmp : -cmp
  })
  return list
}

export function directionLabel(column, sortDir) {
  if (column.key === 'name') return sortDir === 'asc' ? 'A → Z' : 'Z → A'
  return sortDir === 'desc' ? 'High → Low' : 'Low → High'
}

export function sectorChangeMeta(sector, kind) {
  let value
  let source
  if (kind === '1d') {
    value = sector.change1d
    source = sector.changeSource
  } else if (kind === '1w') {
    value = sector.change1w
    source = sector.change1wSource
  } else {
    value = sector.change3m
    source = sector.change3mSource
  }
  return { value, source, approx: source === 'constituents' }
}

/* --------------------------------- Pills ---------------------------------- */

export function ChangePill({ sector, kind = '1d', size = 'md' }) {
  const { value, source, approx } = sectorChangeMeta(sector, kind)
  const direction = changeTone(value)
  const styles = tone(direction)
  const Icon = value === null || value === undefined ? Minus : value > 0 ? ArrowUp : value < 0 ? ArrowDown : Minus
  const base =
    size === 'sm'
      ? 'gap-0.5 px-2 py-1 text-[11px]'
      : 'gap-1 px-2.5 py-1.5 text-[12px]'
  return (
    <span
      title={sectorChangeTitle(kind, source)}
      className={`inline-flex shrink-0 items-center justify-end whitespace-nowrap rounded-full font-mono font-semibold leading-none ${base} ${styles.bg} ${styles.text}`}
    >
      {approx ? (
        <span aria-label="approximate">≈</span>
      ) : (
        <Icon size={kind === '1d' ? 11 : 12} strokeWidth={2.6} aria-hidden="true" />
      )}
      {value === null || value === undefined ? '—' : fmtSigned(value, 2, '%')}
    </span>
  )
}

/** Δ % > 50-DMA over five stored sessions, with arrow + signed pp + status word. */
export function SectorTrendBadge({ sector, size = 'sm' }) {
  const delta = sectorBreadthDelta1W(sector)
  const trend = breadthTrend(delta)
  const styles = tone(trend.tone)
  const missing = delta === null || delta === undefined
  const rounded = missing ? null : Number(delta.toFixed(1))
  const Icon = missing || rounded === 0 ? Minus : rounded > 0 ? ArrowUp : ArrowDown
  const base =
    size === 'sm' ? 'px-2 py-1 text-[10.5px]' : 'px-2.5 py-1.5 text-[11px]'
  const title = missing
    ? `Change in the share of stocks above their 50-DMA over five stored sessions is unavailable (fewer than six stored sector sessions or a missing reading). ${TREND_RULE_TEXT}`
    : `Change in the share of stocks above their 50-DMA over five stored sessions (percentage points). ${TREND_RULE_TEXT}`
  return (
    <span
      title={title}
      className={`inline-flex max-w-full flex-wrap items-center gap-x-1 gap-y-0.5 rounded-full font-semibold leading-none ${base} ${styles.bg} ${styles.text}`}
    >
      <span className="inline-flex items-center gap-1 whitespace-nowrap font-mono">
        <Icon size={11} strokeWidth={2.6} aria-hidden="true" />
        {missing ? '—' : `${fmtSigned(rounded, 1)} pp`}
      </span>
      {missing ? null : (
        <span className="whitespace-nowrap font-sans text-[10px] font-semibold opacity-90">
          · {trend.label}
        </span>
      )}
    </span>
  )
}

export function ValueWithBar({ value, label, colorVar, align = 'right' }) {
  const has = value !== null && value !== undefined && !Number.isNaN(value)
  return (
    <div className={`flex flex-col gap-1.5 ${align === 'right' ? 'items-end' : 'items-start'}`}>
      <span className={`num font-mono text-[12.5px] font-semibold leading-none ${levelTextClass(value)}`}>
        {has ? fmtPct(value, 1) : '—'}
      </span>
      <span
        className="block h-[4px] w-[58px] overflow-hidden rounded-full bg-chip"
        role="img"
        aria-label={has ? `${label}: ${fmtPct(value, 1)}` : `${label}: unavailable`}
      >
        {has ? (
          <span
            className={`block h-full rounded-full ${levelBarClass(value)}`}
            style={{ width: `${clampPct(value)}%` }}
          />
        ) : null}
      </span>
    </div>
  )
}

export function AdvanceDeclineCell({ sector, compact = false }) {
  const complete = [sector.advances, sector.declines, sector.unchanged].every(
    (v) => typeof v === 'number' && Number.isFinite(v),
  )
  if (!complete) {
    return (
      <div className={`flex flex-col gap-1.5 ${compact ? '' : 'min-w-[116px] items-start'}`}>
        <span className="font-mono text-[12px] font-semibold leading-none text-muted">—</span>
        <span className="block h-[4px] w-full min-w-[72px] rounded-full bg-chip" aria-hidden="true" />
        <span className="sr-only">Advance / decline split unavailable</span>
      </div>
    )
  }
  const adv = Math.max(0, sector.advances)
  const dec = Math.max(0, sector.declines)
  const unch = Math.max(0, sector.unchanged)
  const total = Math.max(1, adv + dec + unch)
  const advW = (100 * adv) / total
  const unchW = (100 * unch) / total
  const decW = Math.max(0, 100 - advW - unchW)
  const net = adv - dec
  return (
    <div
      className={`flex flex-col gap-1.5 ${compact ? '' : 'min-w-[116px] items-start'}`}
      title={`${fmtInt(adv)} advancing, ${fmtInt(dec)} declining, ${fmtInt(unch)} unchanged`}
    >
      <div className="flex items-baseline gap-1.5 font-mono text-[12px] font-semibold leading-none">
        <span className="text-up">{fmtInt(adv)}</span>
        <span className="text-subtle">/</span>
        <span className="text-down">{fmtInt(dec)}</span>
        {!compact && unch > 0 ? (
          <span className="text-[10.5px] font-medium text-subtle">· {fmtInt(unch)} flat</span>
        ) : null}
      </div>
      <span
        className="flex h-[4px] w-full min-w-[72px] overflow-hidden rounded-full bg-chip"
        role="img"
        aria-label={`${fmtInt(adv)} advancing, ${fmtInt(dec)} declining, ${fmtInt(unch)} unchanged. Net ${fmtSigned(net, 0)}.`}
      >
        <span className="block h-full bg-up-fill" style={{ width: `${advW}%` }} />
        {unch > 0 ? (
          <span className="block h-full bg-[var(--flat-fill)] opacity-55" style={{ width: `${unchW}%` }} />
        ) : null}
        <span className="block h-full bg-down-fill" style={{ width: `${decW}%` }} />
      </span>
    </div>
  )
}

/* ------------------------------ Stock marks ------------------------------- */

export function StockMarks({ stock }) {
  const marks = [
    { key: 'above50', label: '>50', active: Boolean(stock.above50), tone: 'up', name: 'Above 50-DMA' },
    { key: 'above200', label: '>200', active: Boolean(stock.above200), tone: 'up', name: 'Above 200-DMA' },
    { key: 'high52', label: '52H', active: Boolean(stock.high52), tone: 'up', name: '52-week high' },
    { key: 'low52', label: '52L', active: Boolean(stock.low52), tone: 'down', name: '52-week low' },
  ]
  const activeClasses = {
    up: 'border-up-fill/35 bg-up-soft text-up',
    down: 'border-down-fill/35 bg-down-soft text-down',
  }
  return (
    <>
      <span className="inline-flex flex-wrap items-center gap-1" aria-hidden="true">
        {marks.map((mark) => (
          <span
            key={mark.key}
            title={`${mark.name}: ${mark.active ? 'yes' : 'no'}`}
            className={`inline-flex h-[18px] min-w-[29px] items-center justify-center rounded-[5px] border px-1 font-mono text-[9px] font-bold leading-none ${
              mark.active
                ? `border-solid ${activeClasses[mark.tone]}`
                : 'border-dashed border-line bg-transparent text-subtle'
            }`}
          >
            {mark.label}
          </span>
        ))}
      </span>
      <span className="sr-only">
        {marks.map((mark) => `${mark.name}: ${mark.active ? 'yes' : 'no'}`).join('; ')}.
      </span>
    </>
  )
}

export function HighLowCell({ sector }) {
  const complete = [sector.highs, sector.lows, sector.netHighLow].every(
    (v) => typeof v === 'number' && Number.isFinite(v),
  )
  if (!complete) {
    return (
      <div className="flex flex-col items-end gap-1.5">
        <span className="font-mono text-[12px] font-semibold leading-none text-muted">—</span>
        <span className="font-mono text-[10.5px] font-medium leading-none text-muted">net —</span>
        <span className="sr-only">52-week highs and lows unavailable</span>
      </div>
    )
  }
  return (
    <div
      className="flex flex-col items-end gap-1.5"
      title={`52-week highs ${fmtInt(sector.highs)}, lows ${fmtInt(sector.lows)}, net ${fmtSigned(sector.netHighLow, 0)}`}
    >
      <div className="flex items-baseline gap-1.5 font-mono text-[12px] font-semibold leading-none">
        <span className="text-up">{fmtInt(sector.highs)}</span>
        <span className="text-subtle">/</span>
        <span className="text-down">{fmtInt(sector.lows)}</span>
      </div>
      <span
        className={`num font-mono text-[10.5px] font-medium leading-none ${
          sector.netHighLow > 0 ? 'text-up' : sector.netHighLow < 0 ? 'text-down' : 'text-muted'
        }`}
      >
        net {fmtSigned(sector.netHighLow, 0)}
      </span>
    </div>
  )
}
