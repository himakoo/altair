import { ExternalLink } from 'lucide-react'
import { fmtDate, fmtDateTime, fmtInt } from '../lib/format.js'
import Calligraphy from './Calligraphy.jsx'
import LedWordmark from './LedWordmark.jsx'

const SOURCES = [
  {
    label: 'NSE Bhavcopy (UDiFF)',
    href: 'https://www.nseindia.com/all-reports',
    note: 'Daily end-of-day prices, highs and lows',
  },
  {
    label: 'NSE Index Closes',
    href: 'https://www.nseindia.com/all-reports',
    note: 'ind_close_all — benchmarks and sector indices',
  },
  {
    label: 'NSE Index Constituents',
    href: 'https://www.nseindia.com/market-data/live-equity-market',
    note: 'Current membership and official industry tags for tracked indices and stocks',
  },
  {
    label: 'BSE Bhavcopy (UDiFF)',
    href: 'https://www.bseindia.com/markets/marketinfo/bhavcopy',
    note: 'Mainboard closes for BSE-only companies in All India Equities',
  },
]

export default function Footer({ meta, onLearnClick }) {
  const year = new Date().getFullYear()

  return (
    <footer className="mt-16 bg-panel-strong text-on-strong sm:mt-20">
      <div className="h-1 w-full bg-cobalt" aria-hidden="true" />
      <div className="shell py-10 sm:py-12 lg:py-14">
        {/* Brand + signature */}
        <div className="flex flex-col gap-5 border-b border-white/10 pb-8 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
          <div className="min-w-0">
            <p className="flex items-center text-on-strong">
              <LedWordmark className="h-[26px] w-auto" />
              <span className="sr-only">ALTAIR</span>
            </p>
            <p className="mt-3 max-w-[44ch] text-[12.5px] leading-relaxed text-on-strong-muted">
              A personal end-of-day dashboard for NSE and BSE market breadth and a top-gainers
              screener — advances and declines, moving-average participation, week-over-week
              breadth, 52-week extremes, sector strength and 1-week plus 1, 3 and 6-month stock
              returns, computed from official NSE and BSE files. It updates itself after each
              weekday close.
            </p>
          </div>
          <div className="shrink-0 text-on-strong">
            <Calligraphy className="w-[min(64vw,286px)] text-on-strong" />
            <p className="mt-2 text-[11px] font-medium leading-none text-on-strong-muted">
              We see beyond the horizon.
            </p>
          </div>
        </div>

        {/* Three columns */}
        <div className="grid grid-cols-1 gap-8 pt-8 md:grid-cols-2 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-10">
          <div>
            <h2 className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-on-strong-muted">
              Data sources
            </h2>
            <ul className="mt-3.5 space-y-3">
              {SOURCES.map((source) => (
                <li key={source.label} className="text-[12px] leading-snug">
                  <a
                    href={source.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-on-strong underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white"
                  >
                    {source.label}
                    <ExternalLink size={11} aria-hidden="true" />
                  </a>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-on-strong-muted">
                    {source.note}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-on-strong-muted">
              Methodology notes
            </h2>
            <ul className="mt-3.5 space-y-2.5 text-[11.5px] leading-[1.65] text-on-strong-muted">
              <li>
                <span className="font-semibold text-on-strong">Two breadth universes.</span> All
                India Equities combines every NSE EQ-series company with BSE mainboard
                regular-settlement companies not listed on NSE, one company per ISIN; dual-listed
                companies use NSE prices and BSE-only companies use BSE prices. All NSE Equities
                covers every line in the NSE EQ series, including ETFs and funds. SME platforms,
                trade-to-trade scrips and fund/trust lines are outside All India Equities. NIFTY 50
                and NIFTY 500 are benchmarks for context, not universes.
              </li>
              <li>
                <span className="font-semibold text-on-strong">Current membership.</span> Sector
                aggregates use NSE’s current constituent lists applied across the available history
                — not point-in-time membership. Sector indicators require enough trading history
                before a stock is counted.
              </li>
              <li>
                <span className="font-semibold text-on-strong">Indicators describe the past.</span>{' '}
                Derived figures — advances/declines, 52-week highs/lows, moving-average breadth,
                week-over-week changes (1D/1W/1M session offsets), regime labels, the cumulative A/D
                line, sector aggregates and 1-week plus 1, 3 and 6-month stock returns — are computed
                from official files. No simulated values or manual uploads are used. See{' '}
                <a
                  href="#learn-title"
                  onClick={onLearnClick}
                  className="font-semibold text-on-strong underline decoration-white/30 underline-offset-2 hover:decoration-white"
                >
                  How to read this
                </a>{' '}
                for definitions.
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-on-strong-muted">
              Disclaimer
            </h2>
            <p className="mt-3.5 text-[11.5px] leading-[1.65] text-on-strong-muted">
              Altair is for personal information and educational purposes only. It is not
              investment advice, research, or a recommendation to buy or sell any security. Market
              data is believed to be accurate but is provided “as is”, may be revised or delayed by
              NSE or BSE, and past breadth readings do not guarantee future returns. Verify
              independently before acting. Not affiliated with or endorsed by NSE or BSE Ltd.
            </p>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-9 flex flex-col gap-2 border-t border-white/10 pt-5 text-[11px] leading-relaxed text-on-strong-muted lg:flex-row lg:items-center lg:justify-between lg:gap-6">
          <span>© {year} Altair · Personal use only</span>
          <span className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3 sm:gap-y-1 lg:justify-end">
            {meta?.generatedAt ? (
              <span>Last computed {fmtDateTime(meta.generatedAt)}</span>
            ) : null}
            {meta?.generatedAt && meta?.tradingDaysStored ? (
              <span className="hidden text-white/25 sm:inline" aria-hidden="true">
                ·
              </span>
            ) : null}
            {meta?.tradingDaysStored ? (
              <span>
                {fmtInt(meta.tradingDaysStored)} sessions stored since{' '}
                {fmtDate(meta.priceHistoryStart)}
              </span>
            ) : null}
            <span className="hidden text-white/25 lg:inline" aria-hidden="true">
              ·
            </span>
            <span>Source data © National Stock Exchange of India Ltd. and BSE Ltd. · End-of-day only</span>
          </span>
        </div>
      </div>
    </footer>
  )
}
