# Altair

**نُبْصِرُ مَا وَرَاءَ الْأُفُق** — *Nubṣiru mā warāʾa al-ufuq* — “We see beyond the horizon.”

Altair is a phone-first, single-page end-of-day dashboard for the Indian stock
market. It reads one static payload computed from official NSE and BSE files and
answers three evening questions: **how broad was today’s move, how has breadth
moved over the past week, and which sectors are really participating?** and — on
its **Screener** tab — **which stocks are leading over 1, 3 and 6 months?** It
runs for free on GitHub Actions and GitHub Pages.

New to GitHub? Follow the click-by-click **[SETUP_GUIDE.md](SETUP_GUIDE.md)**.

**Live:** <https://himakoo.github.io/altair/> · **Screener:** <https://himakoo.github.io/altair/#screener>
(any repository or sub-path works — the build is fully relative).

---

## What it shows

Altair reports **two switchable breadth universes**:

- **All India Equities** — every NSE EQ-series *company* plus every BSE mainboard
  regular-settlement company not listed on NSE (BSE groups A, B and X), one
  company per ISIN. Dual-listed companies are counted once using NSE prices;
  BSE-only companies use BSE prices. SME platforms, trade-to-trade scrips and
  fund/trust lines are outside this universe.
- **All NSE Equities** — every line in the NSE EQ series, one line per symbol
  (including ETFs and funds).

The universe switch lives in the hero and the choice is saved per device.
NIFTY 50 and NIFTY 500 appear as compact benchmarks, not as switchable
universes.

