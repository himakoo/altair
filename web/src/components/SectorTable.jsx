import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronRight } from 'lucide-react'
import { clampPct, fmtDate, fmtInt, fmtPct, fmtSigned } from '../lib/format.js'
import {
  breadthTrend,
  sectorBreadthDelta1W,
  sectorChangeText,
} from '../lib/insights.js'
import { levelBarClass, levelTextClass } from '../lib/tone.js'
import {
  AdvanceDeclineCell,
  ChangePill,
  DEFAULT_SORT_KEY,
  HighLowCell,
  SECTOR_COLUMNS,
  SectorTrendBadge,
  ValueWithBar,
  directionLabel,
  sectorAriaSort,
} from './SectorBits.jsx'

function CompactPct({ label, fullLabel, value }) {
  const has = value !== null && value !== undefined && !Number.isNaN(value)
  return (
    <span className="block min-w-0">
      <span className="flex items-baseline justify-between gap-2">
        <span className="truncate text-[10.5px] font-medium leading-none text-muted">{label}</span>
        <span className={`num shrink-0 font-mono text-[11.5px] font-semibold leading-none ${levelTextClass(value)}`}>
          {has ? fmtPct(value, 1) : '—'}
        </span>
      </span>
      <span
        className="mt-1.5 block h-[4px] overflow-hidden rounded-full bg-chip"
        role="img"
        aria-label={has ? `${fullLabel}: ${fmtPct(value, 1)}` : `${fullLabel}: unavailable`}
      >
        {has ? (
          <span
            className={`block h-full rounded-full ${levelBarClass(value)}`}
            style={{ width: `${clampPct(value)}%` }}
          />
        ) : null}
      </span>
    </span>
  )
}

