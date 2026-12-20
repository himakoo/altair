// Semantic tone system shared by chips, badges, gauges and labels.
// Full class names are written out so Tailwind picks them up at build time.

export const TONE = {
  bullish: {
    text: 'text-up',
    bg: 'bg-up-soft',
    border: 'border-up-soft',
    dot: 'bg-up-fill',
    color: 'var(--up)',
    fill: 'var(--up-fill)',
  },
  bearish: {
    text: 'text-down',
    bg: 'bg-down-soft',
    border: 'border-down-soft',
    dot: 'bg-down-fill',
    color: 'var(--down)',
    fill: 'var(--down-fill)',
  },
  amber: {
    text: 'text-amber',
    bg: 'bg-amber-soft',
    border: 'border-amber-soft',
    dot: 'bg-amber-fill',
    color: 'var(--amber)',
    fill: 'var(--amber-fill)',
  },
  neutral: {
    text: 'text-muted',
    bg: 'bg-chip',
    border: 'border-line',
    dot: 'bg-subtle',
    color: 'var(--muted)',
    fill: 'var(--subtle)',
  },
}

export function tone(value) {
  return TONE[value] || TONE.neutral
}

/** Colour for a participating-breadth reading: strong >= 60, mixed 40–60, weak < 40. */
export function levelTone(pct) {
  if (pct === null || pct === undefined) return 'neutral'
  if (pct >= 60) return 'bullish'
  if (pct >= 40) return 'amber'
  return 'bearish'
}

export function levelColorVar(pct) {
  if (pct === null || pct === undefined) return 'var(--flat-fill)'
  if (pct >= 60) return 'var(--up-fill)'
  if (pct >= 40) return 'var(--amber-fill)'
  return 'var(--down-fill)'
}

export function levelTextColorVar(pct) {
  if (pct === null || pct === undefined) return 'var(--muted)'
  if (pct >= 60) return 'var(--up)'
  if (pct >= 40) return 'var(--amber)'
  return 'var(--down)'
}

export function levelBarClass(pct) {
  return {
    bullish: 'bg-up-fill',
    amber: 'bg-amber-fill',
    bearish: 'bg-down-fill',
    neutral: 'bg-flat-fill',
  }[levelTone(pct)]
}

export function levelTextClass(pct) {
  return {
    bullish: 'text-up',
    amber: 'text-amber',
    bearish: 'text-down',
    neutral: 'text-muted',
  }[levelTone(pct)]
}

export function changeTone(value) {
  if (value === null || value === undefined || value === 0) return 'neutral'
  return value > 0 ? 'bullish' : 'bearish'
}

export function changeTextClass(value) {
  if (value === null || value === undefined || value === 0) return 'text-muted'
  return value > 0 ? 'text-up' : 'text-down'
}

/** Directional colour on the cobalt/carbon hero, where accessible tints differ. */
export function heroTone(value) {
  if (value === null || value === undefined || value === 0) return 'text-hero-ink'
  return value > 0 ? 'text-up-on-hero' : 'text-down-on-hero'
}