| Area | Details |
| --- | --- |
| Sticky header | **ALTAIR** wordmark drawn as a square-pixel LED matrix, **Dashboard / Screener** view tabs (`#dashboard` / `#screener`, deep-linkable, phone tabs on their own row), session date and light/dark edition toggle (saved per device; follows the system edition until you choose) |
| Hero | **Universe switch** (All India Equities · All NSE Equities), headline verdict and regime pill (Bullish Breadth · Mixed Breadth · Bearish Breadth · Narrow Rally · Fragile Rebound), **Breadth Compass** with 0–100 participation arcs and regime bands, the calligraphic signature, and a compact benchmark tape with NIFTY 50, NIFTY 500, stock count and session date — kept above the fold on phones |
| NIFTY 50 daily chart (top of page) | Full-width card directly under the hero, before Today’s tape: the official NIFTY 50 close for the **last 30 stored trading sessions** as a cobalt area chart with evenly spaced date ticks. Headline close, day change in points and percent, 30-session change versus the close before the window, and the window’s highest and lowest closes with dates. Hover, tap or drag for a per-session tooltip (date, close, day change) and open **View daily closes as a table** for all 30 readings, newest first. Sessions without an official index close are skipped (never filled); short or empty history degrades to honest dashes and notes |
| Today’s tape | Asymmetric instrument grid with a **Comparison window** control (**1D · 1W · 1M**, default **1W** = 5 stored trading sessions earlier; 1D = 1, 1M = 22) driving one delta badge on every card: **Advance vs Decline** (counts, shares, split bar, A/D ratio, net advances, unchanged, net-advances delta in stocks) · **% above 50-DMA** (delta in percentage points, numerator/denominator, 20/80 advisory gauge) · **% above 200-DMA** (delta in pp, 3-zone gauge, long-term regime label) · **52-week highs vs lows** (net H−L, its delta in stocks, 10-session diverging sparkline). All four cards carry a **10-session sparkline** of the last ten stored sessions (net advances, 50-DMA and 200-DMA as line sparklines; net H−L as diverging bars) |
| This week in breadth | Directly under the tape cards: the last **6 stored sessions** (the latest session plus its five-session baseline) for the selected universe — net advances, % above 50-DMA, % above 200-DMA and net 52W H−L — as a real table on tablet/desktop and stacked mini-cards on phones. Shows each reading’s **Δ 1W** (latest vs five stored sessions earlier; pp for the two percentage metrics, stocks for the two net counts), an overall chip averaging the two pp deltas, a data-derived takeaway, and the **Strengthening / Weakening / Stable** read: Δ ≥ +2.0 pp Strengthening, Δ ≤ −2.0 pp Weakening, otherwise Stable |
| Market internals | One **1W / 1M / 3M / 6M / 1Y** timeframe control (**1W = 6 stored sessions**, then ≈22 / 66 / 126 / 252 stored sessions, default 6M) drives four charts: **Participation trend** (50-DMA and 200-DMA shares with 20/80 bands), **Daily A/D pressure** (net advances bars), **Cumulative A/D line** (zero-based running total) and **52-week highs vs lows** (mirrored bars + net line). Short windows show a dot on every session (and capped bar widths). Every chart has a custom tooltip (with NIFTY 50 close where relevant), a data-derived takeaway, a text alternative and an expandable data table |
| Sector strength | Auto-generated factual callouts, then the **15 tracked NSE sectoral indices** (Bank, IT, Auto, Pharma, FMCG, Metal, Energy, Realty, Infra, PSU Bank, Media, Healthcare, Financial Services, Consumer Durables, Oil & Gas) in three forms: **Sector Map** on tablet/desktop (x = % above 50-DMA, y = 3M return, bubble size = stock count, colour = 1D direction, guides at 50% and 0%, collision-free labels), **Sector Pulse** on phones (ranked horizontal 3M bars with 1D diamond markers, 1D and 1W returns, the Δ 50-DMA · 1W badge, two participation meters and a tiny 22-session 50-DMA sparkline), and a **league table** (default 3M return descending; sortable by every column including **1W Return** and **Δ % > 50-DMA (1W)**; compact ranked rows on phones/tablets, full `aria-sort` table on desktop; nulls always sort last). Selecting any sector opens an accessible detail sheet |
| Sector detail | Summary strip (A/D split, 50-DMA and 200-DMA gauges with the Δ 50-DMA · 1W read, 52W highs/lows) followed by every stock in the sector ranked by 3M return — with a diverging 3M bar, symbol, name, latest close, 1D change, 1W return, and compact status marks (`>50`, `>200`, `52H`, `52L`). Header pills show 1D, 1W and 3M returns. Opened from the Screener, the selected stock is scrolled into view and marked `Screened`. Missing readings (including 1W returns) are shown as `—`, never filled |
| Screener (separate tab) | **Top gainers** for **1 month · 3 months · 6 months** across **every NSE EQ-series stock** (about 2,830 at present, loaded from `data/screener.json`). Each stock carries its 1W/1M/3M/6M returns, close, 1D change, trend marks, official NSE industry tag where published (including Healthcare and Textiles) or **Other / Unclassified**, and its membership in the 15 tracked sector indices. Each window has its own base session, a data-derived takeaway (leader, stocks up/down, median return), search by symbol or company, and an **industry filter**. Ranks are overall for the window and stay fixed while filtering; the top 25 show first with **Show 25 more** up to the full list. Rows show rank, symbol, company, industry, close, 1D change, window return with bar and trend marks; selecting a row that belongs to a tracked sector index opens its sector sheet with that stock highlighted and scrolled into view. Stocks missing the selected window’s return are excluded and counted, never filled |
| How to read this | Compact topic index and accordion reference (all topics closed by default) covering every metric, week-over-week breadth (1W = 5 sessions, 1D/1W/1M offsets, the ±2.0 pp Strengthening/Weakening rule), regime rules, chart reading, the sector views, methodology and limitations |
| Footer | Altair wordmark, calligraphy, data sources, methodology notes, disclaimer, last computed time and stored sessions |

### Designed for phones first

