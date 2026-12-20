import { fmtDateShort, fmtInt, fmtNum, fmtPct, fmtSigned } from './format.js'

/* -------------------------------------------------------------------------- */
/* Daily verdict                                                              */
/* -------------------------------------------------------------------------- */

const HEADLINES = {
  'Bullish Breadth': 'Broad strength.',
  'Bearish Breadth': 'Broad weakness.',
  'Narrow Rally': 'A narrow rally.',
  'Fragile Rebound': 'A fragile rebound.',
  'Mixed Breadth': 'Mixed breadth.',
  'Awaiting History': 'Awaiting history.',
}

export function getVerdict(active) {
  const c = active?.current ?? {}
  const signal = c.signal ?? {}
  const label = signal.label || 'Market breadth'
  const headline = HEADLINES[label] || `${label}.`

  const adv = c.adv
  const dec = c.dec
  const pct50 = c.pct50
  const pct200 = c.pct200

  let sentence
  if (adv === null || adv === undefined || dec === null || dec === undefined) {
    sentence = 'Daily advance and decline counts are not available for this session.'
  } else {
    const turn = ` ${fmtInt(adv)} ${adv === 1 ? 'stock' : 'stocks'} rose and ${fmtInt(dec)} fell`
    sentence =
      pct50 === null || pct50 === undefined
        ? `${turn}.`
        : `${turn}; ${fmtPct(pct50, 1)} trade above their 50-day average.`
  }

  let supporting
  if (pct200 === null || pct200 === undefined) {
    supporting = 'Long-term trend data is not available yet.'
  } else {
    const regime = c.regime200?.label ? ` — ${c.regime200.label.toLowerCase()}` : ''
    supporting = `Long-term trend: ${fmtPct(pct200, 1)} above their 200-day average${regime}.`
  }

  return {
    label,
    tone: signal.tone || 'neutral',
    headline,
    sentence,
    supporting,
    full: `${headline} ${sentence}`,
  }
}

/* -------------------------------------------------------------------------- */
/* Formatting helpers for sector values                                       */
/* -------------------------------------------------------------------------- */

export function sectorChangeText(value, source, digits = 2) {
  if (value === null || value === undefined) return '—'
  return `${source === 'constituents' ? '≈ ' : ''}${fmtSigned(value, digits, '%')}`
}

export function sectorChangeTitle(kind, source) {
  if (kind === '1d') {
    return source === 'constituents'
      ? 'Official sector index close was unavailable — showing the equal-weight average price change of the sector’s stocks.'
      : 'Official NSE sector index change for the session.'
  }
  if (kind === '1w') {
    return source === 'constituents'
      ? 'Official sector index close was unavailable for the 1-week window — showing the equal-weight average 1-week return of the sector’s stocks.'
      : 'Official NSE sector index close-to-close change over the last five trading sessions (one week).'
  }
  return source === 'constituents'
    ? 'Official sector index close was unavailable for the 3-month window — showing the equal-weight average 3-month return of the sector’s stocks.'
    : 'Official NSE sector index close-to-close change over the last three months.'
}

export function stockReturnTitle(meta) {
  const baseDate = meta?.return3mBaseDate
  const asOf = meta?.asOf
  return `3-month price return: close on ${fmtDateShort(baseDate)} to close on ${fmtDateShort(asOf)} (split/bonus adjusted)`
}

export function stockReturn1wTitle(meta) {
  const baseDate = meta?.return1wBaseDate
  const asOf = meta?.asOf
  if (!baseDate) return 'Not enough stored sessions for a one-week return'
  return `1-week price return: close on ${fmtDateShort(baseDate)} to close on ${fmtDateShort(asOf)} (split/bonus adjusted)`
}

/* -------------------------------------------------------------------------- */
/* Factual sector callouts                                                    */
/* -------------------------------------------------------------------------- */

