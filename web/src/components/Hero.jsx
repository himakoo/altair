import { fmtDate, fmtInt, fmtNum, fmtSigned } from '../lib/format.js'
import { getVerdict } from '../lib/insights.js'
import { heroTone } from '../lib/tone.js'
import BreadthCompass from './BreadthCompass.jsx'
import Calligraphy from './Calligraphy.jsx'

function heroDot(toneValue) {
  if (toneValue === 'bullish') return 'bg-up-on-hero'
  if (toneValue === 'bearish') return 'bg-down-on-hero'
  if (toneValue === 'amber' || toneValue === 'neutral') return 'bg-amber-on-hero'
  return 'bg-white'
}

function Benchmark({ label, data }) {
  const hasClose = data && data.close !== null && data.close !== undefined
  const change = data?.changePct
  const direction =
    change === null || change === undefined ? '' : change > 0 ? 'up' : change < 0 ? 'down' : 'unchanged'
  const aria = hasClose
    ? `${label}: ${fmtNum(data.close, 2)}, ${direction} ${fmtNum(Math.abs(change ?? 0), 2)} percent`
    : `${label}: close unavailable`

  return (
    <div className="min-w-0" role="group" aria-label={aria}>
      <p className="text-[11px] font-medium leading-none text-hero-muted">{label}</p>
      <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 leading-none">
        <span className="num font-mono text-[14px] font-semibold tracking-[-0.02em] text-white">
          {hasClose ? fmtNum(data.close, 2) : '—'}
        </span>
        <span className={`num font-mono text-[11.5px] font-semibold ${heroTone(change)}`}>
          {hasClose ? fmtSigned(change, 2, '%') : ''}
        </span>
      </p>
    </div>
  )
}

export default function Hero({ active, benchmark, meta }) {
  const verdict = getVerdict(active)
  const c = active.current
  const asOf = meta?.asOf

  return (
    <section
      className="on-hero relative overflow-hidden bg-hero text-hero-ink"
      aria-labelledby="verdict-title"
    >
      {/* Quiet orbital geometry behind the compass on wide screens. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-[220px] top-1/2 hidden h-[720px] w-[720px] -translate-y-1/2 rounded-full border border-white/[0.09] lg:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-[330px] top-1/2 hidden h-[980px] w-[980px] -translate-y-1/2 rounded-full border border-white/[0.05] lg:block"
      />

      <div className="shell relative pb-7 pt-7 sm:pb-10 sm:pt-11 lg:pb-10 lg:pt-14">
        <div className="grid grid-cols-1 gap-x-10 gap-y-5 sm:gap-y-6 lg:grid-cols-[minmax(0,1.12fr)_minmax(360px,0.88fr)] lg:grid-rows-[auto_auto_auto] lg:gap-x-12 xl:gap-x-16">
          {/* Verdict */}
          <div className="order-1 min-w-0 lg:order-none lg:col-start-1 lg:row-start-1">
            <span className="hero-rise inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-[12px] font-semibold leading-none text-white">
              <span className={`h-2 w-2 rounded-full ${heroDot(verdict.tone)}`} aria-hidden="true" />
              {verdict.label}
            </span>

            <h1 id="verdict-title" className="mt-4 sm:mt-6">
              <span className="hero-rise block font-display text-[clamp(44px,12.4vw,72px)] font-bold leading-[0.92] tracking-[-0.045em] text-white sm:text-[clamp(61px,8.5vw,93px)] lg:text-[clamp(67px,5.6vw,99px)]">
                {verdict.headline}
              </span>
              <span
                className="hero-rise mt-3.5 block max-w-[34ch] font-display text-[clamp(19px,4.8vw,24px)] font-normal leading-[1.18] tracking-[-0.022em] text-white sm:mt-4 sm:text-[25px] lg:text-[27px]"
                style={{ '--rise-delay': '90ms' }}
              >
                {verdict.sentence}
              </span>
            </h1>

            <p
              className="hero-rise mt-3.5 max-w-[46ch] text-[13px] leading-[1.55] text-hero-muted sm:mt-4 sm:text-sm"
              style={{ '--rise-delay': '150ms' }}
            >
              {verdict.supporting}
            </p>
          </div>

          {/* Dominant breadth graphic */}
          <div
            className="hero-rise order-3 min-w-0 lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center"
            style={{ '--rise-delay': '200ms' }}
          >
            <div className="mx-auto w-full max-w-[336px] rounded-[26px] p-0 text-white sm:max-w-[390px] dark:bg-[var(--hero-stage)] dark:p-4 sm:dark:p-5 lg:max-w-[500px] lg:dark:p-6">
              <BreadthCompass
                pct50={c.pct50}
                pct200={c.pct200}
                regimeLabel={verdict.label}
              />
            </div>
          </div>

          {/* Calligraphic signature */}
          <div
            className="hero-rise order-4 min-w-0 lg:order-none lg:col-start-1 lg:row-start-2 lg:self-end"
            style={{ '--rise-delay': '260ms' }}
          >
            <div className="flex flex-col items-start gap-2 text-white sm:flex-row sm:items-end sm:gap-4">
              <Calligraphy className="w-[min(62vw,268px)] shrink-0 text-white sm:w-[300px] lg:w-[330px]" />
              <span className="text-[11px] font-medium leading-tight text-hero-muted sm:pb-0.5">
                We see beyond the horizon.
              </span>
            </div>
          </div>

          {/* Benchmark tape — placed directly under the verdict on phones
              (CSS order) so both benchmarks stay above the fold. */}
          <div
            className="hero-rise order-2 border-t border-white/20 pt-4 lg:order-none lg:col-span-2 lg:col-start-1 lg:row-start-3 lg:mt-2"
            style={{ '--rise-delay': '320ms' }}
          >
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium leading-none text-hero-muted">
                <span>All NSE equities</span>
                <span aria-hidden="true">·</span>
                <span>{fmtInt(active.count)} stocks</span>
                <span aria-hidden="true">·</span>
                <time dateTime={asOf || undefined}>Session close {fmtDate(asOf)}</time>
              </p>
              <div className="grid grid-cols-2 gap-x-5 gap-y-1 sm:flex sm:items-center sm:gap-9">
                <Benchmark label="NIFTY 50" data={benchmark?.nifty50} />
                <Benchmark label="NIFTY 500" data={benchmark?.nifty500} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
