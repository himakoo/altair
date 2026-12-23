import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronRight, RotateCcw, Search, SearchX, X } from 'lucide-react'
import { fmtDate, fmtInt, fmtNum, fmtSigned } from '../lib/format.js'
import {
  DEFAULT_WINDOW,
  SCREENER_PAGE_SIZE,
  WINDOWS,
  buildUniverse,
  rankByWindow,
  sectorShortName,
  summariseRanks,
  windowDef,
} from '../lib/screener.js'
import { changeTextClass } from '../lib/tone.js'
import SectorDetail from './SectorDetail.jsx'
import { StockMarks } from './SectorBits.jsx'

// One grid template shared by the header strip and every row. Columns are
// added at md (sector, close, 1D, chevron) and lg (trend marks).
const ROW_GRID =
  'grid-cols-[26px_minmax(0,1fr)_minmax(74px,auto)] gap-x-2.5 ' +
  'md:grid-cols-[32px_minmax(0,1fr)_minmax(88px,0.7fr)_78px_70px_minmax(122px,156px)_14px] md:gap-x-3 ' +
  'lg:grid-cols-[34px_minmax(0,1.45fr)_minmax(0,0.68fr)_84px_72px_minmax(140px,170px)_134px_14px]'

function closeText(value) {
  return typeof value === 'number' && Number.isFinite(value) ? `₹${fmtNum(value, 2)}` : '—'
}

function plural(count, one, many) {
  return count === 1 ? one : many
}