export function getSectorCallouts(sectors, current, benchmark) {
  const callouts = []
  const list = Array.isArray(sectors) ? sectors : []

  const by3m = list
    .filter((s) => s.change3m !== null && s.change3m !== undefined)
    .sort((a, b) => b.change3m - a.change3m)
  if (by3m.length >= 2) {
    const strong = by3m[0]
    const weak = by3m[by3m.length - 1]
    callouts.push({
      id: 'leadership',
      icon: 'trophy',
      title: 'Three-month leadership',
      text: `${strong.name} leads the sector group at ${sectorChangeText(strong.change3m, strong.change3mSource)}; ${weak.name} trails at ${sectorChangeText(weak.change3m, weak.change3mSource)}.`,
    })
  }

  const by50 = list
    .filter((s) => s.pct50 !== null && s.pct50 !== undefined)
    .sort((a, b) => b.pct50 - a.pct50)
  if (by50.length >= 2) {
    const broad = by50[0]
    const narrow = by50[by50.length - 1]
    callouts.push({
      id: 'participation',
      icon: 'activity',
      title: 'Participation, measured by the 50-day average',
      text: `${broad.name} is the broadest, with ${fmtPct(broad.pct50, 1)} of its stocks above their 50-DMA; ${narrow.name} is the narrowest at ${fmtPct(narrow.pct50, 1)}.`,
    })
  }

  const niftyChange = benchmark?.nifty50?.changePct
  const netAdvances = current?.netAdvances
  if (
    niftyChange !== null &&
    niftyChange !== undefined &&
    netAdvances !== null &&
    netAdvances !== undefined &&
    ((niftyChange > 0 && netAdvances < 0) || (niftyChange < 0 && netAdvances > 0))
  ) {
    const indexVerb = niftyChange > 0 ? 'rose' : 'fell'
    const stockVerb = netAdvances < 0 ? 'fell' : 'rose'
    const otherVerb = netAdvances < 0 ? 'rose' : 'fell'
    callouts.push({
      id: 'divergence',
      icon: 'split',
      title: 'Index versus breadth',
      text: `NIFTY 50 ${indexVerb} ${fmtNum(Math.abs(niftyChange), 2)}% while ${fmtInt(Math.abs(netAdvances))} more stocks ${stockVerb} than ${otherVerb}.`,
    })
  }

  return callouts
}

/* -------------------------------------------------------------------------- */
/* Sector map takeaway                                                        */
/* -------------------------------------------------------------------------- */

export function getSectorMapTakeaway(sectors) {
  const valid = (sectors ?? []).filter(
    (s) => s.pct50 !== null && s.pct50 !== undefined && s.change3m !== null && s.change3m !== undefined,
  )
  if (valid.length === 0) {
    return 'Sector participation and three-month returns are not available for this session.'
  }
  const broadLeaders = valid.filter((s) => s.pct50 >= 50 && s.change3m >= 0).length
  const leader = [...valid].sort((a, b) => b.change3m - a.change3m)[0]
  return `${fmtInt(broadLeaders)} of ${fmtInt(valid.length)} sectors sit in broad leadership — at least half their stocks above the 50-DMA with a positive three-month return. ${leader.name} leads at ${sectorChangeText(leader.change3m, leader.change3mSource)}.`
}

/* -------------------------------------------------------------------------- */
/* Comparison windows, week-over-week breadth and strengthening / weakening   */
/* -------------------------------------------------------------------------- */

/* Offsets are stored-session counts, not calendar days: 1D = 1, 1W = 5, 1M = 22. */
export const COMPARE_WINDOWS = [
  { key: '1D', label: '1D', offset: 1, sessions: 1, ago: '1D ago' },
  { key: '1W', label: '1W', offset: 5, sessions: 5, ago: '1W ago' },
  { key: '1M', label: '1M', offset: 22, sessions: 22, ago: '1M ago' },
]
export const DEFAULT_COMPARE_WINDOW = '1W'
export const WEEK_SESSIONS = 5
export const HISTORY_SPARK_SESSIONS = 10
export const STRENGTH_BAND_PP = 2.0
export const TREND_RULE_TEXT =
  'Rule: over five stored sessions, a change of +2.0 percentage points or more is Strengthening, −2.0 percentage points or less is Weakening, and anything in between is Stable.'

