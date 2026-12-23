import { useEffect, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import {
  clampPct,
  fmtDate,
  fmtDateShort,
  fmtInt,
  fmtNum,
  fmtPct,
  fmtSigned,
} from '../lib/format.js'
import { sectorChangeText, stockReturn1wTitle, stockReturnTitle } from '../lib/insights.js'
import { changeTextClass, levelBarClass, levelTextClass } from '../lib/tone.js'
import { ChangePill, SectorTrendBadge, StockMarks } from './SectorBits.jsx'

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

/* ------------------------------ Summary cells ----------------------------- */

function SummaryCell({ label, children }) {
  return (
    <div className="min-w-0 bg-surface p-4">
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-muted">{label}</p>
      <div className="mt-2.5">{children}</div>
    </div>
  )
}

function Gauge50({ value }) {
  const has = value !== null && value !== undefined && !Number.isNaN(value)
  return (
    <div>
      <p className={`num font-display text-[30px] font-bold leading-none tracking-[-0.035em] ${levelTextClass(value)}`}>
        {has ? fmtPct(value, 1) : '—'}
      </p>
      <div
        className="relative mt-3 h-2 rounded-full bg-chip"
        role="img"
        aria-label={has ? `${fmtPct(value, 1)} above the 50-day average. Advisory thresholds 20 and 80.` : '50-day participation unavailable.'}
      >
        {has ? (
          <span
            className={`absolute inset-y-0 left-0 rounded-full ${levelBarClass(value)}`}
            style={{ width: `${clampPct(value)}%` }}
          />
        ) : null}
        {[20, 80].map((marker) => (
          <span
            key={marker}
            className="absolute -top-1 h-4 w-[2px] -translate-x-1/2 rounded-full bg-ink/55"
            style={{ left: `${marker}%` }}
            aria-hidden="true"
          />
        ))}
      </div>
      <div className="relative mt-2 h-3 text-[9.5px] font-medium leading-none text-subtle">
        <span className="absolute left-[20%] -translate-x-1/2 whitespace-nowrap">20</span>
        <span className="absolute left-[80%] -translate-x-1/2 whitespace-nowrap">80</span>
      </div>
    </div>
  )
}

function Gauge200({ value }) {
  const has = value !== null && value !== undefined && !Number.isNaN(value)
  return (
    <div>
      <p className={`num font-display text-[30px] font-bold leading-none tracking-[-0.035em] ${levelTextClass(value)}`}>
        {has ? fmtPct(value, 1) : '—'}
      </p>
      <div
        className="relative mt-3 h-2"
        role="img"
        aria-label={has ? `${fmtPct(value, 1)} above the 200-day average. Zones: below 40 weak, 40 to 60 mixed, above 60 broad.` : '200-day participation unavailable.'}
      >
        <div className="absolute inset-0 flex overflow-hidden rounded-full">
          <span className="h-full w-[40%] bg-down-soft" />
          <span className="h-full w-[20%] bg-amber-soft" />
          <span className="h-full w-[40%] bg-up-soft" />
        </div>
        {has ? (
          <span
            className="absolute top-1/2 h-4 w-[6px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-ink"
            style={{ left: `${clampPct(value)}%` }}
            aria-hidden="true"
          />
        ) : null}
      </div>
      <div className="mt-2 flex items-center justify-between text-[9.5px] font-medium leading-none text-subtle">
        <span>Weak &lt;40</span>
        <span>Mixed 40–60</span>
        <span>Broad &gt;60</span>
      </div>
    </div>
  )
}

function DetailSplit({ sector }) {
  const complete = [sector.advances, sector.declines, sector.unchanged].every(
    (v) => typeof v === 'number' && Number.isFinite(v),
  )
  if (!complete) {
    return (
      <div>
        <p className="num font-display text-[30px] font-bold leading-none tracking-[-0.035em] text-muted">—</p>
        <div className="mt-3 h-2 rounded-full bg-chip" aria-hidden="true" />
        <p className="mt-2 text-[10.5px] leading-snug text-muted">Advance / decline split unavailable</p>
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
    <div>
      <p className="num flex items-baseline gap-1.5 font-display text-[30px] font-bold leading-none tracking-[-0.035em]">
        <span className="text-up">{fmtInt(adv)}</span>
        <span className="text-[20px] font-normal text-subtle">/</span>
        <span className="text-down">{fmtInt(dec)}</span>
      </p>
      <div
        className="mt-3 flex h-2 overflow-hidden rounded-full bg-chip"
        role="img"
        aria-label={`${fmtInt(adv)} advancing, ${fmtInt(dec)} declining, ${fmtInt(unch)} unchanged. Net advances ${fmtSigned(net, 0)}.`}
      >
        <span className="h-full bg-up-fill" style={{ width: `${advW}%` }} />
        {unch > 0 ? <span className="h-full bg-[var(--flat-fill)] opacity-55" style={{ width: `${unchW}%` }} /> : null}
        <span className="h-full bg-down-fill" style={{ width: `${decW}%` }} />
      </div>
      <p className="mt-2 text-[10.5px] leading-snug text-muted">
        {fmtInt(unch)} unchanged · net{' '}
        <span className={`num font-mono font-semibold ${net > 0 ? 'text-up' : net < 0 ? 'text-down' : 'text-muted'}`}>
          {fmtSigned(net, 0)}
        </span>
      </p>
    </div>
  )
}

function DetailHighLow({ sector }) {
  const complete = [sector.highs, sector.lows, sector.netHighLow].every(
    (v) => typeof v === 'number' && Number.isFinite(v),
  )
  if (!complete) {
    return (
      <div>
        <p className="num font-display text-[30px] font-bold leading-none tracking-[-0.035em] text-muted">—</p>
        <div className="mt-3 h-2 rounded-full bg-chip" aria-hidden="true" />
        <p className="mt-2 text-[10.5px] leading-snug text-muted">52-week highs / lows unavailable</p>
      </div>
    )
  }
  const h = Math.max(0, sector.highs)
  const l = Math.max(0, sector.lows)
  const total = Math.max(1, h + l)
  return (
    <div>
      <p className="num flex items-baseline gap-1.5 font-display text-[30px] font-bold leading-none tracking-[-0.035em]">
        <span className="text-up">{fmtInt(h)}</span>
        <span className="text-[20px] font-normal text-subtle">/</span>
        <span className="text-down">{fmtInt(l)}</span>
      </p>
      <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-chip" role="img" aria-label={`${fmtInt(h)} stocks at 52-week highs and ${fmtInt(l)} at 52-week lows. Net ${fmtSigned(sector.netHighLow, 0)}.`}>
        <span className="h-full bg-up-fill" style={{ width: `${(100 * h) / total}%` }} />
        <span className="h-full bg-down-fill" style={{ width: `${(100 * l) / total}%` }} />
      </div>
      <p className="mt-2 text-[10.5px] leading-snug text-muted">
        52W highs / lows · net{' '}
        <span className={`num font-mono font-semibold ${sector.netHighLow > 0 ? 'text-up' : sector.netHighLow < 0 ? 'text-down' : 'text-muted'}`}>
          {fmtSigned(sector.netHighLow, 0)}
        </span>
      </p>
    </div>
  )
}

/* --------------------------------- Dialog --------------------------------- */

export default function SectorDetail({
  sector,
  meta,
  onClose,
  focusSymbol = null,
  screener = null,
  screenerError = null,
  loadScreener = null,
}) {
  const panelRef = useRef(null)
  const closeRef = useRef(null)
  const scrollRef = useRef(null)
  const highlightRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!screener && loadScreener) loadScreener()
  }, [screener, loadScreener])

  const stocks = useMemo(() => {
    if (!screener || !Array.isArray(screener.stocks)) return []
    const list = screener.stocks.filter(
      (stock) => Array.isArray(stock.sectors) && stock.sectors.includes(sector.key),
    )
    list.sort((a, b) => {
      const va = a.return3m
      const vb = b.return3m
      if (va === null || va === undefined) return vb === null || vb === undefined ? 0 : 1
      if (vb === null || vb === undefined) return -1
      if (vb !== va) return vb - va
      return a.symbol.localeCompare(b.symbol)
    })
    return list
  }, [sector, screener])
  const stockCount = screener ? stocks.length : sector.configuredCount ?? 0

  const maxAbs = useMemo(() => {
    const nums = stocks
      .map((s) => s.return3m)
      .filter((v) => typeof v === 'number' && Number.isFinite(v))
      .map((v) => Math.abs(v))
    return Math.max(1, ...nums)
  }, [stocks])

  const up = stocks.filter((s) => typeof s.return3m === 'number' && s.return3m > 0).length
  const down = stocks.filter((s) => typeof s.return3m === 'number' && s.return3m < 0).length
  const missingCount = stocks.filter((s) => s.return3m === null || s.return3m === undefined).length
  const highlightSymbol =
    focusSymbol && stocks.some((s) => s.symbol === focusSymbol) ? focusSymbol : null

  /* Focus management, focus trap, Escape, scroll lock and focus return. */
  useEffect(() => {
    const previousFocus = document.activeElement
    const { body, documentElement } = document
    const appRoot = document.getElementById('root')
    const prevBodyOverflow = body.style.overflow
    const prevHtmlOverflow = documentElement.style.overflow
    const prevPadding = body.style.paddingRight
    const prevAriaHidden = appRoot?.getAttribute('aria-hidden')
    const prevInert = appRoot?.inert ?? false
    const scrollbar = window.innerWidth - documentElement.clientWidth
    body.style.overflow = 'hidden'
    documentElement.style.overflow = 'hidden'
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`
    if (appRoot) {
      appRoot.setAttribute('aria-hidden', 'true')
      appRoot.inert = true
    }

    const focusTimer = window.setTimeout(() => {
      if (closeRef.current) closeRef.current.focus({ preventScroll: true })
      else if (panelRef.current) panelRef.current.focus({ preventScroll: true })
    }, 30)

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current?.()
        return
      }
      if (event.key !== 'Tab' || !panelRef.current) return
      const nodes = Array.from(panelRef.current.querySelectorAll(FOCUSABLE)).filter(
        (el) => el.getAttribute('aria-hidden') !== 'true' && el.offsetParent !== null,
      )
      if (nodes.length === 0) {
        event.preventDefault()
        panelRef.current.focus()
        return
      }
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      const active = document.activeElement
      if (event.shiftKey) {
        if (active === first || active === panelRef.current || !panelRef.current.contains(active)) {
          event.preventDefault()
          last.focus()
        }
      } else if (active === last || !panelRef.current.contains(active)) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKeyDown, true)

    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', handleKeyDown, true)
      body.style.overflow = prevBodyOverflow
      documentElement.style.overflow = prevHtmlOverflow
      body.style.paddingRight = prevPadding
      if (appRoot) {
        if (prevAriaHidden === null || prevAriaHidden === undefined) appRoot.removeAttribute('aria-hidden')
        else appRoot.setAttribute('aria-hidden', prevAriaHidden)
        appRoot.inert = prevInert
      }
      if (previousFocus && typeof previousFocus.focus === 'function' && previousFocus.isConnected) {
        window.requestAnimationFrame(() => previousFocus.focus({ preventScroll: true }))
      }
    }
  }, [])

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [sector.key])

  /* When opened from the screener, bring the selected stock into view. */
  useEffect(() => {
    if (!highlightSymbol || !highlightRef.current) return undefined
    const timer = window.setTimeout(() => {
      const reduce =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      highlightRef.current?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
    }, 180)
    return () => window.clearTimeout(timer)
  }, [highlightSymbol, sector.key, stocks])

  const rangeLabel =
    meta?.return3mBaseDate && meta?.asOf
      ? `${fmtDateShort(meta.return3mBaseDate)} → ${fmtDate(meta.asOf)}`
      : 'trailing three months'
  const approxText =
    sector.changeSource === 'constituents' ||
    sector.change1wSource === 'constituents' ||
    sector.change3mSource === 'constituents'

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center lg:items-stretch lg:justify-end">
      <div
        className="sheet-backdrop absolute inset-0 bg-[rgba(4,6,12,0.64)]"
        onMouseDown={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sector-dialog-title"
        aria-describedby="sector-dialog-desc"
        tabIndex={-1}
        className="sheet-panel relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-canvas text-ink shadow-[var(--shadow-float)] outline-none lg:h-full lg:max-h-none lg:w-[min(780px,94vw)] lg:rounded-l-[30px] lg:rounded-tr-none"
      >
        <p id="sector-dialog-desc" className="sr-only">
          {sector.name}: summary of participation, and all {fmtInt(stockCount)} stocks ranked by
          three-month return.
          {highlightSymbol ? ` ${highlightSymbol} is highlighted from the screener.` : ''} Press
          Escape to close.
        </p>

        {/* Drag affordance on phones */}
        <div className="flex flex-none justify-center pb-1 pt-2.5 lg:hidden" aria-hidden="true">
          <span className="h-1.5 w-10 rounded-full bg-line-strong" />
        </div>

        {/* Header */}
        <div className="flex flex-none items-start justify-between gap-3 border-b border-line px-5 pb-4 pt-2 sm:px-7 lg:px-8 lg:pb-5 lg:pt-6">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-medium tracking-[0.08em] text-subtle">
              SECTOR DETAIL · {fmtInt(stockCount)} STOCKS
            </p>
            <h2
              id="sector-dialog-title"
              className="mt-1.5 font-display text-[clamp(28px,6vw,40px)] font-bold leading-[0.95] tracking-[-0.035em] text-ink"
            >
              {sector.name}
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-[11.5px] leading-none text-muted">
              {sector.indexClose !== null && sector.indexClose !== undefined ? (
                <span>
                  Index close{' '}
                  <span className="num font-mono text-[11.5px] font-semibold text-ink">
                    {fmtNum(sector.indexClose, 2)}
                  </span>
                </span>
              ) : (
                <span>{fmtInt(sector.configuredCount)} index constituents</span>
              )}
              <span className="inline-flex items-center gap-1.5">
                1D <ChangePill sector={sector} kind="1d" size="sm" />
              </span>
              <span className="inline-flex items-center gap-1.5">
                1W <ChangePill sector={sector} kind="1w" size="sm" />
              </span>
              <span className="inline-flex items-center gap-1.5">
                3M <ChangePill sector={sector} kind="3m" size="sm" />
              </span>
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close sector details"
            className="press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-2"
          >
            <X size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body — focusable so keyboard users can scroll it and Tab reaches it inside the trap. */}
        <div
          ref={scrollRef}
          tabIndex={0}
          role="region"
          aria-label={`${sector.name} summary and ranked stocks`}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cobalt"
        >
          <div className="px-5 pb-10 pt-5 sm:px-7 lg:px-8">
            {/* Summary strip */}
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border border-line bg-line shadow-[var(--shadow-soft)]">
              <SummaryCell label="Advance / Decline">
                <DetailSplit sector={sector} />
              </SummaryCell>
              <SummaryCell label="52-week highs / lows">
                <DetailHighLow sector={sector} />
              </SummaryCell>
              <SummaryCell label="Above 50-DMA">
                <Gauge50 value={sector.pct50} />
                <p className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[10.5px] leading-none text-muted">
                  <span className="font-medium">Δ 50-DMA · 1W</span>
                  <SectorTrendBadge sector={sector} size="sm" />
                </p>
              </SummaryCell>
              <SummaryCell label="Above 200-DMA">
                <Gauge200 value={sector.pct200} />
              </SummaryCell>
            </div>

            {/* Stocks */}
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
              <div className="min-w-0">
                <h3 className="font-display text-[22px] font-bold leading-none tracking-[-0.025em] text-ink sm:text-[24px]">
                  All {fmtInt(stockCount)} stocks
                </h3>
                <p className="mt-2 text-[12px] leading-relaxed text-muted">
                  Ranked by 3-month return, highest first · {rangeLabel}
                </p>
              </div>
              <p className="shrink-0 whitespace-nowrap text-[11.5px] font-medium leading-none text-muted">
                <span className="num font-mono font-semibold text-up">{fmtInt(up)}</span> up
                <span className="mx-1.5 text-subtle" aria-hidden="true">·</span>
                <span className="num font-mono font-semibold text-down">{fmtInt(down)}</span> down
                {missingCount > 0 ? (
                  <>
                    <span className="mx-1.5 text-subtle" aria-hidden="true">·</span>
                    <span className="num font-mono font-semibold text-muted">{fmtInt(missingCount)}</span> n/a
                  </>
                ) : null}
              </p>
            </div>

            <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-line bg-surface-2/70 px-4 py-3 text-[11px] leading-relaxed text-muted">
              <p>
                <span className="font-semibold text-ink">Marks:</span> solid badges are switched on,
                dashed badges are off —{' '}
                <span className="font-mono text-[10px] font-bold text-up">&gt;50</span> above 50-DMA ·{' '}
                <span className="font-mono text-[10px] font-bold text-up">&gt;200</span> above 200-DMA ·{' '}
                <span className="font-mono text-[10px] font-bold text-up">52H</span> at a 52-week high ·{' '}
                <span className="font-mono text-[10px] font-bold text-down">52L</span> at a 52-week low.
              </p>
              <p>
                The bar under each stock is its 3-month price return, diverging from zero across a
                ±{fmtNum(maxAbs, 1)}% scale. ₹ values are the latest close; the percentage beside
                them is the one-day change, and the 1W line is the five-session price return.
                Δ 50-DMA · 1W compares the sector’s latest share above the 50-DMA with five stored
                sessions earlier (≥ +2.0 pp Strengthening, ≤ −2.0 pp Weakening, otherwise Stable).
              </p>
            </div>

            {!screener ? (
              <p
                role="status"
                aria-busy={!screenerError}
                className="mt-4 rounded-2xl border border-line bg-surface px-4 py-6 text-center text-[13px] text-muted"
              >
                {screenerError
                  ? `Couldn’t load the stock list (${screenerError}).`
                  : 'Loading stocks…'}
              </p>
            ) : stocks.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-line bg-surface px-4 py-6 text-center text-[13px] text-muted">
                No stocks are listed for this sector in the current data.
              </p>
            ) : (
              <ol className="mt-4 divide-y divide-line overflow-hidden rounded-[20px] border border-line bg-surface shadow-[var(--shadow-soft)]">
                {stocks.map((stock, index) => {
                  const hasReturn = stock.return3m !== null && stock.return3m !== undefined && !Number.isNaN(stock.return3m)
                  const hasReturn1w = typeof stock.return1w === 'number' && Number.isFinite(stock.return1w)
                  const return1wTitle = hasReturn1w
                    ? stockReturn1wTitle(meta)
                    : 'Not enough price history for a one-week return'
                  const positive = hasReturn && stock.return3m > 0
                  const negative = hasReturn && stock.return3m < 0
                  const width = hasReturn
                    ? Math.max(1.2, (Math.abs(stock.return3m) / maxAbs) * 50)
                    : 0
                  const dayClass = changeTextClass(stock.changePct)
                  const barTone = positive ? 'bg-up-fill' : negative ? 'bg-down-fill' : 'bg-flat-fill'
                  const returnTitle = hasReturn
                    ? stockReturnTitle(meta)
                    : 'Not enough price history for a three-month return'
                  const isHighlight = highlightSymbol === stock.symbol
                  return (
                    <li
                      key={stock.symbol}
                      ref={isHighlight ? highlightRef : undefined}
                      data-highlighted={isHighlight ? 'true' : undefined}
                      className={`relative px-3.5 py-3.5 sm:px-5 sm:py-4 ${
                        isHighlight ? 'bg-cobalt-soft/70' : ''
                      }`}
                    >
                      {isHighlight ? (
                        <span
                          className="absolute inset-y-0 left-0 w-[3px] bg-cobalt"
                          aria-hidden="true"
                        />
                      ) : null}
                      <div className="flex items-start gap-2.5 sm:gap-3">
                        <span className="num w-5 shrink-0 pt-0.5 font-mono text-[10px] font-medium leading-none text-subtle">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="flex min-w-0 items-center gap-2 font-mono">
                            <span
                              className="truncate font-mono text-[12.5px] font-bold leading-none tracking-[-0.01em] text-ink"
                              title={stock.symbol}
                            >
                              {stock.symbol}
                            </span>
                            {isHighlight ? (
                              <span className="inline-flex shrink-0 items-center rounded-full bg-cobalt px-1.5 py-0.5 font-mono text-[8.5px] font-bold uppercase leading-none tracking-[0.08em] text-white dark:bg-[#2140ff]">
                                Screened
                              </span>
                            ) : null}
                          </p>
                          <div className="mt-1.5">
                            <StockMarks stock={stock} />
                          </div>
                          <p className="mt-1.5 truncate text-[11.5px] leading-tight text-muted" title={stock.name || stock.symbol}>
                            {stock.name || '—'}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p
                            className={`num font-mono text-[14px] font-bold leading-none ${changeTextClass(stock.return3m)}`}
                            title={returnTitle}
                          >
                            {hasReturn ? fmtSigned(stock.return3m, 2, '%') : '—'}
                          </p>
                          <p className="mt-1.5 whitespace-nowrap font-mono text-[10px] leading-none text-muted">
                            ₹{fmtNum(stock.close, 2)}
                            <span className="mx-1 text-subtle" aria-hidden="true">·</span>
                            <span className={`font-semibold ${dayClass}`} title="One-day change">
                              {fmtSigned(stock.changePct, 2, '%')}
                            </span>
                            <span className="ml-1 text-subtle">1D</span>
                          </p>
                          <p className="mt-1.5 whitespace-nowrap font-mono text-[10px] leading-none text-muted" title={return1wTitle}>
                            <span className={hasReturn1w ? changeTextClass(stock.return1w) : 'text-muted'}>
                              {hasReturn1w ? fmtSigned(stock.return1w, 2, '%') : '—'}
                            </span>
                            <span className="ml-1 text-subtle">1W</span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center gap-2 pl-[30px] sm:pl-[32px]">
                        <div
                          className="relative h-[7px] min-w-0 flex-1 overflow-hidden rounded-full bg-chip"
                          role="img"
                          aria-label={
                            hasReturn
                              ? `Three-month return bar for ${stock.symbol}: ${fmtSigned(stock.return3m, 2, '%')}, on a scale of plus or minus ${fmtNum(maxAbs, 1)} percent.`
                              : `Three-month return bar for ${stock.symbol}: not available.`
                          }
                        >
                          <span
                            className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-line-strong"
                            aria-hidden="true"
                          />
                          {hasReturn ? (
                            <span
                              className={`absolute top-0 block h-full rounded-full ${barTone}`}
                              style={
                                positive
                                  ? { left: '50%', width: `${width}%` }
                                  : negative
                                    ? { left: `${50 - width}%`, width: `${width}%` }
                                    : { left: '50%', width: '1.2%' }
                              }
                              aria-hidden="true"
                            />
                          ) : null}
                        </div>
                        <span className="w-9 shrink-0 text-right font-mono text-[9.5px] leading-none text-subtle">
                          {hasReturn ? fmtSigned(stock.return3m, 1, '%') : '—'}
                        </span>
                      </div>

                      <span className="sr-only">
                        Rank {index + 1}: {stock.symbol}, {stock.name}. Three-month return{' '}
                        {hasReturn ? fmtSigned(stock.return3m, 2, '%') : 'not available'}. Close ₹
                        {fmtNum(stock.close, 2)}. One-day change {fmtSigned(stock.changePct, 2, '%')}. One-week
                        return {hasReturn1w ? fmtSigned(stock.return1w, 2, '%') : 'not available'}.
                        {isHighlight ? ' Highlighted from the screener.' : ''}
                      </span>
                    </li>
                  )
                })}
              </ol>
            )}

            <p className="mt-4 text-[11px] leading-relaxed text-subtle">
              {sector.name}
              {sector.indexClose !== null && sector.indexClose !== undefined
                ? ` · Official index close ${fmtNum(sector.indexClose, 2)}`
                : ''}
              {' · '}
              {fmtInt(sector.configuredCount)} configured index constituents; {fmtInt(sector.count)} with
              current data. Sector 1D change {sectorChangeText(sector.change1d, sector.changeSource)},
              1W return {sectorChangeText(sector.change1w, sector.change1wSource)} and 3M return{' '}
              {sectorChangeText(sector.change3m, sector.change3mSource)}
              {approxText
                ? ' (≈ equal-weight average of member stocks when an official index close was unavailable).'
                : ' (official NSE sector index close).'}
              {' '}Stock 1W returns compare the latest close with the close on {fmtDate(meta?.return1wBaseDate)}{' '}
              and 3M returns with the close on {fmtDate(meta?.return3mBaseDate)}, split and bonus
              adjusted. Sector history uses the current constituent lists across stored sessions.
              52-week highs and lows use unadjusted local prices.
            </p>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
