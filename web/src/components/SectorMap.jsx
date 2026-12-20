import { useMemo, useState } from 'react'
import { fmtInt, fmtPct, fmtSigned } from '../lib/format.js'
import { getSectorMapTakeaway, sectorChangeText } from '../lib/insights.js'

const VIEW_W = 800
const VIEW_H = 440
const PLOT = { left: 62, right: 774, top: 36, bottom: 386 }
const X_PAD = 26

function niceNum(range, round) {
  const exponent = Math.floor(Math.log10(range || 1))
  const fraction = (range || 1) / 10 ** exponent
  let niceFraction
  if (round) {
    if (fraction < 1.5) niceFraction = 1
    else if (fraction < 3) niceFraction = 2
    else if (fraction < 7) niceFraction = 5
    else niceFraction = 10
  } else if (fraction <= 1) niceFraction = 1
  else if (fraction <= 2) niceFraction = 2
  else if (fraction <= 5) niceFraction = 5
  else niceFraction = 10
  return niceFraction * 10 ** exponent
}

function niceYScale(values) {
  const finite = values.filter((v) => typeof v === 'number' && Number.isFinite(v))
  let lo = Math.min(0, ...(finite.length ? finite : [0]))
  let hi = Math.max(0, ...(finite.length ? finite : [1]))
  if (lo === hi) {
    lo -= 1
    hi += 1
  }
  const pad = (hi - lo) * 0.1
  lo -= pad
  hi += pad
  const step = niceNum((hi - lo) / 4.5, true)
  const niceLo = Math.floor(lo / step) * step
  const niceHi = Math.ceil(hi / step) * step
  const ticks = []
  const count = Math.round((niceHi - niceLo) / step)
  for (let i = 0; i <= count; i += 1) ticks.push(Number((niceLo + i * step).toFixed(6)))
  return { lo: niceLo, hi: niceHi, ticks, step }
}

function overlaps(a, b, pad = 3) {
  return !(
    a.x + a.w + pad <= b.x ||
    b.x + b.w + pad <= a.x ||
    a.y + a.h + pad <= b.y ||
    b.y + b.h + pad <= a.y
  )
}

function rectHitsCircle(rect, cx, cy, r) {
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w))
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h))
  const dx = cx - nx
  const dy = cy - ny
  return dx * dx + dy * dy < r * r
}

function buildLabelPlacement(nodes, bounds) {
  const placed = []
  const bySize = [...nodes].sort((a, b) => b.r - a.r)

  // Quadrant captions reserve their corners so no label lands on top of them.
  const reserved = [
    { x: bounds.left + 4, y: bounds.top + 4, w: 96, h: 16 },
    { x: bounds.right - 104, y: bounds.top + 4, w: 100, h: 16 },
    { x: bounds.left + 4, y: bounds.bottom - 22, w: 92, h: 16 },
    { x: bounds.right - 126, y: bounds.bottom - 22, w: 122, h: 16 },
  ]

  for (const node of bySize) {
    const tw = node.name.length * 6.35 + 4
    const th = 14
    const { cx, cy, r } = node
    const gap = r + 7
    const candidates = [
      { x: cx + gap, y: cy - th / 2 + 0.5, anchor: 'start' },
      { x: cx - gap - tw, y: cy - th / 2 + 0.5, anchor: 'start' },
      { x: cx - tw / 2, y: cy - r - 6 - th, anchor: 'start' },
      { x: cx - tw / 2, y: cy + r + 6, anchor: 'start' },
      { x: cx + r * 0.72 + 3, y: cy - r * 0.72 - th - 1, anchor: 'start' },
      { x: cx - r * 0.72 - 3 - tw, y: cy - r * 0.72 - th - 1, anchor: 'start' },
      { x: cx + r * 0.72 + 3, y: cy + r * 0.72 + 1, anchor: 'start' },
      { x: cx - r * 0.72 - 3 - tw, y: cy + r * 0.72 + 1, anchor: 'start' },
    ]

    let best = null
    let bestPenalty = Infinity
    candidates.forEach((cand, order) => {
      const rect = { x: cand.x, y: cand.y, w: tw, h: th }
      let penalty = order * 0.5
      if (
        rect.x < 4 ||
        rect.x + rect.w > VIEW_W - 4 ||
        rect.y < bounds.top - 4 ||
        rect.y + rect.h > bounds.top + (bounds.bottom - bounds.top) + 14
      ) {
        penalty += 5000
      }
      for (const other of placed) {
        if (overlaps(rect, other, 3)) penalty += 800
      }
      for (const res of reserved) {
        if (overlaps(rect, res, 2)) penalty += 300
      }
      for (const otherNode of nodes) {
        if (otherNode.key === node.key) continue
        if (rectHitsCircle(rect, otherNode.cx, otherNode.cy, otherNode.r + 2)) penalty += 450
      }
      if (penalty < bestPenalty) {
        bestPenalty = penalty
        best = { ...cand, rect, key: node.key, name: node.name }
      }
    })
    placed.push(best.rect)
    node.label = best
  }
  return nodes
}

