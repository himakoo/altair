import { useCallback, useEffect, useRef, useState } from 'react'
import BreadthHistory from './components/BreadthHistory.jsx'
import Education from './components/Education.jsx'
import Footer from './components/Footer.jsx'
import Hero from './components/Hero.jsx'
import InstrumentGrid from './components/InstrumentGrid.jsx'
import NiftyChart from './components/NiftyChart.jsx'
import Screener from './components/Screener.jsx'
import SectorStrength from './components/SectorStrength.jsx'
import { ErrorState, LoadingState } from './components/States.jsx'
import TopNav from './components/TopNav.jsx'
import WeekInBreadth from './components/WeekInBreadth.jsx'

// data.json is published next to index.html by the Python ETL and copied into
// the build by Vite (web/public/data -> dist/data). The BASE_URL-relative path
// works under any sub-path, including https://<user>.github.io/<repo>/.
const DATA_URL = `${import.meta.env.BASE_URL}data/data.json`
const SCREENER_URL = `${import.meta.env.BASE_URL}data/screener.json`
const THEME_KEY = 'altair-theme'
const UNIVERSE_KEY = 'altair-universe'
const UNIVERSE_KEYS = ['india', 'all']
const THEME_COLOR = { light: '#f2f2ee', dark: '#07090e' }

function readInitialUniverse() {
  try {
    const saved = window.localStorage.getItem(UNIVERSE_KEY)
    if (saved === 'india' || saved === 'all') return saved
  } catch {
    /* storage blocked — fall back to the default NSE universe */
  }
  return 'all'
}

function prefersDark() {
  return typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false
}

function readInitialTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') {
      return { theme: saved, override: true }
    }
  } catch {
    /* storage blocked — follow the system preference */
  }
  return { theme: prefersDark() ? 'dark' : 'light', override: false }
}

/* Views live behind plain hash links (#dashboard / #screener), so deep links
   and the back button work without a router and under any Pages sub-path. */
function readInitialView() {
  if (typeof window === 'undefined') return 'dashboard'
  return window.location.hash === '#screener' ? 'screener' : 'dashboard'
}