- **Phone flow (390 px and 320 px):** brand row plus full-width view tabs in
  the header; on the Dashboard, verdict, benchmark tape, compass and calligraphy
  in the hero, charts in a horizontal snap deck, Sector Pulse and compact ranked
  sector rows, sector detail as a bottom sheet; on the Screener, masthead facts,
  window tabs, takeaway, search/filter and the first ranked gainers all within
  the first scroll.
- **Tablet and desktop:** the NIFTY 50 daily card (headline column beside the
  chart from 1024 px, stacked below), instrument grid, four-panel chart bento,
  Sector Map and the full sortable league table; sector detail as a right-side
  panel.
- **No horizontal page scrolling** from 320 px upward, and layouts hold up with
  enlarged default type.
- **Add to Home screen / install** works through the web app manifest and
  Altair icon set.
- **Two editions:** a paper-white/cobalt ledger for daylight and a carbon/ink
  edition with an electric-cobalt compass stage after dark.

### Accessibility and motion

- Emerald, red and amber are used only with directional or mixed/neutral data
  meaning, supported by arrows, signs and text labels — never colour alone.
- Skip link, visible focus rings, semantic headings, text alternatives for
  charts, labelled gauges and a keyboard-operable Sector Map.
- The sector detail dialog has `role="dialog"` / `aria-modal`, a focus trap,
  Escape and backdrop close, scroll lock and focus return.
- The Screener window switch is a `tablist` with roving tabindex and
  Left/Right/Home/End keys; stock rows are buttons with full accessible names;
  show-more completion and result counts are announced; search and sector
  filters are labelled and have a clear-filters empty state.
- Motion is CSS-only (compass arc draw, bar growth, section reveal, sheet slide)
  and is switched off under `prefers-reduced-motion`.

---

## Data — real NSE and BSE end-of-day files only

No mock, simulated, broker-fed or manually uploaded data is used. Every figure
comes from official files published by the National Stock Exchange of India and
BSE Ltd:

| File | Used for |
| --- | --- |
| **NSE Bhavcopy (UDiFF)** — `BhavCopy_NSE_CM_0_0_0_YYYYMMDD_F_0000.csv.zip` | Daily per-stock series, close, previous close, intraday high/low, turnover |
| **BSE Bhavcopy (UDiFF)** — `BhavCopy_BSE_CM_0_0_0_YYYYMMDD_F_0000.CSV` | Daily OHLC and previous close for BSE-only companies in All India Equities (BSE groups A, B and X only) |
| **Index closes** — `ind_close_all_DDMMYYYY.csv` | NIFTY 50 / NIFTY 500 benchmark closes, the NIFTY 50 daily chart (stored per session inside the 253-session history), each sector index’s official 1D, 1W and 3M change, and the official sector index close on each of the 22 stored sector-history sessions |
| **Index constituent lists** — `ind_<index>list.csv` | Current membership for the tracked sectoral indices; Nifty Total Market + Nifty Microcap 250 files supply official NSE industry tags |
| **Equity master** — `EQUITY_L.csv` | Company names, ISINs and series for every listed NSE symbol (used by All India Equities and the full-universe Screener) |

Derived metrics (advances/declines, 52-week highs/lows, moving-average breadth,
week-over-week changes, regime labels, cumulative A/D line, sector aggregates,
sector breadth history and per-stock 1W plus 1/3/6-month returns) are calculated
from those files — real figures, not estimates. If a reading is missing, the
dashboard shows `—` (or leaves the stock out of a screener ranking and says so)
and never zero-fills it.

### Scheduling

`.github/workflows/update-and-deploy.yml` runs automatically:

- **Weekdays at 19:15 IST and 21:15 IST** (13:45 and 15:45 UTC) — two attempts
  cover evenings when the exchanges publish late or a download hiccups.
- **On every push to `main`** (ignoring data-only commits and Markdown, so the
  workflow never loops on its own data commits).
- **Manually** via the Actions tab → *Update data and deploy dashboard* → *Run workflow*.