const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value)

/** Round without ever returning a signed negative zero. */
export function roundTo(value, digits = 1) {
  if (!isFiniteNumber(value)) return null
  const factor = 10 ** digits
  const rounded = Math.round(value * factor) / factor
  return Object.is(rounded, -0) ? 0 : rounded
}

function rowNetAdvances(row) {
  if (!row || !isFiniteNumber(row.adv) || !isFiniteNumber(row.dec)) return null
  return row.adv - row.dec
}

function rowNetHighLow(row) {
  if (!row || !isFiniteNumber(row.highs) || !isFiniteNumber(row.lows)) return null
  return row.highs - row.lows
}

function rowSnapshot(row) {
  if (!row) return null
  return {
    date: row.date ?? null,
    pct50: isFiniteNumber(row.pct50) ? row.pct50 : null,
    pct200: isFiniteNumber(row.pct200) ? row.pct200 : null,
    netAdvances: rowNetAdvances(row),
    netHighLow: rowNetHighLow(row),
  }
}

/**
 * Latest stored session versus the session `offset` stored sessions earlier.
 * Missing rows or readings produce nulls (rendered as —), never zero-fill.
 */
export function getWindowDelta(history, offset = WEEK_SESSIONS) {
  const rows = Array.isArray(history) ? history : []
  const last = rows.length > 0 ? rows[rows.length - 1] : null
  const baseIdx = rows.length - 1 - offset
  const base = baseIdx >= 0 ? rows[baseIdx] : null
  const latest = rowSnapshot(last)
  const earlier = rowSnapshot(base)
  const diff = (a, b, digits = null) => {
    if (!isFiniteNumber(a) || !isFiniteNumber(b)) return null
    return digits === null ? a - b : roundTo(a - b, digits)
  }
  return {
    offset,
    available: Boolean(last && base),
    latestDate: latest?.date ?? null,
    baseDate: earlier?.date ?? null,
    latest,
    base: earlier,
    pct50: diff(latest?.pct50, earlier?.pct50, 1),
    pct200: diff(latest?.pct200, earlier?.pct200, 1),
    netAdvances: diff(latest?.netAdvances, earlier?.netAdvances),
    netHighLow: diff(latest?.netHighLow, earlier?.netHighLow),
  }
}

/** Strengthening / weakening band for a 5-session change in percentage points. */
export function breadthTrend(delta) {
  if (!isFiniteNumber(delta)) {
    return { key: 'missing', label: '—', tone: 'neutral', delta: null }
  }
  const rounded = roundTo(delta, 2)
  if (rounded >= STRENGTH_BAND_PP) {
    return { key: 'strengthening', label: 'Strengthening', tone: 'bullish', delta: rounded }
  }
  if (rounded <= -STRENGTH_BAND_PP) {
    return { key: 'weakening', label: 'Weakening', tone: 'bearish', delta: rounded }
  }
  return { key: 'stable', label: 'Stable', tone: 'neutral', delta: rounded }
}

/** Sector Δ % > 50-DMA (1W): latest pct50 vs the row five sessions earlier. */
export function sectorBreadthDelta1W(sector) {
  const rows = Array.isArray(sector?.history) ? sector.history : []
  if (rows.length < WEEK_SESSIONS + 1) return null
  const latest = rows[rows.length - 1]?.pct50
  const earlier = rows[rows.length - 1 - WEEK_SESSIONS]?.pct50
  if (!isFiniteNumber(latest) || !isFiniteNumber(earlier)) return null
  return roundTo(latest - earlier, 1)
}

