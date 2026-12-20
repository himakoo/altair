// The Altair wordmark, set as a square-pixel LED matrix.
// Each glyph is drawn on a 5 × 7 grid of square lamps separated by a narrow
// gap, so the logo reads like a dot-matrix display board with crisp square
// cells. Cells inherit `currentColor`, so the mark follows the edition theme.

const GLYPHS = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
}

const WORD = 'ALTAIR'
const GLYPH_W = 5
const GLYPH_H = 7
const GAP = 1
const PAD = 1
const COLS = PAD * 2 + WORD.length * GLYPH_W + (WORD.length - 1) * GAP
const ROWS = PAD * 2 + GLYPH_H
const INSET = 0.12
const CELL = 0.76

const LIT_CELLS = (() => {
  const cells = []
  let x = PAD
  for (const char of WORD) {
    const glyph = GLYPHS[char]
    glyph.forEach((row, ry) => {
      for (let cx = 0; cx < row.length; cx += 1) {
        if (row[cx] === '#') cells.push([x + cx, PAD + ry])
      }
    })
    x += GLYPH_W + GAP
  }
  return cells
})()

/**
 * Decorative square-LED "ALTAIR" mark. Consumers supply the accessible name
 * (the header link carries a visually hidden "ALTAIR").
 */
export default function LedWordmark({ className = '' }) {
  return (
    <svg
      viewBox={`0 0 ${COLS} ${ROWS}`}
      className={className}
      aria-hidden="true"
      focusable="false"
      shapeRendering="crispEdges"
    >
      {LIT_CELLS.map(([cx, cy]) => (
        <rect
          key={`${cx}-${cy}`}
          x={cx + INSET}
          y={cy + INSET}
          width={CELL}
          height={CELL}
          fill="currentColor"
        />
      ))}
    </svg>
  )
}