Each run downloads only what is missing, updates the database, rebuilds the
React app and deploys it to GitHub Pages. `data/market.db`,
`web/public/data/data.json` and `web/public/data/screener.json` are committed
back only when the data changed — on holidays or before the exchanges publish,
the run is a clean no-op. The UDiFF Bhavcopy format starts on **8 July 2024**, so
that is the earliest possible history.

### Methodology notes (also shown in the UI)

- **All India Equities:** every NSE EQ-series company (symbols with an ISIN in
  `EQUITY_L.csv`) plus every BSE mainboard regular-settlement company not listed
  on NSE (BSE groups A, B and X), deduplicated by ISIN. Dual-listed companies use
  NSE prices; BSE-only companies use BSE closes. BSE routes in the SME groups
  (M, MT, MS, TS), trade-to-trade groups (T, XT, Z, P, R, TS, etc.) and
  fund/debt/trust groups (E, F, G, IF) are excluded, as are NSE symbols not in
  the equity master (ETFs/funds) and NSE trade-to-trade series. The current
  universe is applied across the stored history, not point-in-time listings.
- **All NSE Equities:** every line trading in the NSE **EQ** series, one line per
  symbol (the most liquid line wins if a symbol appears in more than one
  series), including ETFs and funds. NIFTY 50 and NIFTY 500 are context
  benchmarks only.
- **Sector membership:** each sectoral index uses NSE’s *current* constituent
  list applied across the stored history. This is consistent but not a
  point-in-time membership reconstruction; index lists can include non-EQ
  members such as REIT or InvIT units. BSE-only companies have no NSE sector-index
  membership.
- **Corporate actions:** 1D changes and 1W / 1M / 3M / 6M returns are adjusted
  for splits and bonuses using the exchange’s previous-close field. 52-week
  highs/lows and moving averages use adjusted highs, lows and closes,
  consistently through each series.
- **1W = five stored trading sessions:** every 1W figure compares the latest
  session with the session five stored sessions earlier (currently 11 Dec 2026 →
  18 Dec 2026); holidays are skipped by stepping through stored sessions. The
  dashboard comparison control uses session offsets: 1D = 1, 1W = 5, 1M = 22
  sessions (distinct from the Screener’s calendar-month lookbacks). Fewer than
  six stored sessions, or a missing reading, gives `—` in a neutral state.
- **Strengthening / weakening:** for the five-session change in % above the
  50-DMA (or 200-DMA), Δ ≥ +2.0 pp is Strengthening, Δ ≤ −2.0 pp is Weakening,
  otherwise Stable. The overall chip averages the 50-DMA and 200-DMA deltas with
  the same ±2.0 pp band.
- **Warm-up:** a stock enters a 50-DMA / 200-DMA / 52-week metric only after at
  least 50 / 200 / 252 stored sessions. That is why `% above` denominators can be
  smaller than the total stock count.
- **52-week high/low:** today’s intraday high/low at or beyond the extreme of the
  prior 252 sessions.
- **Sector 1D change, 1W return and 3M return:** official sector index closes
  (`change1d` / `changeSource`, `change1w` / `change1wSource`, `change3m` /
  `change3mSource`). The 1W return compares the latest official sector index
  close with its close on the session five stored sessions earlier
  (`meta.return1wBaseDate`, null when fewer than six sessions exist). If an index
  close is unavailable at either end, an equal-weight average of member-stock
  returns is shown with a `≈` marker and the source is `constituents`.
- **Sector breadth history:** each sector carries the latest 22 stored sessions
  from the existing breadth series as `history` rows `{date, adv, dec, unch,
  highs, lows, pct50, pct200, indexClose}` (`indexClose` is the sector index’s
  official close for that date, null when unavailable; `total` is omitted to
  keep the payload compact). Δ % > 50-DMA (1W) compares the latest `pct50` with
  the row five sessions earlier; fewer than six rows or a missing reading gives
  `—`. History uses NSE’s current constituent list across stored sessions.