/** Data-derived one-sentence read for the five-session window. */
export function getWeekTakeaway(delta) {
  if (!delta || !delta.available) {
    return 'A one-week comparison needs six stored sessions; fewer are available, so changes are shown as —.'
  }
  const latest = delta.latest ?? {}
  const p50 = delta.pct50
  const p200 = delta.pct200

  let first
  if (isFiniteNumber(p50)) {
    const abs = Math.abs(p50)
    const verb = p50 > 0 ? 'rose' : p50 < 0 ? 'fell' : 'held steady'
    const move = p50 === 0 ? '' : ` ${fmtNum(abs, 1)} pp`
    first = `Stocks above the 50-DMA ${verb}${move} over five sessions to ${fmtPct(latest.pct50, 1)}`
  } else {
    first = 'The five-session change in the 50-DMA share is not available'
  }

  let second
  if (isFiniteNumber(p200)) {
    const abs = Math.abs(p200)
    if (p200 === 0) second = `the 200-DMA share held at ${fmtPct(latest.pct200, 1)}`
    else if (abs < STRENGTH_BAND_PP) second = `the 200-DMA share held near ${fmtPct(latest.pct200, 1)}`
    else if (p200 < 0) second = `the 200-DMA share slipped ${fmtNum(abs, 1)} pp to ${fmtPct(latest.pct200, 1)}`
    else second = `the 200-DMA share improved ${fmtNum(abs, 1)} pp to ${fmtPct(latest.pct200, 1)}`
  } else {
    second = 'the five-session change in the 200-DMA share is not available'
  }

  return `${first}, while ${second}.`
}

/** Everything "This week in breadth" needs: last 6 stored sessions + 1W deltas. */
export function getWeekStrip(history) {
  const source = Array.isArray(history) ? history : []
  const rows = source.slice(-(WEEK_SESSIONS + 1)).map((row) => ({
    date: row?.date ?? null,
    ...rowSnapshot(row),
  }))
  const delta = getWindowDelta(source, WEEK_SESSIONS)
  const trend50 = breadthTrend(delta.pct50)
  const trend200 = breadthTrend(delta.pct200)
  const averageDelta =
    isFiniteNumber(delta.pct50) && isFiniteNumber(delta.pct200)
      ? roundTo((delta.pct50 + delta.pct200) / 2, 1)
      : null
  const overall = breadthTrend(averageDelta)
  const hasMissing =
    rows.some(
      (row) =>
        row.netAdvances === null ||
        row.pct50 === null ||
        row.pct200 === null ||
        row.netHighLow === null,
    ) ||
    delta.pct50 === null ||
    delta.pct200 === null ||
    delta.netAdvances === null ||
    delta.netHighLow === null
  return {
    rows,
    delta,
    trend50,
    trend200,
    averageDelta,
    overall,
    hasMissing,
    takeaway: getWeekTakeaway(delta),
  }
}

/* -------------------------------------------------------------------------- */
/* Market-internals takeaways                                                 */
/* -------------------------------------------------------------------------- */

function lastValue(rows, key) {
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    if (rows[i][key] !== null && rows[i][key] !== undefined) return rows[i][key]
  }
  return null
}

function firstValue(rows, key) {
  for (let i = 0; i < rows.length; i += 1) {
    if (rows[i][key] !== null && rows[i][key] !== undefined) return rows[i][key]
  }
  return null
}

