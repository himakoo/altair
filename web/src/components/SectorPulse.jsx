import { useMemo } from 'react'
import { ChevronRight } from 'lucide-react'
import { clampPct, fmtInt, fmtPct, fmtSigned } from '../lib/format.js'
import { sectorChangeText } from '../lib/insights.js'
import { levelBarClass, levelTextClass } from '../lib/tone.js'
import { ChangePill } from './SectorBits.jsx'

function MiniMeter({ label, fullLabel, value }) {
  const has = value !== null && value !== undefined && !Number.isNaN(value)
  return (
    <span className="block min-w-0">
      <span className="flex items-baseline justify-between gap-1.5">
        <span className="truncate text-[10.5px] font-medium leading-none text-muted">{label}</span>
        <span className={`num shrink-0 font-mono text-[11px] font-semibold leading-none ${levelTextClass(value)}`}>
          {has ? fmtPct(value, 1) : '—'}
        </span>
      </span>
      <span
        className="mt-1.5 block h-[5px] overflow-hidden rounded-full bg-chip"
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

/**
 * Phone presentation of sector strength: horizontal three-month return bars
 * with one-day markers on the same zero baseline, plus two participation
 * meters per sector. Selecting a row opens the sector detail sheet.
 */
export default function SectorPulse({ sectors, onSelect }) {
  const model = useMemo(() => {
    const list = [...(Array.isArray(sectors) ? sectors : [])]
    list.sort((a, b) => {
      const va = a.change3m
      const vb = b.change3m
      if (va === null || va === undefined) return vb === null || vb === undefined ? 0 : 1
      if (vb === null || vb === undefined) return -1
      return vb - va
    })
    const finite = list.flatMap((s) => [s.change3m, s.change1d]).filter((v) => typeof v === 'number' && Number.isFinite(v))
    const maxAbs = Math.max(1, ...finite.map((v) => Math.abs(v))) * 1.06
    return { list, maxAbs }
  }, [sectors])

  const pos = (value) => 50 + (value / model.maxAbs) * 50
  const scale = Math.round(model.maxAbs)

  if (model.list.length === 0) return null

  return (
    <div className="md:hidden">
      <div className="overflow-hidden rounded-[24px] border border-line bg-surface shadow-[var(--shadow-soft)]">
        <div className="border-b border-line px-4 pb-4 pt-5">
          <p className="font-mono text-[10px] font-medium tracking-[0.08em] text-subtle">
            SECTOR PULSE · RANKED BY 3M RETURN
          </p>
          <h3 className="mt-1.5 font-display text-[23px] font-bold leading-[1.02] tracking-[-0.03em] text-ink">
            Three-month leaders
          </h3>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
            Bars diverge from zero and show each sector index’s three-month return. The diamond
            marks its one-day change on the same scale. Select a sector for every stock.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2 w-4 rounded-[2px] bg-up-fill" aria-hidden="true" />
              3M gain
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2 w-4 rounded-[2px] bg-down-fill" aria-hidden="true" />
              3M loss
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-[7px] w-[7px] rotate-45 bg-ink" aria-hidden="true" />
              1D change
            </span>
          </div>
        </div>

        <ol className="divide-y divide-line">
          {model.list.map((sector, index) => {
            const has3m = sector.change3m !== null && sector.change3m !== undefined
            const has1d = sector.change1d !== null && sector.change1d !== undefined
            const start = has3m ? Math.min(50, pos(sector.change3m)) : 50
            const end = has3m ? Math.max(50, pos(sector.change3m)) : 50
            const barTone =
              !has3m || sector.change3m === 0
                ? 'bg-flat-fill'
                : sector.change3m > 0
                  ? 'bg-up-fill'
                  : 'bg-down-fill'
            const markerLeft = has1d ? Math.max(2, Math.min(98, pos(sector.change1d))) : null
            const approx = sector.change3mSource === 'constituents' || sector.changeSource === 'constituents'
            const aria = `${sector.name}, rank ${index + 1}. ${fmtInt(sector.count)} stocks. Three-month return ${sectorChangeText(sector.change3m, sector.change3mSource)}. One-day change ${sectorChangeText(sector.change1d, sector.changeSource)}. ${sector.pct50 === null || sector.pct50 === undefined ? '' : `${fmtPct(sector.pct50, 1)} above 50-DMA. `}${sector.pct200 === null || sector.pct200 === undefined ? '' : `${fmtPct(sector.pct200, 1)} above 200-DMA. `}Open sector details.`

            return (
              <li key={sector.key}>
                <button
                  type="button"
                  onClick={() => onSelect(sector.key)}
                  aria-label={aria}
                  className="press block w-full px-4 py-4 text-left hover:bg-surface-2 active:bg-surface-2"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="flex min-w-0 items-baseline gap-2">
                      <span className="num shrink-0 font-mono text-[10.5px] font-medium text-subtle">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-display text-[18px] font-bold leading-none tracking-[-0.02em] text-ink">
                          {sector.name}
                        </span>
                        <span className="mt-1.5 block text-[11px] leading-none text-muted">
                          {fmtInt(sector.count)} stocks
                        </span>
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1.5">
                      <ChangePill sector={sector} kind="3m" size="sm" />
                      <span className="whitespace-nowrap font-mono text-[10.5px] leading-none text-muted">
                        1D{' '}
                        <span
                          className={
                            !has1d || sector.change1d === 0
                              ? 'text-muted'
                              : sector.change1d > 0
                                ? 'text-up'
                                : 'text-down'
                          }
                        >
                          {sectorChangeText(sector.change1d, sector.changeSource)}
                        </span>
                      </span>
                    </span>
                  </span>

                  {/* Diverging 3M bar with 1D diamond marker */}
                  <span className="mt-3 flex items-center gap-2" aria-hidden="true">
                    <span className="w-8 shrink-0 text-right font-mono text-[9.5px] leading-none text-subtle">
                      −{scale}%
                    </span>
                    <span className="relative block h-7 min-w-0 flex-1 rounded-lg bg-surface-2">
                      <span className="absolute left-1/2 top-1/2 h-full w-px -translate-x-1/2 -translate-y-1/2 bg-line-strong" />
                      {has3m ? (
                        <span
                          className={`absolute top-1/2 block h-[9px] -translate-y-1/2 rounded-[3px] ${barTone}`}
                          style={{ left: `${start}%`, width: `${Math.max(0.8, end - start)}%` }}
                        />
                      ) : null}
                      {markerLeft !== null ? (
                        <span
                          className="absolute top-1/2 block h-[9px] w-[9px] -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[1.5px] border-2 border-surface bg-ink"
                          style={{ left: `${markerLeft}%` }}
                        />
                      ) : null}
                    </span>
                    <span className="w-8 shrink-0 font-mono text-[9.5px] leading-none text-subtle">
                      +{scale}%
                    </span>
                  </span>

                  <span className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1">
                    <MiniMeter label="50-DMA" fullLabel="Share above the 50-day average" value={sector.pct50} />
                    <MiniMeter label="200-DMA" fullLabel="Share above the 200-day average" value={sector.pct200} />
                  </span>

                  <span className="mt-3 flex items-center justify-between gap-2 text-[11px] leading-none text-muted">
                    <span className="min-w-0 truncate">
                      {approx ? '≈ equal-weight change · ' : ''}
                      52W H/L{' '}
                      <span className="num font-mono text-[10.5px]">
                        <span className="text-up">{fmtInt(sector.highs)}</span>
                        <span className="text-subtle"> / </span>
                        <span className="text-down">{fmtInt(sector.lows)}</span>
                        <span className="text-muted"> · net {fmtSigned(sector.netHighLow, 0)}</span>
                      </span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-cobalt">
                      <span className="sr-only">Open sector details</span>
                      Details
                      <ChevronRight size={13} strokeWidth={2.4} aria-hidden="true" />
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>

        <p className="border-t border-line px-4 py-3 text-[11px] leading-relaxed text-subtle">
          Both bar and diamond share one zero baseline; each spans about ±{scale}%. 1D change and 3M
          return use official NSE sector index closes, or an equal-weight average of member stocks
          marked ≈ when an index close was unavailable.
        </p>
      </div>
    </div>
  )
}
