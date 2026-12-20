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
  return source === 'constituents'
    ? 'Official sector index close was unavailable for the 3-month window — showing the equal-weight average 3-month return of the sector’s stocks.'
    : 'Official NSE sector index close-to-close change over the last three months.'
}

export function stockReturnTitle(meta) {
  const baseDate = meta?.return3mBaseDate
  const asOf = meta?.asOf
  return `3-month price return: close on ${fmtDateShort(baseDate)} to close on ${fmtDateShort(asOf)} (split/bonus adjusted)`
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
