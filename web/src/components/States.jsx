import { AlertTriangle, RefreshCw } from 'lucide-react'
import LedWordmark from './LedWordmark.jsx'

function StateBrand() {
  return (
    <header className="shell flex h-16 items-center justify-between">
      <span className="inline-flex items-center text-ink">
        <LedWordmark className="h-[24px] w-auto sm:h-[27px]" />
        <span className="sr-only">ALTAIR</span>
      </span>
      <span className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-subtle">
        NSE + BSE Equities
      </span>
    </header>
  )
}

export function LoadingState() {
  return (
    <div className="min-h-screen bg-canvas text-ink" role="status" aria-live="polite" aria-busy="true">
      <StateBrand />

      {/* Hero skeleton echoing the cobalt stage and compass */}
      <div className="relative overflow-hidden bg-hero text-hero-ink">
        <div className="shell pb-7 pt-7 sm:pb-10 sm:pt-11 lg:pb-10 lg:pt-14" aria-hidden="true">
          <div className="grid grid-cols-1 gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1.12fr)_minmax(360px,0.88fr)] lg:items-center">
            <div>
              <div className="h-8 w-36 animate-pulse rounded-full bg-white/15" />
              <div className="mt-5 h-14 w-[86%] animate-pulse rounded-xl bg-white/20 sm:h-20 sm:w-[78%]" />
              <div className="mt-3 h-14 w-[72%] animate-pulse rounded-xl bg-white/12 sm:h-16" />
              <div className="mt-4 h-4 w-[84%] max-w-[380px] animate-pulse rounded bg-white/12" />
              <div className="mt-2 h-4 w-[64%] max-w-[290px] animate-pulse rounded bg-white/10" />
              <div className="mt-7 h-12 w-[min(62vw,268px)] animate-pulse rounded-lg bg-white/15" />
            </div>
            <div className="mx-auto w-full max-w-[300px] sm:max-w-[350px] lg:max-w-[430px]">
              <div className="aspect-[420/292] w-full animate-pulse rounded-[26px] border border-white/15 bg-white/10 dark:bg-[var(--hero-stage)]" />
              <div className="mt-4 h-4 w-48 mx-auto animate-pulse rounded bg-white/12" />
            </div>
          </div>
          <div className="mt-7 flex flex-col gap-4 border-t border-white/20 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="h-4 w-56 animate-pulse rounded bg-white/12" />
            <div className="flex gap-8">
              <div className="h-8 w-28 animate-pulse rounded bg-white/12" />
              <div className="h-8 w-28 animate-pulse rounded bg-white/12" />
            </div>
          </div>
        </div>
        <span className="sr-only">Loading Altair market breadth data…</span>
      </div>

      <div className="shell pb-16 pt-10 sm:pt-14 lg:pt-16" aria-hidden="true">
        <div className="h-9 w-56 animate-pulse rounded-lg bg-chip" />
        <div className="mt-3 h-4 w-[min(100%,420px)] animate-pulse rounded bg-chip" />
        <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
          <div className="h-[330px] animate-pulse rounded-[24px] bg-panel-strong/95 md:col-span-2 lg:col-span-6 lg:row-span-2 lg:h-full lg:min-h-[430px]" />
          <div className="h-[190px] animate-pulse rounded-[24px] border border-line bg-surface lg:col-span-3" />
          <div className="h-[190px] animate-pulse rounded-[24px] border border-line bg-surface lg:col-span-3" />
          <div className="h-[160px] animate-pulse rounded-[24px] border border-line bg-surface md:col-span-2 lg:col-span-6" />
        </div>
        <div className="mt-12 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="h-9 w-60 animate-pulse rounded-lg bg-chip" />
          <div className="h-12 w-full animate-pulse rounded-full bg-chip sm:w-[310px]" />
        </div>
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
          <div className="h-[320px] animate-pulse rounded-[24px] border border-line bg-surface lg:col-span-7" />
          <div className="h-[320px] animate-pulse rounded-[24px] border border-line bg-surface lg:col-span-5" />
        </div>
        <p className="mt-8 text-center text-[12px] font-medium text-muted">
          Loading Altair market breadth…
        </p>
      </div>
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <StateBrand />
      <main className="shell flex items-center justify-center pb-20 pt-10 sm:pt-16">
        <div

          className="w-full max-w-[520px] rounded-[26px] border border-line bg-surface p-6 text-center shadow-[var(--shadow-soft)] sm:p-9"
          role="alert"
          aria-live="assertive"
        >
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-down-soft text-down">
            <AlertTriangle size={20} aria-hidden="true" />
          </span>
          <p className="mt-4 font-mono text-[10px] font-medium tracking-[0.08em] text-subtle">
            DATA UNAVAILABLE
          </p>
          <h1 className="mt-2 font-display text-[clamp(29px,6vw,38px)] font-bold leading-[1] tracking-[-0.035em] text-ink">
            Couldn’t load the breadth data
          </h1>
          <p className="mx-auto mt-3 max-w-[42ch] text-[13px] leading-relaxed text-muted">
            Altair reads a single file,{' '}
            <code className="rounded-md bg-chip px-1.5 py-0.5 font-mono text-[11.5px] text-ink">
              data/data.json
            </code>
            , which could not be fetched{message ? ` (${message})` : ''}. Nothing is shown rather
            than displaying stale or incomplete figures.
          </p>
          <button
            type="button"
            onClick={onRetry || (() => window.location.reload())}
            className="press mt-5 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-cobalt px-6 text-[13px] font-semibold text-white hover:bg-cobalt-strong dark:bg-[#2140ff] dark:text-white dark:hover:bg-[#3552ff]"
          >
            <RefreshCw size={15} strokeWidth={2.4} aria-hidden="true" />
            Try again
          </button>
          <p className="mt-4 text-[11px] leading-relaxed text-subtle">
            If this keeps happening, the daily data update may still be running or the file may be
            temporarily unavailable. Past sessions are not estimated or filled in.
          </p>
        </div>
      </main>
    </div>
  )
}
