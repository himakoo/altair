import { ChartSpline, Moon, Sun, Trophy } from 'lucide-react'
import { fmtDate } from '../lib/format.js'
import LedWordmark from './LedWordmark.jsx'

const VIEWS = [
  { key: 'dashboard', label: 'Dashboard', Icon: ChartSpline },
  { key: 'screener', label: 'Screener', Icon: Trophy },
]

function ViewTabs({ view, className = '' }) {
  return (
    <nav aria-label="Altair views" className={className}>
      <div className="grid grid-cols-2 gap-1 rounded-full border border-line bg-surface-2 p-[3px]">
        {VIEWS.map(({ key, label, Icon }) => {
          const active = view === key
          return (
            <a
              key={key}
              href={`#${key}`}
              aria-current={active ? 'page' : undefined}
              className={`press inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[12.5px] font-semibold leading-none sm:h-9 sm:px-4 ${
                active
                  ? 'bg-panel-strong text-on-strong shadow-[var(--shadow-soft)]'
                  : 'text-muted hover:bg-surface hover:text-ink'
              }`}
            >
              <Icon size={14} strokeWidth={2.2} aria-hidden="true" />
              {label}
            </a>
          )
        })}
      </div>
    </nav>
  )
}

export default function TopNav({ asOf, theme, onToggleTheme, view = 'dashboard' }) {
  const nextLabel = theme === 'dark' ? 'Switch to light edition' : 'Switch to dark edition'
  return (
    <header
      className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur-md supports-[backdrop-filter]:bg-canvas/88"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="shell flex h-[56px] items-center justify-between gap-[10px] sm:grid sm:h-[64px] sm:grid-cols-[1fr_auto_1fr] sm:gap-4">
        <a
          href="#main"
          className="inline-flex shrink-0 items-center justify-self-start text-ink transition-colors hover:text-cobalt"
        >
          <LedWordmark className="h-[24px] w-auto sm:h-[27px]" />
          <span className="sr-only">ALTAIR</span>
        </a>

        <ViewTabs view={view} className="hidden sm:block" />

        <div className="flex items-center gap-[8px] justify-self-end sm:gap-[14px]">
          <p
            className="flex items-baseline gap-[6px] whitespace-nowrap text-[11.5px] leading-none text-muted"
            title="Latest NSE end-of-day trading session in the dataset"
          >
            <span className="hidden sm:inline">Data as of</span>
            <span className="sm:hidden">As of</span>
            <time
              dateTime={asOf || undefined}
              className="num font-mono text-[11px] font-medium tracking-[-0.01em] text-ink sm:text-[11.5px]"
            >
              {fmtDate(asOf)}
            </time>
          </p>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={nextLabel}
            title={nextLabel}
            className="press inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-2"
          >
            {theme === 'dark' ? (
              <Sun size={17} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Moon size={17} strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Phones: the view switch gets its own full-width row under the brand. */}
      <div className="shell pb-2.5 sm:hidden">
        <ViewTabs view={view} />
      </div>
    </header>
  )
}