export default function Screener({ sectors, meta, screener, screenerError, loadScreener }) {
  const sectorList = useMemo(() => (Array.isArray(sectors) ? sectors : []), [sectors])
  const universe = useMemo(
    () => buildUniverse(sectorList, screener?.stocks ?? null),
    [sectorList, screener],
  )
  const industries = useMemo(() => {
    if (Array.isArray(screener?.industries) && screener.industries.length > 0) {
      return screener.industries
    }
    const set = new Set(universe.map((stock) => stock.industryLabel))
    const list = Array.from(set).filter((name) => name !== 'Other / Unclassified').sort()
    if (set.has('Other / Unclassified')) list.push('Other / Unclassified')
    return list
  }, [screener, universe])

  useEffect(() => {
    if (!screener && loadScreener) loadScreener()
  }, [screener, loadScreener])

  const [windowKey, setWindowKey] = useState(DEFAULT_WINDOW)
  const [query, setQuery] = useState('')
  const [sectorFilter, setSectorFilter] = useState('all')
  const [visibleCount, setVisibleCount] = useState(SCREENER_PAGE_SIZE)
  const [selected, setSelected] = useState(null)

  const searchRef = useRef(null)
  const doneRef = useRef(null)
  const completeFocus = useRef(false)
  const tabRefs = useRef({})

  const win = windowDef(windowKey)
  const { ranked, missing } = useMemo(() => rankByWindow(universe, win.field), [universe, win.field])
  const summary = useMemo(() => summariseRanks(ranked), [ranked])
  const top = ranked[0] ?? null
  const maxAbs = useMemo(
    () => Math.max(1, ...ranked.map((stock) => Math.abs(stock.value))),
    [ranked],
  )

  const trimmed = query.trim().toLowerCase()
  const isFiltered = trimmed.length > 0 || sectorFilter !== 'all'

  const filtered = useMemo(() => {
    if (!trimmed && sectorFilter === 'all') return ranked
    return ranked.filter((stock) => {
      if (sectorFilter !== 'all' && stock.industryLabel !== sectorFilter) return false
      if (!trimmed) return true
      return (
        stock.symbol.toLowerCase().includes(trimmed) ||
        (stock.name || '').toLowerCase().includes(trimmed)
      )
    })
  }, [ranked, trimmed, sectorFilter])

  const shown = filtered.slice(0, visibleCount)
  const isComplete = filtered.length > 0 && visibleCount >= filtered.length

  /* Move focus to the completion note when "Show more" reveals the last rows. */
  useEffect(() => {
    if (isComplete && completeFocus.current) {
      completeFocus.current = false
      doneRef.current?.focus({ preventScroll: true })
    }
  }, [isComplete])

  const resetPaging = () => {
    completeFocus.current = false
    setVisibleCount(SCREENER_PAGE_SIZE)
  }

  const changeWindow = (key) => {
    if (key === windowKey) return
    setWindowKey(key)
    resetPaging()
  }

  const onTabKeyDown = (event) => {
    const index = WINDOWS.findIndex((w) => w.key === windowKey)
    let nextIndex = null
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % WINDOWS.length
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + WINDOWS.length) % WINDOWS.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = WINDOWS.length - 1
    if (nextIndex === null) return
    event.preventDefault()
    const nextKey = WINDOWS[nextIndex].key
    changeWindow(nextKey)
    tabRefs.current[nextKey]?.focus()
  }

  const onQueryChange = (event) => {
    setQuery(event.target.value)
    resetPaging()
  }

  const clearQuery = () => {
    setQuery('')
    resetPaging()
    searchRef.current?.focus()
  }

  const onSectorChange = (event) => {
    setSectorFilter(event.target.value)
    resetPaging()
  }

  const clearFilters = () => {
    setQuery('')
    setSectorFilter('all')
    resetPaging()
    searchRef.current?.focus()
  }

  const showMore = () => {
    const next = Math.min(filtered.length, visibleCount + SCREENER_PAGE_SIZE)
    completeFocus.current = next >= filtered.length
    setVisibleCount(next)
  }

  const openStock = (stock) => {
    const sectorKey = stock.sectorKeys[0] ?? null
    if (!sectorKey) return
    setSelected({ sectorKey, symbol: stock.symbol })
  }

  const selectedSector = selected
    ? sectorList.find((sector) => sector.key === selected.sectorKey) ?? null
    : null

  const baseDate = meta?.[win.baseKey]
  const asOf = meta?.asOf

  if (!screener) {
    return (
      <>
        <section
          id="screener"
          className="relative overflow-hidden bg-panel-strong text-on-strong"
          aria-labelledby="screener-title"
        >
          <div className="led-field pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="shell relative pb-4 pt-5 sm:pb-8 sm:pt-9">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-on-strong-muted">
              Screener · All NSE equities
            </p>
            <h1
              id="screener-title"
              className="mt-2 font-display text-[clamp(36px,9vw,58px)] font-bold leading-[0.92] tracking-[-0.04em] text-on-strong"
            >
              Top gainers.
            </h1>
          </div>
        </section>
        <div className="shell pb-4 pt-5 sm:pt-8">
          <div
            role="status"
            aria-busy={!screenerError}
            className="rounded-[20px] border border-line bg-surface px-4 py-5 text-[13px] leading-relaxed text-muted shadow-[var(--shadow-soft)]"
          >
            {screenerError ? (
              <>
                <p>Couldn’t load the full NSE stock list ({screenerError}).</p>
                <button
                  type="button"
                  onClick={() => loadScreener?.()}
                  className="press mt-3 inline-flex h-11 items-center rounded-full border border-line bg-surface px-5 text-[12.5px] font-semibold text-ink hover:bg-surface-2"
                >
                  Try again
                </button>
              </>
            ) : (
              <p>Loading all NSE stocks…</p>
            )}
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <section
        id="screener"
        className="relative overflow-hidden bg-panel-strong text-on-strong"
        aria-labelledby="screener-title"
      >
        <div className="led-field pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="shell relative pb-4 pt-5 sm:pb-8 sm:pt-9">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-on-strong-muted">
            Screener · All NSE equities
          </p>
          <div className="mt-2 flex flex-col gap-4 sm:mt-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="min-w-0">
              <h1
                id="screener-title"
                className="font-display text-[clamp(36px,9vw,58px)] font-bold leading-[0.92] tracking-[-0.04em] text-on-strong"
              >
                Top gainers.
              </h1>
              <p className="mt-2.5 max-w-[56ch] text-[12.5px] leading-relaxed text-on-strong-muted sm:mt-3 sm:text-[13px]">
                Top gainers across every NSE EQ-series stock by price return over 1, 3 and 6
                months, with official NSE industry labels.
              </p>
            </div>
            <dl className="grid shrink-0 grid-cols-3 gap-x-5 gap-y-1 sm:gap-x-7">
              <div>
                <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.09em] text-on-strong-muted">
                  Stocks
                </dt>
                <dd className="num mt-1.5 font-mono text-[13px] font-semibold leading-none text-on-strong sm:mt-2">
                  {fmtInt(universe.length)}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.09em] text-on-strong-muted">
                  Sectors
                </dt>
                <dd className="num mt-1.5 font-mono text-[13px] font-semibold leading-none text-on-strong sm:mt-2">
                  {fmtInt(sectorList.length)}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9.5px] font-medium uppercase tracking-[0.09em] text-on-strong-muted">
                  <span className="sm:hidden">Session</span>
                  <span className="hidden sm:inline">Session close</span>
                </dt>
                <dd className="mt-1.5 whitespace-nowrap font-mono text-[12px] font-semibold leading-none text-on-strong sm:mt-2">
                  <time dateTime={asOf || undefined}>{fmtDate(asOf)}</time>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <div className="shell pb-4 pt-5 sm:pt-8">
        {/* Return window */}
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
          <div
            role="tablist"
            aria-label="Return window"
            className="scroll-slim inline-flex w-full max-w-full overflow-x-auto rounded-full border border-line bg-surface p-1 shadow-[var(--shadow-soft)] sm:w-auto sm:self-start lg:self-auto"
          >
            {WINDOWS.map((item) => {
              const active = item.key === windowKey
              return (
                <button
                  key={item.key}
                  ref={(node) => {
                    tabRefs.current[item.key] = node
                  }}
                  type="button"
                  role="tab"
                  id={`screener-tab-${item.key}`}
                  aria-selected={active}
                  aria-controls="screener-panel"
                  tabIndex={active ? 0 : -1}
                  onClick={() => changeWindow(item.key)}
                  onKeyDown={onTabKeyDown}
                  className={`press inline-flex h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[12.5px] font-semibold leading-none sm:h-10 sm:flex-none sm:px-4 ${
                    active
                      ? 'bg-cobalt text-white dark:bg-[#2140ff]'
                      : 'text-muted hover:bg-surface-2 hover:text-ink'
                  }`}
                >
                  <span className="num font-mono text-[12px] font-bold">{item.months}</span>
                  <span>{item.unit}</span>
                </button>
              )
            })}
          </div>

          <p className="text-[11.5px] leading-relaxed text-muted">
            <span className="font-medium text-ink">Base session</span>{' '}
            <time
              dateTime={baseDate || undefined}
              className="num font-mono text-[11px] font-medium text-ink"
            >
              {fmtDate(baseDate)}
            </time>
            <span className="mx-1 text-subtle" aria-hidden="true">
              →
            </span>
            <time dateTime={asOf || undefined} className="num font-mono text-[11px] font-medium text-ink">
              {fmtDate(asOf)}
            </time>
            <span className="block sm:inline">
              <span className="mx-1.5 hidden text-subtle sm:inline" aria-hidden="true">
                ·
              </span>
              close-to-close, split/bonus adjusted
            </span>
          </p>
        </div>

        <div
          id="screener-panel"
          role="tabpanel"
          aria-labelledby={`screener-tab-${win.key}`}
          className="mt-3.5 sm:mt-5"
        >
          {/* Factual takeaway for the selected window */}
          <div className="rounded-[20px] border border-line bg-surface px-4 py-3 text-[12.5px] leading-[1.65] text-muted shadow-[var(--shadow-soft)] sm:px-5 sm:py-4">
            {top ? (
              <p>
                <span className="font-mono text-[12px] font-bold text-ink">{top.symbol}</span>{' '}
                {top.value > 0 ? 'leads' : 'tops'} the {win.label} ranking at{' '}
                <span className={`num font-mono font-bold ${changeTextClass(top.value)}`}>
                  {fmtSigned(top.value, 2, '%')}
                </span>
                . <span className="num font-mono font-semibold text-ink">{fmtInt(summary.up)}</span>{' '}
                of <span className="num font-mono font-semibold text-ink">{fmtInt(summary.total)}</span>{' '}
                rose
                {summary.down > 0 ? (
                  <>
                    {' '}
                    and{' '}
                    <span className="num font-mono font-semibold text-ink">
                      {fmtInt(summary.down)}
                    </span>{' '}
                    fell
                  </>
                ) : null}
                {summary.flat > 0 ? (
                  <>
                    {' '}
                    (<span className="num font-mono font-semibold text-ink">{fmtInt(summary.flat)}</span>{' '}
                    unchanged)
                  </>
                ) : null}
                ; median return{' '}
                <span
                  className={`num font-mono font-semibold ${
                    summary.median > 0
                      ? 'text-up'
                      : summary.median < 0
                        ? 'text-down'
                        : 'text-ink'
                  }`}
                >
                  {fmtSigned(summary.median, 2, '%')}
                </span>
                .
              </p>
            ) : (
              <p>The current data has no {win.label} stock returns to rank.</p>
            )}
          </div>

          {/* Search + sector filter */}
          <div className="mt-3 flex flex-col gap-2 sm:mt-4 sm:flex-row sm:items-center sm:gap-2.5">
            <label className="relative block flex-1">
              <span className="sr-only">Search stocks by symbol or company</span>
              <Search
                size={15}
                strokeWidth={2.2}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle"
                aria-hidden="true"
              />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={onQueryChange}
                placeholder="Search symbol or company"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="search"
                className="h-11 w-full rounded-full border border-line bg-surface pl-10 pr-11 text-[13px] text-ink shadow-[var(--shadow-soft)] placeholder:text-subtle focus:border-cobalt-line"
              />
              {query ? (
                <button
                  type="button"
                  onClick={clearQuery}
                  aria-label="Clear search"
                  className="press absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
                >
                  <X size={15} strokeWidth={2.2} aria-hidden="true" />
                </button>
              ) : null}
            </label>

            <label className="relative block sm:w-[248px]">
              <span className="sr-only">Filter by sector or industry</span>
              <select
                value={sectorFilter}
                onChange={onSectorChange}
                className="h-11 w-full appearance-none rounded-full border border-line bg-surface pl-4 pr-9 text-[12.5px] font-medium text-ink shadow-[var(--shadow-soft)]"
              >
                <option value="all">All sectors</option>
                {industries.map((industry) => (
                  <option key={industry} value={industry}>
                    {industry}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={15}
                strokeWidth={2.2}
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-subtle"
                aria-hidden="true"
              />
            </label>
          </div>

          {/* Result count */}
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[11.5px] leading-none text-muted">
            <p aria-live="polite">
              Showing{' '}
              <span className="num font-mono font-semibold text-ink">{fmtInt(shown.length)}</span> of{' '}
              <span className="num font-mono font-semibold text-ink">{fmtInt(filtered.length)}</span>{' '}
              {isFiltered
                ? plural(filtered.length, 'matching stock', 'matching stocks')
                : plural(filtered.length, 'ranked stock', 'ranked stocks')}
              <span className="text-subtle"> · {win.short} return</span>
            </p>
            {missing > 0 ? (
              <p>
                <span className="num font-mono font-semibold text-ink">{fmtInt(missing)}</span>{' '}
                {plural(missing, 'stock lacks', 'stocks lack')} {win.short} history and{' '}
                {plural(missing, 'is', 'are')} not ranked
              </p>
            ) : null}
          </div>

          {filtered.length > 0 ? (
            <>
              <div className="mt-2 overflow-hidden rounded-[24px] border border-line bg-surface shadow-[var(--shadow-soft)] sm:mt-3">
                <div
                  aria-hidden="true"
                  className={`hidden ${ROW_GRID} items-center border-b border-line bg-surface-2/70 px-3 py-3 font-mono text-[9.5px] font-medium uppercase tracking-[0.08em] text-subtle sm:px-4 md:grid`}
                >
                  <span className="text-right">#</span>
                  <span>Stock</span>
                  <span>Sector</span>
                  <span className="text-right">Close</span>
                  <span className="text-right">1D</span>
                  <span className="text-right">{win.short} return</span>
                  <span className="hidden lg:block">Trend</span>
                  <span />
                </div>

                <ol className="divide-y divide-line" aria-label={`Stocks ranked by ${win.label} return`}>
                  {shown.map((stock) => {
                    const dayClass = changeTextClass(stock.changePct)
                    const valueClass = changeTextClass(stock.value)
                    const barWidth = Math.max(
                      3,
                      Math.min(100, (Math.abs(stock.value) / maxAbs) * 100),
                    )
                    const barTone =
                      stock.value > 0
                        ? 'bg-up-fill'
                        : stock.value < 0
                          ? 'bg-down-fill'
                          : 'bg-flat-fill'
                    const clickable = stock.sectorKeys.length > 0
                    const detailKey = stock.sectorKey
                    const detailSector = sectorList.find((sector) => sector.key === detailKey)
                    const detailName = detailSector?.name || stock.sectorName
                    const sectorLabel = sectorShortName(stock.industryLabel)
                    const dayText =
                      typeof stock.changePct === 'number' && Number.isFinite(stock.changePct)
                        ? fmtSigned(stock.changePct, 2, '%')
                        : 'not available'
                    const sectorText = detailName
                      ? `${detailName}${stock.sectorNames.length > 1 ? ` (${stock.industryLabel})` : ''}`
                      : stock.industryLabel
                    const aria = `Rank ${fmtInt(stock.rank)} of ${fmtInt(summary.total)}: ${stock.symbol}, ${
                      stock.name || 'company name unavailable'
                    }. ${sectorText}. ${win.label} return ${fmtSigned(
                      stock.value,
                      2,
                      '%',
                    )}, close ${closeText(stock.close)}, one-day change ${dayText}. ${
                      clickable ? `Open ${detailName} details.` : `NSE industry ${stock.industryLabel}.`
                    }`

                    return (
                      <li key={stock.symbol}>
                        <button
                          type="button"
                          disabled={!clickable}
                          onClick={() => openStock(stock)}
                          aria-label={aria}
                          className={`grid w-full ${ROW_GRID} items-center px-3 py-3 text-left sm:px-4 lg:py-3.5 ${
                            clickable
                              ? 'group/row press hover:bg-surface-2 active:bg-surface-2 focus-visible:-outline-offset-2'
                              : 'cursor-default'
                          }`}
                        >
                          <span className="flex items-center justify-start" aria-hidden="true">
                            {stock.rank <= 3 ? (
                              <span className="num inline-flex h-6 w-6 items-center justify-center rounded-[7px] bg-cobalt font-mono text-[11px] font-bold leading-none text-white dark:bg-[#2140ff]">
                                {stock.rank}
                              </span>
                            ) : (
                              <span className="num font-mono text-[11.5px] font-medium leading-none text-subtle">
                                {String(stock.rank).padStart(2, '0')}
                              </span>
                            )}
                          </span>

                          <span className="min-w-0" aria-hidden="true">
                            <span
                              className="block truncate font-mono text-[12.5px] font-bold leading-none tracking-[-0.01em] text-ink"
                              title={stock.symbol}
                            >
                              {stock.symbol}
                            </span>
                            <span
                              className="mt-1.5 block truncate text-[11.5px] leading-tight text-muted"
                              title={stock.name || stock.symbol}
                            >
                              {stock.name || '—'}
                            </span>
                            <span className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-[10px] leading-none text-subtle md:hidden">
                              <span className="font-sans text-[10.5px] font-medium text-muted">
                                {sectorLabel}
                              </span>
                              <span>·</span>
                              <span>{closeText(stock.close)}</span>
                              <span>·</span>
                              <span className={`font-semibold ${dayClass}`}>
                                {fmtSigned(stock.changePct, 2, '%')}
                              </span>
                            </span>
                          </span>

                          <span className="hidden min-w-0 md:block" aria-hidden="true">
                            <span
                              className="inline-flex max-w-full items-center rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[10.5px] font-medium leading-none text-muted"
                              title={
                                stock.sectorNames.length > 0
                                  ? `${stock.industryLabel} · ${stock.sectorNames.join(' · ')}`
                                  : stock.industryLabel
                              }
                            >
                              <span className="truncate">{sectorLabel}</span>
                            </span>
                          </span>

                          <span
                            className="num hidden text-right font-mono text-[12px] font-medium leading-none text-ink-2 md:block"
                            aria-hidden="true"
                          >
                            {closeText(stock.close)}
                          </span>

                          <span
                            className={`num hidden text-right font-mono text-[12px] font-semibold leading-none md:block ${dayClass}`}
                            aria-hidden="true"
                          >
                            {fmtSigned(stock.changePct, 2, '%')}
                          </span>

                          <span className="flex flex-col items-end gap-1.5" aria-hidden="true">
                            <span
                              className={`num font-mono text-[13.5px] font-bold leading-none ${valueClass}`}
                            >
                              {fmtSigned(stock.value, 2, '%')}
                            </span>
                            <span className="hidden h-[5px] w-full justify-end overflow-hidden rounded-full bg-chip md:flex">
                              <span
                                className={`block h-full rounded-full ${barTone}`}
                                style={{ width: `${barWidth}%` }}
                              />
                            </span>
                          </span>

                          <span className="hidden lg:block" aria-hidden="true">
                            <StockMarks stock={stock} />
                          </span>

                          {clickable ? (
                            <ChevronRight
                              size={15}
                              strokeWidth={2.2}
                              className="hidden text-subtle transition-transform group-hover/row:translate-x-0.5 group-hover/row:text-cobalt md:block"
                              aria-hidden="true"
                            />
                          ) : (
                            <span className="hidden md:block" aria-hidden="true" />
                          )}
                        </button>
                      </li>
                    )
                  })}
                </ol>
              </div>

              <div className="mt-5 flex flex-col items-center gap-2">
                {!isComplete ? (
                  <>
                    <button
                      type="button"
                      onClick={showMore}
                      className="press inline-flex h-12 items-center justify-center gap-2 rounded-full border border-line bg-surface px-7 text-[13px] font-semibold text-ink shadow-[var(--shadow-soft)] hover:border-line-strong hover:bg-surface-2"
                    >
                      Show {Math.min(SCREENER_PAGE_SIZE, filtered.length - visibleCount)} more
                      <ChevronDown size={15} strokeWidth={2.4} aria-hidden="true" />
                    </button>
                    <p className="text-[11px] text-subtle">
                      Showing top {fmtInt(shown.length)} of {fmtInt(filtered.length)} by {win.short}{' '}
                      return
                    </p>
                  </>
                ) : (
                  <p
                    ref={doneRef}
                    tabIndex={-1}
                    role="status"
                    className="rounded-full border border-line bg-surface-2 px-5 py-2.5 text-[11.5px] font-medium text-muted focus-visible:outline-2 focus-visible:outline-cobalt"
                  >
                    All {fmtInt(filtered.length)}{' '}
                    {isFiltered
                      ? plural(filtered.length, 'matching stock', 'matching stocks')
                      : plural(filtered.length, 'ranked stock', 'ranked stocks')}{' '}
                    shown
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="mt-3 flex flex-col items-center rounded-[24px] border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
              <span
                className="flex h-11 w-11 items-center justify-center rounded-full bg-chip text-muted"
                aria-hidden="true"
              >
                <SearchX size={18} strokeWidth={2} />
              </span>
              <h2 className="mt-4 font-display text-[22px] font-bold leading-none tracking-[-0.025em] text-ink">
                No stocks match
              </h2>
              <p className="mt-2.5 max-w-[40ch] text-[12.5px] leading-relaxed text-muted">
                {ranked.length === 0
                  ? `No tracked stocks have a ${win.label} return in the current data. Missing readings are not estimated.`
                  : 'Try another symbol, company name or sector, or clear the filters to see the full ranking.'}
              </p>
              {isFiltered ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="press mt-4 inline-flex h-11 items-center gap-2 rounded-full border border-line bg-surface px-5 text-[12.5px] font-semibold text-ink hover:border-line-strong hover:bg-surface-2"
                >
                  <RotateCcw size={14} strokeWidth={2.2} aria-hidden="true" />
                  Clear filters
                </button>
              ) : null}
            </div>
          )}

          <p className="mt-6 max-w-[92ch] text-[11px] leading-relaxed text-subtle">
            Rankings cover all {fmtInt(universe.length)} NSE EQ-series stocks (data/screener.json).
            Sector labels use NSE’s official industry tags where published (Nifty Total Market,
            Nifty Microcap 250 and sectoral index lists); stocks without a tag are grouped as
            Other / Unclassified. Sector sheets open for members of Altair’s{' '}
            {fmtInt(sectorList.length)} tracked NSE sectoral indices. {win.label.charAt(0).toUpperCase() + win.label.slice(1)}{' '}
            return compares the latest close with the close on the base session,{' '}
            {fmtDate(baseDate)} — the last trading day on or before the same calendar date{' '}
            {win.months} {plural(win.months, 'month', 'months')} earlier — adjusted for splits and
            bonuses. Stocks without a reading for the selected window are not ranked and no value is
            estimated.
          </p>
        </div>
      </div>

      {selected && selectedSector ? (
        <SectorDetail
          sector={selectedSector}
          meta={meta}
          onClose={() => setSelected(null)}
          focusSymbol={selected.symbol}
          screener={screener}
          screenerError={screenerError}
          loadScreener={loadScreener}
        />
      ) : null}
    </>
  )
}