export default function App() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [screener, setScreener] = useState(null)
  const [screenerError, setScreenerError] = useState(null)
  const screenerRequest = useRef(null)
  const [view, setView] = useState(readInitialView)
  const [universe, setUniverse] = useState(readInitialUniverse)
  const [pendingAnchor, setPendingAnchor] = useState(null)
  const initialTheme = useRef(null)
  if (initialTheme.current === null) initialTheme.current = readInitialTheme()
  const [theme, setTheme] = useState(initialTheme.current.theme)
  const hasOverride = useRef(initialTheme.current.override)

  /* Apply the resolved theme and keep the browser chrome colour in step. */
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.style.colorScheme = theme
    const metas = document.querySelectorAll('meta[name="theme-color"]')
    if (metas.length > 0) {
      const primary = metas[0]
      primary.removeAttribute('media')
      primary.setAttribute('content', THEME_COLOR[theme] || THEME_COLOR.light)
      for (let i = 1; i < metas.length; i += 1) metas[i].remove()
    }
  }, [theme])

  /* Until the visitor toggles the switch, follow live OS preference changes. */
  useEffect(() => {
    if (!window.matchMedia) return undefined
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (event) => {
      if (!hasOverride.current) setTheme(event.matches ? 'dark' : 'light')
    }
    if (query.addEventListener) query.addEventListener('change', handleChange)
    else query.addListener(handleChange)
    return () => {
      if (query.removeEventListener) query.removeEventListener('change', handleChange)
      else query.removeListener(handleChange)
    }
  }, [])

  /* Keep the active view in step with the URL fragment (#dashboard / #screener).
     Other fragments such as the skip link's #main or in-page anchors are ignored. */
  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash
      if (hash === '#screener') {
        setView('screener')
        window.scrollTo(0, 0)
      } else if (hash === '#dashboard' || hash === '') {
        setView('dashboard')
        window.scrollTo(0, 0)
      }
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    document.title = view === 'screener' ? 'Screener · Altair' : 'Altair'
  }, [view])

  /* The footer's "How to read this" link points at a dashboard section; when
     it is clicked from the screener, switch tabs first and then scroll. */
  useEffect(() => {
    if (view !== 'dashboard' || !pendingAnchor) return
    const target = document.getElementById(pendingAnchor)
    if (target) target.scrollIntoView()
    setPendingAnchor(null)
  }, [view, pendingAnchor])

  /* Fetch the static payload. A retry simply increments the attempt counter. */
  useEffect(() => {
    let cancelled = false
    setError(null)
    fetch(DATA_URL, { cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json()
      })
      .then((json) => {
        if (cancelled) return
        if (!json || !json.meta || !json.universes || !json.universes.all) {
          throw new Error('unexpected data format')
        }
        setData(json)
      })
      .catch((err) => {
        if (!cancelled) {
          setData(null)
          setError(err?.message || String(err))
        }
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  /* Stock-level screener.json is fetched only when the Screener tab or a sector
     detail dialog needs it, so the dashboard payload stays small. */
  const loadScreener = useCallback(() => {
    if (screenerRequest.current) return screenerRequest.current
    setScreenerError(null)
    const request = fetch(SCREENER_URL, { cache: 'no-store' })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json()
      })
      .then((json) => {
        if (!json || !Array.isArray(json.stocks)) throw new Error('unexpected data format')
        setScreener(json)
        return json
      })
      .catch((err) => {
        setScreenerError(err?.message || String(err))
        screenerRequest.current = null
        return null
      })
    screenerRequest.current = request
    return request
  }, [])

  const toggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark'
    hasOverride.current = true
    try {
      window.localStorage.setItem(THEME_KEY, next)
    } catch {
      /* private mode: the choice holds for this visit only */
    }
    setTheme(next)
  }, [theme])

  const retry = useCallback(() => {
    setError(null)
    setAttempt((value) => value + 1)
  }, [])

  const selectUniverse = useCallback((next) => {
    if (!UNIVERSE_KEYS.includes(next)) return
    setUniverse(next)
    try {
      window.localStorage.setItem(UNIVERSE_KEY, next)
    } catch {
      /* private mode: the choice holds for this visit only */
    }
  }, [])

  const handleLearnLink = useCallback(
    (event) => {
      if (view !== 'screener') return
      event.preventDefault()
      setView('dashboard')
      setPendingAnchor('learn-title')
      try {
        window.history.pushState(
          null,
          '',
          `${window.location.pathname}${window.location.search}#dashboard`,
        )
      } catch {
        /* history unavailable: the view still switches for this visit */
      }
    },
    [view],
  )

  if (error) {
    return <ErrorState message={error} onRetry={retry} />
  }

  if (!data) {
    return <LoadingState />
  }

  // Two breadth universes share the dashboard: All India Equities (NSE + BSE
  // companies, ISIN-deduplicated) and the original All NSE Equities series.
  const activeKey = data.universes[universe] ? universe : 'all'
  const active = data.universes[activeKey]

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <TopNav
        asOf={data.meta?.asOf}
        theme={theme}
        onToggleTheme={toggleTheme}
        view={view}
      />

      <main id="main" tabIndex={-1} className="outline-none">
        {/* The inactive view keeps a hidden anchor so both header fragment
            links resolve on either view. */}
        {view === 'screener' ? (
          <>
            <span id="dashboard" hidden />
            <span id="learn-title" hidden />
            <Screener
              sectors={data.sectors}
              meta={data.meta}
              screener={screener}
              screenerError={screenerError}
              loadScreener={loadScreener}
            />
          </>
        ) : (
          <div id="dashboard">
            <span id="screener" hidden />
            <Hero
              active={active}
              universes={data.universes}
              universe={activeKey}
              onUniverseChange={selectUniverse}
              benchmark={data.benchmark}
              meta={data.meta}
            />

            <div className="shell pb-4 sm:pb-6">
              <NiftyChart history={active.history} />
              <InstrumentGrid active={active} history={active.history} meta={data.meta} />
              <WeekInBreadth history={active.history} meta={data.meta} label={active.label} />
              <BreadthHistory history={active.history} label={active.label} />
              <SectorStrength
                sectors={data.sectors}
                meta={data.meta}
                current={active.current}
                benchmark={data.benchmark}
                screener={screener}
                screenerError={screenerError}
                loadScreener={loadScreener}
              />
              <Education meta={data.meta} label={active.label} />
            </div>
          </div>
        )}
      </main>

      <Footer meta={data.meta} onLearnClick={handleLearnLink} />
    </div>
  )
}
