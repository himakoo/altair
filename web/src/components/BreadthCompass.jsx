import { clampPct, fmtPct } from '../lib/format.js'

/* Geometry: a 270° dial running from 0 at bottom-left to 100 at bottom-right. */
const CX = 210
const CY = 163
const R_OUTER = 136
const R_INNER = 108
const START = 135
const SWEEP = 270
const TRACK = 13

const BANDS = [
  { from: 0, to: 40, fill: 'rgba(255,255,255,0.16)' },
  { from: 40, to: 60, fill: 'rgba(255,255,255,0.26)' },
  { from: 60, to: 100, fill: 'rgba(255,255,255,0.36)' },
]

const TICKS = [0, 40, 60, 100]

function angleFor(value) {
  return START + (clampPct(value) / 100) * SWEEP
}

function polar(radius, degrees) {
  const radians = (degrees * Math.PI) / 180
  return [CX + radius * Math.cos(radians), CY + radius * Math.sin(radians)]
}

function arcPath(radius, from, to) {
  const [x1, y1] = polar(radius, angleFor(from))
  const [x2, y2] = polar(radius, angleFor(to))
  const largeArc = ((to - from) / 100) * SWEEP > 180 ? 1 : 0
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}

const OUTER_TRACK = arcPath(R_OUTER, 0, 100)
const INNER_TRACK = arcPath(R_INNER, 0, 100)

export default function BreadthCompass({ pct50, pct200, regimeLabel }) {
  const has50 = pct50 !== null && pct50 !== undefined && !Number.isNaN(pct50)
  const has200 = pct200 !== null && pct200 !== undefined && !Number.isNaN(pct200)
  const v50 = has50 ? clampPct(pct50) : 0
  const v200 = has200 ? clampPct(pct200) : 0

  const outerTip = has50 ? polar(R_OUTER, angleFor(v50)) : null
  const innerTip = has200 ? polar(R_INNER, angleFor(v200)) : null

  const summary = [
    `Breadth compass for ${regimeLabel || 'the current regime'}.`,
    has50 ? `${fmtPct(pct50, 1)} of stocks trade above their 50-day average.` : '50-day participation is unavailable.',
    has200 ? `${fmtPct(pct200, 1)} trade above their 200-day average.` : '200-day participation is unavailable.',
    'Regime bands: below 40 weak, 40 to 60 mixed, above 60 broad.',
  ].join(' ')

  return (
    <div className="w-full">
      <svg
        viewBox="0 0 420 292"
        className="mx-auto block h-auto w-full max-w-[430px] overflow-visible"
        role="img"
        aria-label={summary}
      >
        {/* Regime-band tracks */}
        {[R_OUTER, R_INNER].map((radius) => (
          <g key={radius}>
            <path
              d={radius === R_OUTER ? OUTER_TRACK : INNER_TRACK}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth={TRACK}
              strokeLinecap="round"
            />
            {BANDS.map((band) => (
              <path
                key={band.from}
                d={arcPath(radius, band.from, band.to)}
                fill="none"
                stroke={band.fill}
                strokeWidth={TRACK}
                strokeLinecap="butt"
              />
            ))}
          </g>
        ))}

        {/* Dial ticks and scale labels */}
        {TICKS.map((tick) => {
          const [x1, y1] = polar(R_OUTER + 9, angleFor(tick))
          const [x2, y2] = polar(R_OUTER + 14, angleFor(tick))
          const [tx, ty] = polar(R_OUTER + 27, angleFor(tick))
          return (
            <g key={tick}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="rgba(255,255,255,0.55)"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <text
                x={tx}
                y={ty + 3.5}
                textAnchor="middle"
                fill="rgba(255,255,255,0.84)"
                fontSize="10.5"
                fontWeight="600"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {tick}
              </text>
            </g>
          )
        })}

        {/* 200-DMA arc (inner) */}
        {has200 && v200 > 0 && (
          <path
            d={arcPath(R_INNER, 0, v200)}
            fill="none"
            stroke="#B9C9FF"
            strokeWidth={TRACK}
            strokeLinecap="round"
            pathLength="100"
            className="compass-arc"
            style={{ '--arc': v200, '--arc-delay': '320ms' }}
          />
        )}
        {/* 50-DMA arc (outer) */}
        {has50 && v50 > 0 && (
          <path
            d={arcPath(R_OUTER, 0, v50)}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={TRACK}
            strokeLinecap="round"
            pathLength="100"
            className="compass-arc"
            style={{ '--arc': v50, '--arc-delay': '160ms' }}
          />
        )}

        {/* Reading markers */}
        {innerTip && (
          <g className="compass-pulse compass-dot">
            <circle cx={innerTip[0]} cy={innerTip[1]} r="6" fill="#B9C9FF" stroke="#1731E0" strokeWidth="2.4" />
          </g>
        )}
        {outerTip && (
          <g className="compass-pulse compass-dot" style={{ animationDelay: '1.02s' }}>
            <circle cx={outerTip[0]} cy={outerTip[1]} r="7" fill="#FFFFFF" stroke="#1731E0" strokeWidth="2.6" />
          </g>
        )}

        {/* Centre: regime + headline reading */}
        <g className="compass-pulse" style={{ animationDelay: '0.85s' }}>
          <text
            x={CX}
            y={CY - 46}
            textAnchor="middle"
            fill="rgba(255,255,255,0.88)"
            fontSize="13"
            fontWeight="650"
            letterSpacing="0.01em"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            {regimeLabel || 'Market breadth'}
          </text>
          <text
            x={CX}
            y={CY + 14}
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="58"
            fontWeight="700"
            letterSpacing="-0.045em"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {has50 ? fmtPct(pct50, 1) : '—'}
          </text>
          <text
            x={CX}
            y={CY + 37}
            textAnchor="middle"
            fill="rgba(255,255,255,0.85)"
            fontSize="11.5"
            fontWeight="500"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            above the 50-day average
          </text>
        </g>
      </svg>

      <div className="mt-1 flex flex-wrap items-center justify-center gap-x-6 gap-y-1.5 text-[12px] leading-none text-white/85">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-[3px] w-5 rounded-full bg-white" aria-hidden="true" />
          50-DMA <strong className="num font-mono text-[11.5px] font-semibold text-white">{fmtPct(pct50, 1)}</strong>
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-[3px] w-5 rounded-full bg-[#B9C9FF]" aria-hidden="true" />
          200-DMA <strong className="num font-mono text-[11.5px] font-semibold text-white">{fmtPct(pct200, 1)}</strong>
        </span>
      </div>
      <p className="mt-2 text-center text-[10.5px] leading-none text-white/85">
        Regime bands: weak &lt;40 · mixed 40–60 · broad &gt;60
      </p>
    </div>
  )
}
