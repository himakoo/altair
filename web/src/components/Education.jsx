import { useCallback, useRef, useState } from 'react'
import {
  Activity,
  ArrowUpDown,
  CalendarRange,
  ChevronDown,
  Compass,
  Database,
  Layers,
  Plus,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'
import { fmtDate, fmtInt } from '../lib/format.js'
import SectionHeading from './SectionHeading.jsx'

const ITEMS = [
  {
    id: 'advances-declines',
    icon: ArrowUpDown,
    title: 'Advances vs Declines',
    summary: 'How many stocks went up versus down; it measures the day’s participation.',
    body: (
      <>
        <p>
          An <strong>advance</strong> is a stock whose close is higher than its previous close; a{' '}
          <strong>decline</strong> is a stock that closed lower. Stocks that close unchanged are
          counted separately and shown as a neutral segment in the split bar.
        </p>
        <ul>
          <li>
            <strong>A/D ratio</strong> = advances ÷ declines. Above 1.0 means more stocks rose than
            fell; below 1.0 means more fell.
          </li>
          <li>
            <strong>Net advances</strong> = advances − declines. A positive reading shows the rally
            is broad; a negative reading shows broad selling.
          </li>
          <li>
            Watch for <strong>divergence</strong>: if the NIFTY 50 rises but advances are fewer
            than declines, a handful of heavyweights is carrying the index while most stocks lag.
          </li>
          <li>
            The <strong>comparison badge</strong> on the Advance vs Decline card shows the change
            in net advances, in stocks, over the selected 1D, 1W or 1M window (1, 5 or 22 stored
            sessions). The small <strong>10-session sparkline</strong> below the split bar plots net
            advances for the last ten stored sessions.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'highs-lows',
    icon: TrendingUp,
    title: '52-Week Highs vs Lows',
    summary: 'Counts of stocks at fresh yearly extremes; it measures the strength of the trend.',
    body: (
      <>
        <p>
          A stock makes a <strong>new 52-week high</strong> when its latest high is at or above the
          highest high of the prior 252 trading sessions. A <strong>new 52-week low</strong> works
          the same way with the lowest low. A stock can be counted in both if it trades in a very
          wide range that day.
        </p>
        <ul>
          <li>
            <strong>Net highs − lows</strong> = 52-week highs minus 52-week lows. A rising positive
            number means leadership is broadening; a falling negative number means more stocks are
            breaking down.
          </li>
          <li>
            The <strong>10-session sparkline</strong> on the 52-week highs vs lows tape card shows
            the recent direction of net highs minus lows as small diverging bars. The other three
            tape cards carry matching 10-session line sparklines for net advances, % above the
            50-DMA and % above the 200-DMA.
          </li>
          <li>
            The <strong>comparison badge</strong> shows the change in net highs minus lows, in
            stocks, over the selected 1D, 1W or 1M window.
          </li>
          <li>
            In <strong>Market internals</strong>, highs are drawn above the zero line and lows below
            it, with a line for the net reading. A tooltip on any day shows both counts and the net.
          </li>
          <li>
            Many new lows while the index is near its high is a classic warning that the rally is
            narrow.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'moving-averages',
    icon: Activity,
    title: '% Above 50-DMA and 200-DMA',
    summary: 'Share of stocks in medium- and long-term uptrends, and the Breadth Compass.',
    body: (
      <>
        <p>
          A stock’s <strong>50-day moving average (50-DMA)</strong> is the average of its last 50
          closing prices; the <strong>200-DMA</strong> averages the last 200. Price above its 50-DMA
          suggests a healthy medium-term trend; above its 200-DMA suggests the long-term trend is
          still up.
        </p>
        <ul>
          <li>
            <strong>% above 50-DMA</strong> shows how many stocks are in medium-term uptrends. It is
            quicker to react. The <span className="font-semibold text-down">80%</span> advisory marks
            an overbought zone; the <span className="font-semibold text-up">20%</span> advisory marks
            an oversold zone.
          </li>
          <li>
            <strong>% above 200-DMA</strong> tracks the long-term health of the market. The regime
            label uses these thresholds: above 60% is a broad uptrend (risk-on); 40–60% is
            mixed/selective; below 40% is weak/defensive (risk-off).
          </li>
          <li>
            The <strong>delta badge</strong> shows the change in percentage points (pp) versus the
            session selected in the <strong>Comparison window</strong> control above the cards: 1D
            (one session earlier), 1W (five sessions earlier, the default) or 1M (22 sessions
            earlier). The cards also carry a 10-session sparkline of the latest stored sessions.
          </li>
          <li>
            The <strong>Breadth Compass</strong> in the hero plots both readings as arcs from 0 to
            100 over shaded regime bands. The outer arc is 50-DMA participation, the inner arc is
            200-DMA participation, and the centre repeats the headline regime and the 50-DMA
            reading.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'week-over-week',
    icon: CalendarRange,
    title: 'Week-over-week breadth: 1W and strengthening / weakening',
    summary: 'How the last five sessions changed breadth, and the ±2.0 pp rule behind Strengthening, Weakening and Stable.',
    body: (
      <>
        <p>
          <strong>1W means five stored trading sessions</strong>: the latest session compared with
          the session five stored sessions earlier (currently 11 Dec 2026 → 18 Dec 2026). It is an
          end-of-day comparison, not a calendar-week average. Exchange holidays need no special
          handling because the comparison simply steps through stored sessions: 1D is 1 session
          back, 1W is 5 sessions back and 1M is 22 sessions back.
        </p>
        <ul>
          <li>
            <strong>Comparison window on Today’s tape:</strong> the segmented control above the
            four cards defaults to <strong>1W</strong> and drives one badge per card. Moving-average
            cards show the change in <strong>percentage points (pp)</strong>; the Advance vs Decline
            card shows the change in <strong>net advances</strong> (advances − declines) in stocks;
            the 52-week highs vs lows card shows the change in <strong>net H − L</strong> (highs −
            lows) in stocks.
          </li>
          <li>
            <strong>10-session sparklines:</strong> each of the four tape cards plots the last ten
            stored sessions — line sparklines for net advances, % above 50-DMA and % above 200-DMA,
            and diverging bars for net 52-week highs minus lows. Only stored readings are plotted;
            a missing session is skipped, never zero-filled.
          </li>
          <li>
            <strong>This week in breadth:</strong> the strip below the tape cards lists the last six
            stored sessions (the latest session plus its five-session baseline) with net advances,
            % above 50-DMA, % above 200-DMA and net 52W highs − lows. Its Δ 1W figures compare the
            latest session with the first of those six rows.
          </li>
          <li>
            <strong>Strengthening / weakening rule (±2.0 pp band):</strong> for the five-session
            change in % above the 50-DMA, Δ ≥ +2.0 pp is <strong>Strengthening</strong>, Δ ≤ −2.0 pp
            is <strong>Weakening</strong>, and anything in between (for example +1.9 pp or −1.9 pp)
            is <strong>Stable</strong>. The same rule applies to % above the 200-DMA. The optional
            overall chip averages the two 50-DMA and 200-DMA deltas and applies the same ±2.0 pp
            band. Every read uses an arrow, the signed change and a word, never colour alone.
          </li>
          <li>
            <strong>Missing readings:</strong> if there are fewer than six stored sessions, or an
            earlier or latest reading is missing, the delta and status show <strong>—</strong> in a
            neutral style. Nothing is zero-filled, interpolated or estimated; every value is either
            a stored reading, a derived change, or a dash.
          </li>
          <li>
            <strong>Sectors:</strong> the league table, phone pulse cards and detail panel show a
            sector <strong>1W return</strong> (official NSE sector index close versus its close five
            stored sessions earlier) and <strong>Δ % &gt; 50-DMA (1W)</strong> — the latest share of
            the sector’s stocks above their 50-DMA minus the same share five sessions earlier, in
            percentage points. If the official index close is unavailable at either end, the 1W
            return falls back to the equal-weight average of member-stock 1W returns and is marked
            with <strong>≈</strong>. Sector history is computed from NSE’s current constituent list
            applied across stored sessions, so it is not point-in-time membership.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'regime',
    icon: Compass,
    title: 'Reading the regime label',
    summary: 'A quick headline summary that combines the 50-DMA and 200-DMA readings.',
    body: (meta) => (
      <>
        <p>
          The regime label in the hero summarises where the active breadth universe —{' '}
          <strong>{meta?.universeLabel || 'All NSE Equities'}</strong> — stands today. It is
          derived from the 50-DMA and 200-DMA participation readings:
        </p>
        <div className="overflow-x-auto scroll-slim">
          <table>
            <thead>
              <tr>
                <th>Label</th>
                <th>What it means</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="whitespace-nowrap font-semibold text-up">Bullish Breadth</td>
                <td>Both 50-DMA and 200-DMA participation are strong (each at least 60%). The advance is broad.</td>
              </tr>
              <tr>
                <td className="whitespace-nowrap font-semibold text-amber">Mixed Breadth</td>
                <td>Participation is neither broad nor weak; stock selection matters more than direction.</td>
              </tr>
              <tr>
                <td className="whitespace-nowrap font-semibold text-amber">Narrow Rally</td>
                <td>
                  The long-term trend is intact (200-DMA at least 60%) but short-term participation
                  has cracked (under 50% above 50-DMA). Gains are concentrated in fewer stocks.
                </td>
              </tr>
              <tr>
                <td className="whitespace-nowrap font-semibold text-amber">Fragile Rebound</td>
                <td>
                  Short-term participation has improved sharply (50-DMA at least 60%) while the
                  long-term trend is still broken (200-DMA under 40%). An early recovery, not yet
                  confirmed.
                </td>
              </tr>
              <tr>
                <td className="whitespace-nowrap font-semibold text-down">Bearish Breadth</td>
                <td>Both medium- and long-term participation are weak (each under 40%). Defensive market.</td>
              </tr>
              <tr>
                <td className="whitespace-nowrap font-semibold text-muted">Awaiting History</td>
                <td>Not enough stored sessions yet to compute both moving-average readings.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          The long-term regime label beside the 200-DMA gauge uses only that reading: Broad Uptrend
          (Risk-On) above 60%, Mixed / Selective from 40% to 60%, and Weak / Defensive (Risk-Off)
          below 40%.
        </p>
      </>
    ),
  },
  {
    id: 'nifty-chart',
    icon: Activity,
    title: 'NIFTY 50 daily chart',
    summary: 'How to read the 30-session daily close chart at the top of the dashboard.',
    body: (
      <>
        <p>
          The card at the top of the dashboard plots the official <strong>NIFTY 50</strong>{' '}
          closing level for the most recent <strong>30 stored trading sessions</strong> — roughly
          six calendar weeks — with one point per session. It shows the index itself, not breadth.
        </p>
        <ul>
          <li>
            <strong>Headline and day change:</strong> the latest close and its move versus the
            previous session, in points and percent.
          </li>
          <li>
            <strong>30-session change:</strong> the latest close versus the close on the session
            immediately before the 30-session window. <strong>High</strong> and <strong>Low</strong>{' '}
            are the highest and lowest closes inside the window, with their dates.
          </li>
          <li>
            Hover, tap or drag across the chart to read any session’s close and its one-day change.
            Open <em>View daily closes as a table</em> for all 30 values, newest first.
          </li>
          <li>
            Closes come from NSE’s daily index-close file. No intraday prices are shown, and a
            session without an official NIFTY 50 close is skipped rather than estimated; if the
            stored history is shorter than 30 sessions, the chart and labels shorten to match.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'charts',
    icon: Layers,
    title: 'Market internals: four views',
    summary: 'How to read the timeframe control, participation trend, A/D pressure, cumulative A/D line and highs/lows.',
    body: (
      <>
        <p>
          All four panels share one timeframe control. <strong>1W</strong> is <strong>six stored
          sessions</strong> — the latest five sessions plus the baseline session five sessions
          earlier — so the first plotted point is the 1W baseline. <strong>1M, 3M, 6M and 1Y</strong>{' '}
          correspond to approximately <strong>22, 66, 126 and 252</strong> stored trading sessions,
          and 6M is the default. Short windows show a visible dot on every session (and narrower
          bars where bars are used); if fewer sessions are stored, the window simply renders fewer
          points. Changing the timeframe updates every panel, its takeaway, screen-reader summary
          and data table. On phones the panels sit in a swipeable deck; on larger screens they form
          one grid.
        </p>
        <ul>
          <li>
            <strong>Participation trend:</strong> the share of eligible stocks above their 50-DMA and
            200-DMA over the window. Shaded bands mark the overbought zone above 80% and the
            oversold zone below 20%. Hover, tap or drag across the chart to see both readings plus
            the NIFTY 50 close for that session.
          </li>
          <li>
            <strong>Daily A/D pressure:</strong> diverging bars of advances minus declines for each
            session. Bars above zero mean more stocks rose than fell; bars below zero mean more
            fell. The tooltip lists advances, declines, unchanged and the net.
          </li>
          <li>
            <strong>Cumulative A/D line:</strong> a running total of advances minus declines that
            starts at zero on the first session of the window. A rising line means participation is
            broadening; a falling line means it is narrowing. The area under the line is shaded.
          </li>
          <li>
            <strong>52-week highs vs lows:</strong> new highs are drawn above the zero line and new
            lows below it; the cobalt line tracks net highs minus lows. The tooltip shows both
            counts and the net.
          </li>
          <li>
            Every panel carries a short factual takeaway derived from the displayed window and can
            be opened as a data table for a text alternative. Charts are drawn in SVG and do not
            rely on colour alone — each series is labelled, and values remain available in the
            tooltips and tables.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'sectors',
    icon: Compass,
    title: 'Sector Map, Sector Pulse and league table',
    summary: 'How the core sectoral indices are compared and how to open every stock in a sector.',
    body: (
      <>
        <p>
          Altair tracks <strong>15 NSE sectoral indices with official constituent lists</strong>:
          NIFTY Bank, NIFTY IT, NIFTY Auto, NIFTY Pharma, NIFTY FMCG, NIFTY Metal, NIFTY Energy,
          NIFTY Realty, NIFTY Infra, NIFTY PSU Bank, NIFTY Media, NIFTY Healthcare, NIFTY
          Financial Services, NIFTY Consumer Durables and NIFTY Oil &amp; Gas. The sector views
          combine official sector index closes with breadth computed from each index’s current
          members. The Screener covers every NSE EQ-series stock, not only index members, and labels
          stocks with official NSE industry tags where published (including Healthcare and
          Textiles); unclassified stocks are grouped as <em>Other / Unclassified</em>.
        </p>
        <ul>
          <li>
            <strong>Sector Map</strong> (tablet and desktop): each bubble is a sector. Left-to-right
            position is the share of the sector’s stocks above their 50-DMA; bottom-to-top position
            is the sector’s 3-month return; bubble area is the number of stocks; bubble colour
            follows the one-day direction (green up, red down, cobalt flat or unavailable). Guides
            mark 50% participation and 0% return, naming four plain quadrants: <em>Narrow
            strength</em>, <em>Broad leadership</em>, <em>Weak on both</em> and{' '}
            <em>Participation, no gain</em>. Select a bubble to open its stocks.
          </li>
          <li>
            <strong>Sector Pulse</strong> (phone): ranked horizontal bars show each sector’s
            3-month return, diverging from zero. A diamond marks the one-day change on the same
            scale. Each row also shows the 1D move, the 1W return pill, the five-session change in
            50-DMA participation (Δ 50-DMA · 1W, with arrow, signed pp and Strengthening /
            Weakening / Stable word) and two small meters for the share of stocks above the 50-DMA
            and 200-DMA. A tiny sparkline under the 50-DMA meter traces that share over the last 22
            stored sector sessions.
          </li>
          <li>
            <strong>League table:</strong> the same sector set with 1D change, 1W return, 3M return,
            advance / decline split, % above 50-DMA, Δ % &gt; 50-DMA (1W), % above 200-DMA and
            52-week highs / lows. It is ranked by 3M return (highest first) by default. On larger
            screens, select a column heading to sort, and select it again to reverse; on smaller
            screens use the <strong>Sort by</strong> control and direction button. Rows show their
            current rank, and missing readings always sort last whichever direction is active.
            Compact rows on phones and tablets also show the 1W return pill and the 1W breadth
            delta.
          </li>
          <li>
            <strong>Sector detail:</strong> selecting a sector opens a panel (a bottom sheet on
            phones, a side panel on desktop) with an advance/decline split, both participation
            gauges, the Δ 50-DMA · 1W read, highs and lows, and every stock in the sector ranked by
            3-month return. Each stock row shows a diverging 3M return bar, symbol, name, latest
            close, 1D change, 1W return and four status marks: <code>&gt;50</code> above 50-DMA,{' '}
            <code>&gt;200</code> above 200-DMA, <code>52H</code> at a 52-week high and{' '}
            <code>52L</code> at a 52-week low. Solid badges are on; dashed badges are off. A dash
            (—) means the stock lacks enough history for that return.
          </li>
          <li>
            <strong>Official versus approximate:</strong> 1D change, 1W return and 3M return use
            the official NSE sector index close. When that close was unavailable at either end of
            the window, the equal-weight average of the sector’s member stocks is shown and marked
            with <strong>≈</strong>. The tooltip or title on a value explains which basis is used.
            Sector breadth history (and therefore Δ % &gt; 50-DMA (1W)) is computed from NSE’s
            current constituent lists applied across stored sessions, not point-in-time membership.
          </li>
          <li>
            <strong>Automatic readings:</strong> the notes above the map are generated from the
            current payload — three-month leadership and laggard, broadest and narrowest 50-DMA
            participation, and an index-versus-breadth note only when the NIFTY 50 and net
            advances clearly point in opposite directions. Notes that do not apply are omitted.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'methodology',
    icon: Database,
    title: 'Methodology and data sources',
    summary: 'Where the numbers come from and the assumptions behind them.',
    body: (meta) => (
      <>
        <ul>
          <li>
            <strong>Sources (all official NSE and BSE):</strong> daily end-of-day Bhavcopy in UDiFF
            format from NSE and BSE (trade dates, prices, highs and lows), the daily{' '}
            <code>ind_close_all</code> index close file (NIFTY 50 and NIFTY 500 benchmarks plus
            sector index closes), NSE’s published index constituent lists for the tracked sectoral
            indices, the Nifty Total Market and Nifty Microcap 250 constituent files (official
            industry tags), and the NSE equity master file (<code>EQUITY_L.csv</code>, company
            names and ISINs).
          </li>
          <li>
            <strong>Universes:</strong> Altair reports two breadth universes; use the switch in
            the hero to change the active one. <strong>All India Equities</strong> combines every
            NSE EQ-series company with BSE mainboard regular-settlement companies not listed on
            NSE (BSE groups A, B and X), one company per ISIN. Dual-listed companies use NSE
            prices; BSE-only companies use BSE prices. SME platforms, trade-to-trade scrips and
            fund/trust lines are excluded. <strong>All NSE Equities</strong> is every line in the
            NSE EQ series, one line per symbol, including ETFs and funds. Both breadth universes
            are computed from the stored history; the Screener covers every NSE EQ-series line and
            its stock-level dataset lives in <code>data/screener.json</code> so the dashboard
            payload stays compact. Index benchmarks (NIFTY 50, NIFTY 500) are shown in the hero
            tape and chart tooltips for context; they are not breadth universes.
          </li>
          <li>
            <strong>Sectors and industries:</strong> Sector strength uses the 15 tracked NSE
            sectoral indices listed above. Each stock in <code>screener.json</code> carries its
            membership in those indices and an official NSE industry tag where the bulk archive
            lists publish one (Nifty Total Market / Nifty Microcap 250 / sectoral index lists);
            stocks without an official tag are grouped as <em>Other / Unclassified</em> rather than
            guessed.
          </li>
          <li>
            <strong>History window:</strong> NSE’s UDiFF Bhavcopy format begins on 8 July 2024, so
            that is the earliest session the updater can backfill. The site fetches the latest
            computed payload, and charts use up to the latest 253 stored sessions (enough for the
            1-year view).
          </li>
          <li>
            <strong>What counts:</strong> end-of-day closes come from the NSE EQ series, or from
            BSE groups A, B and X for BSE-only companies in All India Equities. Sector aggregates
            use NSE’s <em>current</em> constituent list for each sectoral index across the
            available history; those lists can include non-EQ members such as REIT or InvIT units.
            This avoids survivorship gaps in the archives but is not a point-in-time membership
            record. BSE-only companies have no NSE sector-index membership.
          </li>
          <li>
            <strong>Price changes:</strong> one-day changes, 1-week returns and 3-month returns are
            corporate-action adjusted for splits and bonuses using the exchange’s previous-close
            field. 52-week highs and lows and moving averages use adjusted highs, lows and closes,
            consistently across each series.
          </li>
          <li>
            <strong>1-week return (stocks and sectors):</strong> five stored trading sessions. A
            stock’s return compares its latest adjusted close with its adjusted close at the last
            bar on or before the session five stored sessions earlier. A sector’s 1W return uses
            the official sector index close on the latest session versus its close on that base
            session (or the equal-weight average of member-stock 1W returns, marked ≈, when the
            index close is unavailable). Fewer than six stored sessions, or a missing base
            reading, gives —.
          </li>
          <li>
            <strong>3-month return (sectors and stocks):</strong> the latest close compared with the
            close on the last trading session on or before the same calendar date three months
            earlier. At sector level it uses the official sector index close (or the equal-weight
            average of members, marked ≈, if that close was unavailable). Inside a sector detail
            panel each stock uses its own adjusted close over the same window. Stocks with less than
            three months of history show a dash.
          </li>
          <li>
            <strong>Sector breadth history:</strong> each sector’s 22-session history (used for the
            Δ % &gt; 50-DMA (1W) column and bucket sparkline) is built from the existing breadth
            series — NSE’s current constituent list for that sectoral index applied across stored
            sessions — paired with the sector index’s official close where available (null
            otherwise). It is a fixed-membership series, not a point-in-time record.
          </li>
          <li>
            <strong>Comparison windows:</strong> 1D, 1W and 1M in the dashboard comparison control
            step back 1, 5 and 22 stored sessions respectively — they are session offsets, not
            calendar periods. The Screener’s 1M/3M/6M stock returns are separate calendar-month
            lookbacks. Missing readings are shown as — in a neutral state and are never
            zero-filled.
          </li>
          <li>
            <strong>Warm-up periods:</strong> a stock needs at least 50, 200 or 252 stored sessions
            before it enters the corresponding moving-average or 52-week metric. Counts on each day
            include only stocks with enough history, which is why the denominator on the 50-DMA and
            200-DMA instruments can be smaller than the total stock count.
          </li>
          <li>
            <strong>Coverage:</strong> the dataset currently holds{' '}
            <strong>{fmtInt(meta?.tradingDaysStored ?? 0)}</strong> trading sessions from{' '}
            <strong>{fmtDate(meta?.priceHistoryStart)}</strong> to{' '}
            <strong>{fmtDate(meta?.asOf)}</strong>.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'disclaimer',
    icon: ShieldCheck,
    title: 'Disclaimer and limitations',
    summary: 'Altair is for personal study, not investment advice.',
    body: (
      <>
        <ul>
          <li>
            <strong>Altair</strong> is a <strong>personal, educational dashboard</strong>. It is not
            investment research, a recommendation, or a solicitation to buy or sell any security.
          </li>
          <li>
            Data is supplied by NSE and BSE and may be delayed, revised, incomplete or temporarily
            unavailable. Breadth indicators describe the past; they do not predict future returns.
          </li>
          <li>
            End-of-day files are refreshed automatically on weekday evenings after the exchanges
            publish them. On exchange holidays, or when a file is published late, Altair keeps
            showing the latest completed session; BSE-only companies are counted only on sessions
            where their BSE file is available.
          </li>
          <li>
            The data is fetched from public NSE and BSE archive endpoints by an automated script;
            Altair is not affiliated with or endorsed by the National Stock Exchange of India or
            BSE Ltd.
          </li>
          <li>
            The calligraphic signature is an outlined vector drawing based on Aref Ruqaa Ink (SIL
            Open Font License 1.1). No Arabic font is loaded at runtime.
          </li>
        </ul>
      </>
    ),
  },
]

export default function Education({ meta, label }) {
  const [open, setOpen] = useState(null)
  const panelRefs = useRef({})
  const liveMeta = {
    tradingDaysStored: meta?.tradingDaysStored ?? 0,
    priceHistoryStart: meta?.priceHistoryStart ?? null,
    asOf: meta?.asOf ?? null,
    universeLabel: label ?? null,
  }

  const jumpTo = useCallback((id) => {
    setOpen(id)
    window.requestAnimationFrame(() => {
      const node = panelRefs.current[id]
      if (node && typeof node.scrollIntoView === 'function') {
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        node.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
      }
    })
  }, [])

  return (
    <section className="pt-12 sm:pt-16 lg:pt-20" aria-labelledby="learn-title">
      <SectionHeading
        id="learn-title"
        title="How to read this"
        description="A short reference for every figure on the page, how it is computed, and its limits. Pick a topic to open it — everything starts closed."
      />

      <div className="mt-6 grid grid-cols-1 items-start gap-4 sm:mt-8 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:gap-5">
        {/* Topic index */}
        <nav
          aria-label="Reference topics"
          className="rounded-[24px] border border-line bg-surface p-3 shadow-[var(--shadow-soft)] lg:sticky lg:top-24"
        >
          <p className="px-2 pb-1.5 pt-2 font-mono text-[10px] font-medium tracking-[0.08em] text-subtle">
            TOPIC INDEX · {String(ITEMS.length).padStart(2, '0')} SUBJECTS
          </p>
          <ol className="grid grid-cols-1 gap-0.5 sm:grid-cols-2 lg:grid-cols-1">
            {ITEMS.map((item, index) => {
              const active = open === item.id
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => jumpTo(item.id)}
                    aria-controls={`learn-panel-${item.id}`}
                    aria-expanded={active}
                    className={`press flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] font-semibold leading-snug transition-colors ${
                      active
                        ? 'bg-cobalt-soft text-cobalt'
                        : 'text-ink-2 hover:bg-surface-2 hover:text-ink'
                    }`}
                  >
                    <span
                      className={`num shrink-0 font-mono text-[10px] font-medium ${
                        active ? 'text-cobalt' : 'text-subtle'
                      }`}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="min-w-0 flex-1">{item.title}</span>
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        active ? 'bg-cobalt' : 'bg-line-strong'
                      }`}
                    />
                  </button>
                </li>
              )
            })}
          </ol>
          <p className="px-2.5 pb-2 pt-3 text-[11px] leading-relaxed text-subtle">
            Selecting an index entry opens that topic below. Collapsed topics stay hidden until you
            choose them.
          </p>
        </nav>

        {/* Accordion */}
        <div className="divide-y divide-line overflow-hidden rounded-[24px] border border-line bg-surface shadow-[var(--shadow-soft)]">
          {ITEMS.map((item, index) => {
            const isOpen = open === item.id
            const Icon = item.icon
            return (
              <article
                key={item.id}
                ref={(node) => {
                  panelRefs.current[item.id] = node
                }}
                className="scroll-mt-24"
              >
                <h3>
                  <button
                    type="button"
                    id={`learn-btn-${item.id}`}
                    aria-expanded={isOpen}
                    aria-controls={`learn-panel-${item.id}`}
                    onClick={() => setOpen(isOpen ? null : item.id)}
                    className="flex min-h-[64px] w-full items-center gap-3.5 px-4 py-4 text-left transition-colors hover:bg-surface-2/70 sm:px-6 sm:py-5"
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                        isOpen ? 'bg-ink text-canvas' : 'bg-surface-2 text-muted'
                      }`}
                      aria-hidden="true"
                    >
                      <Icon size={16} strokeWidth={2.2} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className="num shrink-0 font-mono text-[10px] font-medium text-subtle">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="font-display text-[18px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[20px]">
                          {item.title}
                        </span>
                      </span>
                      <span className="mt-1 block text-[12px] leading-relaxed text-muted sm:text-[12.5px]">
                        {item.summary}
                      </span>
                    </span>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line text-muted transition-transform duration-200 ${
                        isOpen ? 'rotate-45 border-ink bg-ink text-canvas' : ''
                      }`}
                      aria-hidden="true"
                    >
                      {isOpen ? <Plus size={15} strokeWidth={2.4} /> : <ChevronDown size={16} strokeWidth={2.2} />}
                    </span>
                  </button>
                </h3>
                <div
                  id={`learn-panel-${item.id}`}
                  role="region"
                  aria-labelledby={`learn-btn-${item.id}`}
                  aria-hidden={!isOpen}
                  className={`acc-grid ${isOpen ? 'is-open' : ''}`}
                >
                  <div>
                    <div className="ref-prose max-w-[76ch] px-4 pb-6 pl-[60px] sm:px-6 sm:pl-[76px] sm:pb-7">
                      {typeof item.body === 'function' ? item.body(liveMeta) : item.body}
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
