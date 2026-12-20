export default function SectionHeading({ id, title, description, aside, className = '' }) {
  return (
    <div className={`flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6 ${className}`}>
      <div className="min-w-0 max-w-[660px]">
        <h2
          id={id}
          className="font-display text-[clamp(31px,5.6vw,45px)] font-bold leading-[0.98] tracking-[-0.035em] text-ink"
        >
          {title}
        </h2>
        {description ? (
          <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted sm:text-sm">{description}</p>
        ) : null}
      </div>
      {aside ? <div className="min-w-0 shrink-0">{aside}</div> : null}
    </div>
  )
}
