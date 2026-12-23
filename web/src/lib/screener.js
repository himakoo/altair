// Screener model: pure helpers that turn the payload's sector constituent
// lists into one deduplicated stock universe and rank it by price return.

export const WINDOWS = [
  {
    key: '1m',
    months: 1,
    short: '1M',
    unit: 'month',
    label: '1-month',
    field: 'return1m',
    baseKey: 'return1mBaseDate',
  },
  {
    key: '3m',
    months: 3,
    short: '3M',
    unit: 'months',
    label: '3-month',
    field: 'return3m',
    baseKey: 'return3mBaseDate',
  },
  {
    key: '6m',
    months: 6,
    short: '6M',
    unit: 'months',
    label: '6-month',
    field: 'return6m',
    baseKey: 'return6mBaseDate',
  },
]

export const DEFAULT_WINDOW = '1m'
export const SCREENER_PAGE_SIZE = 25

const NUMERIC_FIELDS = [
  'close',
  'changePct',
  'return1m',
  'return3m',
  'return6m',
  'above50',
  'above200',
  'high52',
  'low52',
]

export function windowDef(key) {
  return WINDOWS.find((w) => w.key === key) ?? WINDOWS[0]
}

/** "NIFTY PSU Bank" -> "PSU Bank" (chips only; full names stay in labels). */
export function sectorShortName(name) {
  return String(name ?? '').replace(/^NIFTY\s+/i, '')
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value)
}

/**
 * One entry per stock across every tracked sector's constituent list. Stocks
 * that belong to two sector indices (for example a bank that is also in the
 * PSU Bank index) appear once: the first sector in payload order is the
 * primary home, and `sectorKeys` keeps every membership for filtering.
 */
export function buildUniverse(sectors, stocks = null) {
  const sectorList = Array.isArray(sectors) ? sectors : []
  if (Array.isArray(stocks)) {
    const byKey = new Map(sectorList.map((sector) => [sector.key, sector]))
    return stocks
      .filter((stock) => stock && stock.symbol)
      .map((stock) => {
        const sectorKeys = (Array.isArray(stock.sectors) ? stock.sectors : []).filter((key) =>
          byKey.has(key),
        )
        const sectorNames = sectorKeys.map((key) => byKey.get(key).name)
        return {
          ...stock,
          industryLabel: stock.industry || 'Other / Unclassified',
          sectorKey: sectorKeys[0] ?? null,
          sectorName: sectorNames[0] ?? null,
          sectorKeys,
          sectorNames,
        }
      })
  }

  const bySymbol = new Map()
  for (const sector of sectorList) {
    if (!sector) continue
    for (const stock of Array.isArray(sector.stocks) ? sector.stocks : []) {
      if (!stock || !stock.symbol) continue
      const existing = bySymbol.get(stock.symbol)
      if (!existing) {
        bySymbol.set(stock.symbol, {
          ...stock,
          industryLabel: stock.industry || 'Other / Unclassified',
          sectorKey: sector.key,
          sectorName: sector.name,
          sectorKeys: [sector.key],
          sectorNames: [sector.name],
        })
        continue
      }
      if (!existing.sectorKeys.includes(sector.key)) {
        existing.sectorKeys.push(sector.key)
        existing.sectorNames.push(sector.name)
      }
      if (!existing.name && stock.name) existing.name = stock.name
      if (!existing.industry && stock.industry) existing.industry = stock.industry
      for (const field of NUMERIC_FIELDS) {
        const current = existing[field]
        if ((current === null || current === undefined) && stock[field] !== null && stock[field] !== undefined) {
          existing[field] = stock[field]
        }
      }
    }
  }
  return Array.from(bySymbol.values())
}

/**
 * Rank stocks by one return field, highest first. Stocks without a finite
 * reading for that window are excluded from the ranking and counted in
 * `missing` so the UI can say so instead of filling in a value.
 */
export function rankByWindow(universe, field) {
  const rows = []
  let missing = 0
  for (const stock of universe) {
    const value = stock[field]
    if (isFiniteNumber(value)) rows.push({ ...stock, value })
    else missing += 1
  }
  rows.sort((a, b) => b.value - a.value || a.symbol.localeCompare(b.symbol))
  return { ranked: rows.map((stock, index) => ({ ...stock, rank: index + 1 })), missing }
}

export function median(values) {
  const nums = values.filter(isFiniteNumber).sort((a, b) => a - b)
  if (nums.length === 0) return null
  const mid = Math.floor(nums.length / 2)
  return nums.length % 2 === 0 ? (nums[mid - 1] + nums[mid]) / 2 : nums[mid]
}

export function summariseRanks(ranked) {
  let up = 0
  let down = 0
  let flat = 0
  for (const stock of ranked) {
    if (stock.value > 0) up += 1
    else if (stock.value < 0) down += 1
    else flat += 1
  }
  return {
    total: ranked.length,
    up,
    down,
    flat,
    median: median(ranked.map((stock) => stock.value)),
  }
}

/** Stock-level tooltip for any return window, e.g. "1-month price return: …". */
export function stockWindowTitle(win, meta) {
  const base = meta?.[win.baseKey]
  const asOf = meta?.asOf
  const fmt = (iso) => {
    if (!iso) return '—'
    const d = new Date(`${iso}T00:00:00`)
    if (Number.isNaN(d.getTime())) return iso
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
  }
  return `${win.label} price return: close on ${fmt(base)} to close on ${fmt(asOf)} (split/bonus adjusted)`
}

/** Signed return text with an explicit plus or minus sign. */
export function formatReturn(value) {
  return fmtSigned(value, 2, '%')
}