- **Stock 1W / 1M / 3M / 6M returns:** for 1W, the latest adjusted close vs. the
  adjusted close at the last bar on or before the session five stored sessions
  earlier (`return1w`). For 1M / 3M / 6M, the latest adjusted close vs. the
  adjusted close on the last trading session on or before the same calendar date
  one, three or six months earlier (e.g. for 18 Dec 2026: 18 Nov 2026,
  18 Sep 2026 and 18 Jun 2026). Each stock carries `return1w`, `return1m`,
  `return3m` and `return6m`; the base sessions are stored in
  `meta.return1wBaseDate`, `return1mBaseDate`, `return3mBaseDate` and
  `return6mBaseDate`. A stock with too little history has `null` for that window
  and shows `—` inside a sector detail; the Screener leaves it out of that
  window’s ranking and reports how many stocks were excluded.
- **Screener universe and ranking:** the Screener ranks **every NSE EQ-series
  stock** (the same universe as All NSE Equities) from `data/screener.json`;
  it stays NSE-only even when the dashboard is switched to All India Equities.
  Sector membership still follows the 15 tracked sectoral-index constituent
  lists, while industry labels use official NSE industry tags where published
  (Nifty Total Market, Nifty Microcap 250 and sectoral index lists) and
  **Other / Unclassified** otherwise — never guessed. Ties are ordered by symbol;
  ranks are computed across every stock with a reading for the selected window
  and do not change when a search or industry filter is applied.
- **NIFTY 50 daily chart:** plots the last 30 stored sessions that carry an
  official NIFTY 50 close (the `nifty` field on the universe history, which keeps
  253 sessions). The 30-session change compares the latest close with the close
  on the session immediately before the 30-session window; if there is no earlier
  stored close, the card shows `—` instead of inventing a baseline. Missing index
  closes are skipped, never interpolated.
- **History kept for charts:** the latest 253 sessions for each universe plus the
  latest 22 sessions per sector inside `data.json`; the full history stays in
  `data/market.db`.
- **Payload size:** `web/public/data/data.json` (dashboard/universe/sector
  aggregates, no per-stock lists) is kept compact (~176 KB at present, hard
  ceiling 205 KB); `web/public/data/screener.json` holds the stock-level rows
  for all NSE EQ stocks (~745 KB at present) and is fetched only when the
  Screener tab or a sector detail dialog needs it. Optional fields such as
  `total` inside sector history rows were omitted. `write_payload` keeps the
  previous `generatedAt` for each file when nothing else changed.
- **BSE storage:** the database stores BSE closes only for BSE-only companies in
  the current All India universe, one gzip blob per session in `bse_prices`;
  dual-listed companies are represented by their existing NSE history. A missing
  BSE file for a session is retried on later runs and is never zero-filled.

---

## Repository layout

```
.
├─ .github/workflows/update-and-deploy.yml   # daily data update + build + Pages deploy
├─ data/market.db                            # compact SQLite DB (gzip blob per session)
├─ etl/
│  ├─ definitions.py                         # tracked universes, sectors, BSE groups, index name maps
│  ├─ nse.py                                 # NSE downloads, parsing, retry handling
│  ├─ bse.py                                 # BSE mainboard Bhavcopy download and parsing
│  ├─ compute.py                             # breadth engine → data.json payload
│  └─ update.py                              # incremental updater CLI (stdlib only)
├─ web/
│  ├─ index.html · vite.config.js · package.json · package-lock.json
│  ├─ public/
│  │  ├─ favicon.svg · icon-192.png · icon-512.png · icon-maskable-512.png
│  │  ├─ manifest.webmanifest                # Altair PWA metadata
│  │  ├─ altair-tagline.svg                  # outlined calligraphy lockup
│  │  ├─ fonts/                              # self-hosted WOFF2 files + licenses
│  │  └─ data/data.json · screener.json     # generated dashboard + full-universe stock payloads
│  └─ src/
│     ├─ App.jsx · main.jsx · index.css
│     ├─ assets/altair-tagline.svg
│     ├─ lib/ format.js · tone.js · insights.js · hooks.js · screener.js
│     └─ components/
│        TopNav · LedWordmark · Hero · BreadthCompass · Calligraphy ·
│        NiftyChart · InstrumentGrid · WeekInBreadth · SectionHeading · BreadthHistory ·
│        SectorStrength · SectorCallouts · SectorMap · SectorPulse · SectorTable ·
│        SectorDetail · SectorBits · Screener · Education · Footer · States
├─ README.md · SETUP_GUIDE.md
└─ .gitignore
```