export default function SectorTable({
  sectors,
  sortKey,
  sortDir,
  onSort,
  onSortSelect,
  onToggleDir,
  onSelect,
  meta,
}) {
  const activeColumn =
    SECTOR_COLUMNS.find((c) => c.key === sortKey) ??
    SECTOR_COLUMNS.find((c) => c.key === DEFAULT_SORT_KEY)
  const dirText = directionLabel(activeColumn, sortDir)

  if (!sectors || sectors.length === 0) return null

  return (
    <div className="mt-5 overflow-hidden rounded-[26px] border border-line bg-surface shadow-[var(--shadow-soft)] sm:mt-6">
      <div className="flex flex-col gap-3 p-5 sm:p-6 sm:pb-5 xl:flex-row xl:items-end xl:justify-between xl:gap-8">
        <div className="max-w-[640px]">
          <p className="font-mono text-[10px] font-medium tracking-[0.08em] text-subtle">
            LEAGUE TABLE · {fmtInt(sectors.length)} SECTOR INDICES
          </p>
          <h3 className="mt-1.5 font-display text-[24px] font-bold leading-none tracking-[-0.03em] text-ink sm:text-[26px]">
            Sector league table
          </h3>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
            Ranked by three-month return by default. Choose a column heading — or the sort control
            on smaller screens — to reorder. Select any sector to open its full stock list.
          </p>
        </div>
        <p className="shrink-0 text-[11.5px] font-medium leading-none text-muted">
          Sorted by <span className="font-semibold text-ink">{activeColumn.label}</span>
          <span className="text-subtle"> · {dirText}</span>
        </p>
      </div>

      {/* Compact ranked rows: phones and tablets */}
      <div className="border-t border-line lg:hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface-2/60 px-4 py-3 sm:px-6">
          <label
            htmlFor="sector-sort-mobile"
            className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted"
          >
            Sort by
          </label>
          <div className="relative min-w-[136px] flex-1">
            <select
              id="sector-sort-mobile"
              value={activeColumn.key}
              onChange={(event) => onSortSelect(event.target.value)}
              className="h-11 w-full appearance-none rounded-xl border border-line bg-surface pl-3 pr-9 text-[13px] font-semibold text-ink"
            >
              {SECTOR_COLUMNS.map((column) => (
                <option key={column.key} value={column.key}>
                  {column.sortLabel}
                </option>
              ))}
            </select>
            <ChevronDown
              size={15}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
          </div>
          <button
            type="button"
            onClick={onToggleDir}
            aria-label={`Sorted ${sortDir === 'desc' ? 'descending' : 'ascending'}. Reverse direction.`}
            className="press inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-line bg-surface px-3 text-[12px] font-semibold text-ink hover:bg-surface-2"
          >
            {sortDir === 'desc' ? (
              <ArrowDown size={13} strokeWidth={2.6} aria-hidden="true" />
            ) : (
              <ArrowUp size={13} strokeWidth={2.6} aria-hidden="true" />
            )}
            {dirText}
          </button>
        </div>

        <ol className="divide-y divide-line">
          {sectors.map((sector, index) => {
            const approxText =
              sector.changeSource === 'constituents' ||
              sector.change1wSource === 'constituents' ||
              sector.change3mSource === 'constituents'
            const delta50 = sectorBreadthDelta1W(sector)
            const trend50 = breadthTrend(delta50)
            const oneWeekBreadth =
              delta50 === null
                ? 'not available'
                : `${fmtSigned(delta50, 1)} percentage points, ${trend50.label.toLowerCase()}`
            const aria = `${sector.name}, rank ${index + 1}. ${fmtInt(sector.count)} stocks. One-day change ${sectorChangeText(sector.change1d, sector.changeSource)}. One-week return ${sectorChangeText(sector.change1w, sector.change1wSource)}. Three-month return ${sectorChangeText(sector.change3m, sector.change3mSource)}. Advances ${fmtInt(sector.advances)}, declines ${fmtInt(sector.declines)}, unchanged ${fmtInt(sector.unchanged)}. ${sector.pct50 === null || sector.pct50 === undefined ? '' : `${fmtPct(sector.pct50, 1)} above 50-DMA. `}${sector.pct200 === null || sector.pct200 === undefined ? '' : `${fmtPct(sector.pct200, 1)} above 200-DMA. `}52-week highs ${fmtInt(sector.highs)}, lows ${fmtInt(sector.lows)}, net ${fmtSigned(sector.netHighLow, 0)}. One-week change in 50-DMA participation ${oneWeekBreadth}. Open details.`
            return (
              <li key={sector.key}>
                <button
                  type="button"
                  onClick={() => onSelect(sector.key)}
                  aria-label={aria}
                  className="press block w-full px-4 py-4 text-left hover:bg-surface-2 active:bg-surface-2 sm:px-6"
                >
                  <span className="flex items-start gap-2.5 sm:gap-3">
                    <span className="num mt-1 w-5 shrink-0 font-mono text-[10.5px] font-medium leading-none text-subtle">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block truncate font-display text-[18px] font-bold leading-[1.05] tracking-[-0.02em] text-ink">
                            {sector.name}
                          </span>
                          <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[11px] leading-none text-muted">
                            <span>{fmtInt(sector.count)} stocks</span>
                            <span className="text-subtle" aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                              1D <ChangePill sector={sector} kind="1d" size="sm" />
                            </span>
                            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                              1W <ChangePill sector={sector} kind="1w" size="sm" />
                            </span>
                          </span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1">
                          <ChangePill sector={sector} kind="3m" size="md" />
                          <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-subtle">
                            3M return
                          </span>
                        </span>
                      </span>

                      <span className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
                        <span className="block min-w-0">
                          <span className="mb-1.5 block text-[10.5px] font-medium leading-none text-muted">
                            Advance / Decline
                          </span>
                          <AdvanceDeclineCell sector={sector} compact />
                        </span>
                        <span className="block min-w-0 text-right">
                          <span className="mb-1.5 block text-[10.5px] font-medium leading-none text-muted">
                            52W Highs / Lows
                          </span>
                          <HighLowCell sector={sector} />
                        </span>
                        <CompactPct
                          label="Above 50-DMA"
                          fullLabel="Share above the 50-day average"
                          value={sector.pct50}
                        />
                        <CompactPct
                          label="Above 200-DMA"
                          fullLabel="Share above the 200-day average"
                          value={sector.pct200}
                        />
                      </span>

                      <span className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 text-[11px] leading-none text-muted">
                        <span className="font-medium">Δ 50-DMA · 1W</span>
                        <SectorTrendBadge sector={sector} size="sm" />
                      </span>

                      <span className="mt-3 flex items-center justify-between gap-2 text-[11px] leading-none text-muted">
                        <span className="min-w-0 truncate">
                          {sector.indexClose !== null && sector.indexClose !== undefined
                            ? `Index close ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(sector.indexClose)}`
                            : `${fmtInt(sector.configuredCount)} index constituents`}
                          {approxText ? ' · ≈ equal-weight average' : ''}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-cobalt">
                          Details
                          <ChevronRight size={13} strokeWidth={2.4} aria-hidden="true" />
                        </span>
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto border-t border-line scroll-slim lg:block">
        <table className="w-full min-w-[860px] border-collapse text-sm min-[1360px]:min-w-[1040px]">
          <caption className="sr-only">
            NSE sector league table with every sectoral index, ranked by three-month return by
            default: one-day change, one-week return, three-month return, advance/decline split,
            share of stocks above the 50-DMA, the one-week change in 50-DMA participation in
            percentage points, share above the 200-DMA, and 52-week highs and lows. Column headings
            sort the table.
          </caption>
          <thead>
            <tr className="bg-surface-2/70">
              {SECTOR_COLUMNS.map((column) => {
                const active = column.key === sortKey
                const alignRight = column.align === 'right'
                const cellPad =
                  column.key === 'name'
                    ? 'pl-5 pr-2 min-[1360px]:pl-7 min-[1360px]:pr-3'
                    : 'px-2 min-[1360px]:px-3.5'
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={sectorAriaSort(column.key, sortKey, sortDir)}
                    className={`whitespace-nowrap py-3.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] ${cellPad} ${
                      alignRight ? 'text-right' : 'text-left'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSort(column.key)}
                      title={`Sort by ${column.srLabel}`}
                      className={`group inline-flex items-center gap-1.5 rounded-sm align-middle transition-colors ${
                        alignRight ? 'flex-row-reverse' : ''
                      } ${active ? 'text-ink' : 'text-muted hover:text-ink'}`}
                    >
                      <span className="min-[1360px]:hidden">{column.shortLabel}</span>
                      <span className="hidden min-[1360px]:inline">{column.label}</span>
                      {active ? (
                        sortDir === 'asc' ? (
                          <ChevronDown
                            size={13}
                            strokeWidth={2.6}
                            className="rotate-180"
                            aria-hidden="true"
                          />
                        ) : (
                          <ChevronDown size={13} strokeWidth={2.6} aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown
                          size={12}
                          className="opacity-45 transition-opacity group-hover:opacity-90"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </th>
                )
              })}
              <th scope="col" className="w-12 py-3.5 pl-1 pr-5 min-[1360px]:pr-6">
                <span className="sr-only">Open sector details</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {sectors.map((sector, index) => (
              <tr
                key={sector.key}
                onClick={() => onSelect(sector.key)}
                className="cursor-pointer border-t border-line transition-colors hover:bg-surface-2/70"
              >
                <th scope="row" className="py-4 pl-5 pr-2 text-left font-normal min-[1360px]:pl-7 min-[1360px]:pr-3">
                  <span className="flex items-baseline gap-2.5">
                    <span className="num w-4 shrink-0 font-mono text-[10.5px] font-medium text-subtle">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="min-w-0">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          onSelect(sector.key)
                        }}
                        className="text-left font-display text-[15.5px] font-bold leading-tight tracking-[-0.015em] text-ink underline decoration-transparent underline-offset-4 transition-colors hover:decoration-cobalt"
                      >
                        {sector.name}
                      </button>
                      <span className="mt-1 block pl-[0px] text-[11px] font-normal leading-none text-muted">
                        {fmtInt(sector.count)} stocks
                        {sector.indexClose !== null && sector.indexClose !== undefined ? (
                          <span className="hidden min-[1360px]:inline">
                            {' · Index '}
                            {new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(sector.indexClose)}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </span>
                </th>
                <td className="px-2 py-4 text-right min-[1360px]:px-3.5">
                  <ChangePill sector={sector} kind="1d" />
                </td>
                <td className="px-2 py-4 text-right min-[1360px]:px-3.5">
                  <ChangePill sector={sector} kind="1w" />
                </td>
                <td className="px-2 py-4 text-right min-[1360px]:px-3.5">
                  <ChangePill sector={sector} kind="3m" />
                </td>
                <td className="px-2 py-4 min-[1360px]:px-3.5">
                  <AdvanceDeclineCell sector={sector} />
                </td>
                <td className="px-2 py-4 min-[1360px]:px-3.5">
                  <div className="flex justify-end">
                    <ValueWithBar
                      value={sector.pct50}
                      label="Share above the 50-day average"
                      colorVar="var(--chart-50)"
                    />
                  </div>
                </td>
                <td className="px-2 py-4 min-[1360px]:px-3.5">
                  <div className="flex justify-end">
                    <SectorTrendBadge sector={sector} size="sm" />
                  </div>
                </td>
                <td className="px-2 py-4 min-[1360px]:px-3.5">
                  <div className="flex justify-end">
                    <ValueWithBar
                      value={sector.pct200}
                      label="Share above the 200-day average"
                      colorVar="var(--chart-200)"
                    />
                  </div>
                </td>
                <td className="px-2 py-4 text-right min-[1360px]:px-3.5">
                  <HighLowCell sector={sector} />
                </td>
                <td className="py-4 pl-1 pr-5 text-right min-[1360px]:pr-6">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      onSelect(sector.key)
                    }}
                    aria-label={`Open all stocks in ${sector.name}`}
                    className="press inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-muted transition-colors hover:border-line-strong hover:text-ink"
                  >
                    <ChevronRight size={16} strokeWidth={2.4} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2 border-t border-line px-5 py-4 text-[11px] leading-[1.6] text-muted sm:px-6">
        <span>
          <span className="font-semibold text-ink">{activeColumn.label}</span> sort · {dirText} · ≈
          marks an equal-weight average of the sector’s member stocks when the official index close
          was unavailable · stock 1W and 3M returns use each stock’s adjusted close over the same
          window; — means the reading is unavailable (for example under three months of history).
        </span>
        <span>
          Sector 1W return = official NSE sector index change from {fmtDate(meta?.return1wBaseDate)}{' '}
          to {fmtDate(meta?.asOf)} (five stored sessions); 3M return = official index change from{' '}
          {fmtDate(meta?.return3mBaseDate)} to {fmtDate(meta?.asOf)}. Δ % &gt; 50-DMA (1W) compares
          the latest share of stocks above their 50-DMA with the session five stored sessions
          earlier: Δ ≥ +2.0 pp is Strengthening, Δ ≤ −2.0 pp is Weakening, otherwise Stable;
          sector history applies the current constituent lists across stored sessions. Hover or
          focus a column heading for its full name.
        </span>
      </div>
    </div>
  )
}