function toneFor(sector) {
  // Fixed, deeper fills keep the white stock-count figure at WCAG AA contrast.
  const v = sector.change1d
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    return { fill: '#1f3bff', word: 'has no one-day reading' }
  }
  if (v > 0) return { fill: '#047857', word: 'advanced' }
  if (v < 0) return { fill: '#c81e1e', word: 'declined' }
  return { fill: '#1f3bff', word: 'was unchanged' }
}

function SectorMap({ sectors, onSelect }) {
  const [activeKey, setActiveKey] = useState(null)

  const model = useMemo(() => {
    const list = Array.isArray(sectors) ? sectors : []
    const valid = list.filter(
      (s) =>
        s.pct50 !== null &&
        s.pct50 !== undefined &&
        s.change3m !== null &&
        s.change3m !== undefined,
    )
    const y = niceYScale(valid.map((s) => s.change3m))
    const innerLeft = PLOT.left + X_PAD
    const innerRight = PLOT.right - X_PAD
    const innerTop = PLOT.top + 18
    const innerBottom = PLOT.bottom - 18
    const xScale = (v) => innerLeft + (Math.max(0, Math.min(100, v)) / 100) * (innerRight - innerLeft)
    const yScale = (v) => innerTop + ((y.hi - v) / (y.hi - y.lo)) * (innerBottom - innerTop)
    const maxCount = Math.max(1, ...valid.map((s) => s.count ?? 1))
    const minCount = Math.min(...valid.map((s) => s.count ?? 1))

    const nodes = valid.map((sector) => {
      const count = sector.count ?? 0
      const norm = maxCount === minCount ? 0.75 : (Math.sqrt(count) - Math.sqrt(minCount)) / (Math.sqrt(maxCount) - Math.sqrt(minCount))
      const r = 12 + norm * 13
      return {
        sector,
        key: sector.key,
        name: sector.name,
        cx: xScale(sector.pct50),
        cy: yScale(sector.change3m),
        r,
        label: null,
      }
    })

    const bounds = { left: innerLeft, right: innerRight, top: PLOT.top, bottom: PLOT.bottom }
    buildLabelPlacement(nodes, bounds)
    return { nodes, y, xScale, yScale, maxCount, minCount, validCount: valid.length }
  }, [sectors])

  const activeSector = model.nodes.find((node) => node.key === activeKey)?.sector ?? null
  const tickDigits = model.y.step < 1 ? 1 : 0

  return (
    <div className="hidden md:block">
      <div className="overflow-hidden rounded-[26px] border border-line bg-surface shadow-[var(--shadow-soft)]">
        <div className="flex flex-col gap-4 p-6 pb-2 xl:flex-row xl:items-end xl:justify-between xl:gap-8">
          <div className="max-w-[560px]">
            <p className="font-mono text-[10px] font-medium tracking-[0.08em] text-subtle">
              SECTOR MAP · {fmtInt(model.validCount)} OF {fmtInt(sectors?.length ?? 0)} SECTORS PLOTTED
            </p>
            <h3 className="mt-1.5 font-display text-[26px] font-bold leading-none tracking-[-0.03em] text-ink">
              Participation against three-month return
            </h3>
            <p className="mt-2.5 text-[13px] leading-relaxed text-muted">
              Each bubble is one of the {fmtInt(sectors?.length ?? 0)} core NSE sectoral indices. Horizontal position is the
              share of the sector’s stocks above their 50-day average; vertical position is its
              three-month return; bubble area is the number of stocks. Select a bubble to open
              every stock in that sector.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-[#047857]" aria-hidden="true" /> 1D gain
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-[#c81e1e]" aria-hidden="true" /> 1D loss
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-[#1f3bff]" aria-hidden="true" /> 1D flat
            </span>
            <span className="text-subtle" aria-hidden="true">·</span>
            <span>Guides at 50% participation and 0% return</span>
          </div>
        </div>

        <div className="min-h-[36px] px-6">
          <p
            className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[12px] leading-snug text-muted"
            aria-live="polite"
          >
            {activeSector ? (
              <>
                <span className="font-semibold text-ink">{activeSector.name}</span>
                <span aria-hidden="true">·</span>
                <span className="num font-mono text-[11.5px] text-ink">
                  3M {sectorChangeText(activeSector.change3m, activeSector.change3mSource)}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  1D {sectorChangeText(activeSector.change1d, activeSector.changeSource)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{fmtPct(activeSector.pct50, 1)} above 50-DMA</span>
                <span aria-hidden="true">·</span>
                <span>{fmtInt(activeSector.count)} stocks</span>
              </>
            ) : (
              <span>Point to a bubble for its reading, or focus it with the keyboard. Select to open the sector.</span>
            )}
          </p>
        </div>

        <div className="px-2 pb-1 sm:px-4">
          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="block h-auto w-full select-none"
            role="group"
            aria-label={`Sector map. ${getSectorMapTakeaway(sectors)} Horizontal axis: percent of stocks above the 50-day average. Vertical axis: three-month return. Bubble size: number of stocks. Bubble colour: one-day direction.`}
          >
            {/* Horizontal grid + y axis ticks */}
            {model.y.ticks.map((tick) => {
              const yPos = model.yScale(tick)
              const isZero = Math.abs(tick) < 1e-9
              return (
                <g key={`y-${tick}`}>
                  <line
                    x1={PLOT.left}
                    x2={PLOT.right}
                    y1={yPos}
                    y2={yPos}
                    stroke={isZero ? 'var(--line-strong)' : 'var(--grid)'}
                    strokeWidth={isZero ? 1.2 : 1}
                  />
                  <text
                    x={PLOT.left - 10}
                    y={yPos + 3.5}
                    textAnchor="end"
                    fill="var(--axis)"
                    fontSize="10.5"
                    fontWeight="500"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {tick === 0 ? '0%' : fmtSigned(tick, tickDigits, '%')}
                  </text>
                </g>
              )
            })}

            {/* Vertical guides at 25 / 50 / 75 */}
            {[25, 50, 75].map((tick) => {
              const xPos = model.xScale(tick)
              return (
                <line
                  key={`x-${tick}`}
                  x1={xPos}
                  x2={xPos}
                  y1={PLOT.top}
                  y2={PLOT.bottom}
                  stroke={tick === 50 ? 'var(--line-strong)' : 'var(--grid)'}
                  strokeWidth={tick === 50 ? 1.2 : 1}
                  strokeDasharray={tick === 50 ? '3 4' : undefined}
                />
              )
            })}

            {/* X axis ticks */}
            {[0, 25, 50, 75, 100].map((tick) => (
              <text
                key={`xt-${tick}`}
                x={model.xScale(tick)}
                y={PLOT.bottom + 20}
                textAnchor="middle"
                fill="var(--axis)"
                fontSize="10.5"
                fontWeight="500"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {tick}%
              </text>
            ))}
            <text
              x={(PLOT.left + PLOT.right) / 2}
              y={PLOT.bottom + 44}
              textAnchor="middle"
              fill="var(--muted)"
              fontSize="11.5"
              fontWeight="600"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              Share of sector stocks above their 50-DMA →
            </text>
            <text
              x={16}
              y={(PLOT.top + PLOT.bottom) / 2}
              textAnchor="middle"
              fill="var(--muted)"
              fontSize="11.5"
              fontWeight="600"
              transform={`rotate(-90 16 ${(PLOT.top + PLOT.bottom) / 2})`}
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              3-month return →
            </text>

            {/* Quadrant captions */}
            <text
              x={PLOT.left + 8}
              y={PLOT.top + 16}
              fill="var(--subtle)"
              fontSize="10"
              fontWeight="650"
              letterSpacing="0.06em"
              style={{ fontFamily: 'var(--font-mono)', paintOrder: 'stroke' }}
              stroke="var(--surface)"
              strokeWidth="4"
            >
              NARROW STRENGTH
            </text>
            <text
              x={PLOT.right - 8}
              y={PLOT.top + 16}
              textAnchor="end"
              fill="var(--subtle)"
              fontSize="10"
              fontWeight="650"
              letterSpacing="0.06em"
              style={{ fontFamily: 'var(--font-mono)', paintOrder: 'stroke' }}
              stroke="var(--surface)"
              strokeWidth="4"
            >
              BROAD LEADERSHIP
            </text>
            <text
              x={PLOT.left + 8}
              y={PLOT.bottom - 8}
              fill="var(--subtle)"
              fontSize="10"
              fontWeight="650"
              letterSpacing="0.06em"
              style={{ fontFamily: 'var(--font-mono)', paintOrder: 'stroke' }}
              stroke="var(--surface)"
              strokeWidth="4"
            >
              WEAK ON BOTH
            </text>
            <text
              x={PLOT.right - 8}
              y={PLOT.bottom - 8}
              textAnchor="end"
              fill="var(--subtle)"
              fontSize="10"
              fontWeight="650"
              letterSpacing="0.06em"
              style={{ fontFamily: 'var(--font-mono)', paintOrder: 'stroke' }}
              stroke="var(--surface)"
              strokeWidth="4"
            >
              PARTICIPATION, NO GAIN
            </text>

            {/* Axis threshold tags on the 50% guide */}
            <text
              x={model.xScale(50) + 6}
              y={PLOT.top - 0}
              fill="var(--muted)"
              fontSize="10"
              fontWeight="600"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              50% guide
            </text>
            <text
              x={PLOT.right}
              y={model.yScale(0) - 6}
              textAnchor="end"
              fill="var(--muted)"
              fontSize="10"
              fontWeight="600"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              0% return
            </text>

            {/* Bubbles */}
            {model.nodes.map((node) => {
              const { sector } = node
              const isActive = activeKey === node.key
              const dimmed = activeKey !== null && !isActive
              const color = toneFor(sector).fill
              const approx1d = sector.changeSource === 'constituents'
              const approx3m = sector.change3mSource === 'constituents'
              const change1dText = `${approx1d ? 'approximately ' : ''}${fmtSigned(sector.change1d, 2, '%')}`
              const change3mText = `${approx3m ? 'approximately ' : ''}${fmtSigned(sector.change3m, 2, '%')}`
              const aria = `${sector.name}, ${fmtInt(sector.count)} stocks. ${fmtPct(sector.pct50, 1)} above their 50-DMA. Three-month return ${change3mText}. One-day change ${change1dText}.${approx1d || approx3m ? ' The approximate sign marks an equal-weight average of member stocks.' : ''} Activate to open all stocks.`
              return (
                <g
                  key={node.key}
                  className="map-node"
                  data-active={isActive ? 'true' : 'false'}
                  opacity={dimmed ? 0.38 : 1}
                  role="button"
                  tabIndex={0}
                  aria-label={aria}
                  onClick={() => onSelect(node.key)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      onSelect(node.key)
                    }
                  }}
                  onMouseEnter={() => setActiveKey(node.key)}
                  onMouseLeave={() => setActiveKey((current) => (current === node.key ? null : current))}
                  onFocus={() => setActiveKey(node.key)}
                  onBlur={() => setActiveKey((current) => (current === node.key ? null : current))}
                  style={{ cursor: 'pointer', outline: 'none' }}
                >
                  <title>{`${sector.name}: ${fmtPct(sector.pct50, 1)} above 50-DMA, 3M ${sectorChangeText(sector.change3m, sector.change3mSource)}, 1D ${sectorChangeText(sector.change1d, sector.changeSource)}, ${fmtInt(sector.count)} stocks`}</title>
                  <circle
                    className="map-node-ring"
                    cx={node.cx}
                    cy={node.cy}
                    r={node.r + 5}
                    fill="none"
                    stroke="var(--ink)"
                    strokeWidth="1.6"
                    opacity={0}
                  />
                  <circle
                    className="map-node-circle"
                    cx={node.cx}
                    cy={node.cy}
                    r={node.r}
                    fill={color}
                    stroke="var(--surface)"
                    strokeWidth="2.2"
                  />
                  <text
                    x={node.cx}
                    y={node.cy + 4}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize={node.r >= 20 ? '12' : '10.5'}
                    fontWeight="700"
                    style={{ fontFamily: 'var(--font-mono)', pointerEvents: 'none' }}
                    aria-hidden="true"
                  >
                    {fmtInt(sector.count)}
                  </text>
                  {node.label ? (
                    <text
                      className="map-node-label"
                      x={node.label.anchor === 'start' ? node.label.x + 1.5 : node.label.x + (node.label.rect.w - 1.5)}
                      y={node.label.y + 11}
                      textAnchor={node.label.anchor === 'start' ? 'start' : 'end'}
                      fill="var(--ink)"
                      fontSize="11.5"
                      fontWeight={isActive ? 700 : 600}
                      style={{ fontFamily: 'var(--font-sans)' }}
                      aria-hidden="true"
                    >
                      {node.name}
                    </text>
                  ) : null}
                </g>
              )
            })}
          </svg>
        </div>

        <div className="border-t border-line px-6 py-4">
          <p className="text-[12.5px] font-medium leading-[1.6] text-ink-2">
            {getSectorMapTakeaway(sectors)}
          </p>
          <p className="mt-1.5 text-[11px] leading-relaxed text-subtle">
            Bubble colour follows the one-day direction of the sector index (green up, red down,
            cobalt flat or unavailable). Sector returns use the official NSE sector index close; ≈
            marks an equal-weight average of member stocks when an index close was unavailable.
          </p>
        </div>
      </div>
    </div>
  )
}

export default SectorMap
