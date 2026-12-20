import taglineSvg from '../assets/altair-tagline.svg?raw'

/**
 * The Altair signature: “We see beyond the horizon” drawn as an outlined
 * Ruqaa calligraphic lockup with a horizon stroke and a single star point.
 * The SVG carries its own role="img" and aria-label; colour follows currentColor.
 */
export default function Calligraphy({ className = '' }) {
  return (
    <span
      className={`calligraphy block select-none ${className}`}
      // Trusted, locally generated SVG asset (web/src/assets/altair-tagline.svg).
      dangerouslySetInnerHTML={{ __html: taglineSvg }}
    />
  )
}