export function getInternalsTakeaways(rows) {
  const n = rows.length
  if (n === 0) {
    return {
      participation: 'No stored history is available for this window.',
      pressure: 'No stored history is available for this window.',
      adLine: 'No stored history is available for this window.',
      highsLows: 'No stored history is available for this window.',
    }
  }

  const first50 = firstValue(rows, 'pct50')
  const first200 = firstValue(rows, 'pct200')
  const last50 = lastValue(rows, 'pct50')
  const last200 = lastValue(rows, 'pct200')

  let participation
  if (last50 === null && last200 === null) {
    participation = 'Moving-average participation is not available for this window.'
  } else if (n > 1 && first50 !== null && first200 !== null && last50 !== null && last200 !== null) {
    participation = `Over ${fmtInt(n)} sessions, 50-DMA participation moved from ${fmtPct(first50, 1)} to ${fmtPct(last50, 1)}, and 200-DMA participation from ${fmtPct(first200, 1)} to ${fmtPct(last200, 1)}.`
  } else {
    const parts = []
    if (last50 !== null) parts.push(`${fmtPct(last50, 1)} above the 50-day average`)
    if (last200 !== null) parts.push(`${fmtPct(last200, 1)} above the 200-day average`)
    participation = `${parts.join('; ')} at the latest close.`
  }

  const netRows = rows.filter(
    (r) =>
      r.adv !== null &&
      r.adv !== undefined &&
      Number.isFinite(r.adv) &&
      r.dec !== null &&
      r.dec !== undefined &&
      Number.isFinite(r.dec),
  )
  let pressure
  if (netRows.length === 0) {
    pressure = 'Daily advance and decline counts are not available for this window.'
  } else {
    const upDays = netRows.filter((r) => r.adv > r.dec).length
    const flatDays = netRows.filter((r) => r.adv === r.dec).length
    let best = netRows[0]
    let worst = netRows[0]
    for (const row of netRows) {
      if (row.adv - row.dec > best.adv - best.dec) best = row
      if (row.adv - row.dec < worst.adv - worst.dec) worst = row
    }
    const bestNet = best.adv - best.dec
    const worstNet = worst.adv - worst.dec
    const flatText =
      flatDays > 0
        ? ` (${fmtInt(flatDays)} ${flatDays === 1 ? 'session was' : 'sessions were'} level)`
        : ''
    const pressureBits = [
      `Advances outnumbered declines on ${fmtInt(upDays)} of ${fmtInt(netRows.length)} sessions${flatText}.`,
    ]
    if (bestNet > 0) {
      pressureBits.push(
        `The widest positive net was ${fmtSigned(bestNet, 0)} on ${fmtDateShort(best.date)}.`,
      )
    }
    if (worstNet < 0) {
      pressureBits.push(
        `The widest negative net was ${fmtSigned(worstNet, 0)} on ${fmtDateShort(worst.date)}.`,
      )
    }
    pressure = pressureBits.join(' ')
  }

  const lineRows = rows.filter(
    (r) => r.adLine !== null && r.adLine !== undefined && Number.isFinite(r.adLine),
  )
  let adLine
  if (lineRows.length === 0) {
    adLine = 'Cumulative net advances are not available for this window.'
  } else {
    const endLine = lineRows[lineRows.length - 1].adLine
    let peak = lineRows[0]
    for (const row of lineRows) if (row.adLine > peak.adLine) peak = row
    let trough = lineRows[0]
    for (const row of lineRows) if (row.adLine < trough.adLine) trough = row
    adLine = `Cumulative net advances end the window at ${fmtSigned(endLine, 0)}. The line peaked at ${fmtSigned(peak.adLine, 0)} on ${fmtDateShort(peak.date)} and reached its low of ${fmtSigned(trough.adLine, 0)} on ${fmtDateShort(trough.date)}.`
  }

  const hlRows = rows.filter(
    (r) =>
      r.highs !== null &&
      r.highs !== undefined &&
      Number.isFinite(r.highs) &&
      r.lows !== null &&
      r.lows !== undefined &&
      Number.isFinite(r.lows),
  )
  const hlUpDays = hlRows.filter((r) => r.highs > r.lows).length
  const hlLatest = hlRows[hlRows.length - 1]
  const highsLows =
    hlRows.length === 0 || !hlLatest
      ? '52-week highs and lows are not available for this window.'
      : `52-week highs outnumbered lows on ${fmtInt(hlUpDays)} of ${fmtInt(hlRows.length)} sessions. Latest: ${fmtInt(hlLatest.highs)} highs against ${fmtInt(hlLatest.lows)} lows, a net of ${fmtSigned(hlLatest.highs - hlLatest.lows, 0)}.`

  return { participation, pressure, adLine, highsLows }
}