The ETL uses **only the Python standard library** (no `pip install` needed).

---

## Typography, calligraphy and licences

All fonts are self-hosted in `web/public/fonts/`; no Google Fonts or other CDN
is requested at runtime.

| Use | Family | Licence |
| --- | --- | --- |
| Display headlines, large figures | TeX Gyre Heros (Helvetica design) | GUST Font License — `TeXGyreHeros-LICENSE.txt` |
| Interface and body text | Inter Tight (variable) | SIL Open Font License 1.1 — `InterTight-OFL.txt` |
| Numerals, labels, axes | JetBrains Mono (variable) | SIL Open Font License 1.1 — `JetBrainsMono-OFL.txt` |
| **ALTAIR** wordmark | Hand-built square-LED matrix (`web/src/components/LedWordmark.jsx`, 5 × 7 square cells per glyph) | Project code — no font file loaded |

The header, footer and loading/error shells share the square-pixel LED **ALTAIR**
wordmark: 91 equal square lamps in a 37 × 9 grid, inheriting `currentColor` so it
follows each edition. The link carries a visually hidden “ALTAIR” label.

The tagline lockup **نُبْصِرُ مَا وَرَاءَ الْأُفُق** is shipped as outlined vector
paths only (`web/src/assets/altair-tagline.svg`), drawn from Aref Ruqaa Ink Bold
(SIL OFL 1.1 — `ArefRuqaaInk-OFL.txt`), with a custom horizon stroke and Altair
star point. No Arabic font is loaded at runtime. Both the hero and footer
expose the SVG as an image with the accessible label
`نُبْصِرُ ما وراء الأفق — We see beyond the horizon`.

---

## Run it locally (optional, for development)

Requirements: Python 3.10+, Node.js 22 LTS (20.19+ also works).

```powershell
# 1. Refresh data from NSE and BSE and regenerate the payloads
python etl/update.py
#    --skip-download   recompute data.json from the existing database only
#    --force-backfill  re-check every session in the three-year window

# 2. Run the dashboard in development
cd web
npm install
npm run dev        # http://localhost:5173/
npm run build      # production build -> web/dist
```

The production build uses `base: './'`, so `dist/` works from any sub-path
(including GitHub Pages project sites) and fetches `data/data.json` through
`import.meta.env.BASE_URL`.

---

## How it is built

- **ETL:** Python 3.12, `sqlite3`, `urllib` + `zipfile` + `csv`; parallel
  downloads with retries; each trading day stored as one gzip blob
  (`symbol,series,close,prevclose,high,low`) inside `data/market.db`.
- **Frontend:** React 18, Vite 6, Tailwind CSS v4 (CSS-variable theme tokens +
  `@custom-variant dark`), Recharts 2, lucide-react icons. No new runtime
  dependencies, analytics, cookies or external data requests.
- **Hosting:** GitHub Actions + GitHub Pages (free for public repositories).

## Disclaimer

Altair is a personal, educational dashboard, not investment research or advice.
Data is provided “as is”, may be delayed or revised by NSE, and breadth readings
describe the past without predicting future returns. Not affiliated with or
endorsed by the National Stock Exchange of India Ltd.
