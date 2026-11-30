// Figma "Burger Section Waypoint": a column of ticks on the page's right edge, one per
// section, where the section being read gets the long ink tick (State=Default). Hovering
// the ticks, or tabbing into them, opens the section menu over them (State=Actived-PopUp);
// a row jumps to its section. Shown on desktop only (CSS).
import { useEffect, useState } from 'react'
import { CaretRight } from './icons'

// The short ticks' widths in the Figma waypoint (the long one is the full 33px).
const TICK_WIDTHS = [20, 25, 15, 15, 25, 12, 16, 27, 26, 15, 20]

/**
 * `sections` are `{ id, number, name }`; each id is the id of that section's heading,
 * which sits inside the section's <section>.
 */
export default function SectionWaypoint({ sections, label, className = '' }) {
  const [active, setActive] = useState(sections[0]?.id)

  useEffect(() => {
    const headings = sections.map((s) => document.getElementById(s.id)).filter(Boolean)
    // A section counts as read once its heading passes the top third of the viewport.
    const pick = () => {
      const line = window.innerHeight * 0.3
      let current = headings[0]
      for (const h of headings) if (h.getBoundingClientRect().top <= line) current = h
      // The last section may be too short to reach the line; once it is wholly in view
      // the page is at its end, so it is the one being read.
      const last = headings.at(-1)
      const lastSection = last?.closest('section')
      if (lastSection && lastSection.getBoundingClientRect().bottom <= window.innerHeight) current = last
      if (current) setActive(current.id)
    }
    pick()
    // The page scrolls inside its own container, so listen in the capture phase.
    window.addEventListener('scroll', pick, { capture: true, passive: true })
    window.addEventListener('resize', pick)
    return () => {
      window.removeEventListener('scroll', pick, { capture: true })
      window.removeEventListener('resize', pick)
    }
  }, [sections])

  const jump = (id) => (e) => {
    const heading = document.getElementById(id)
    if (!heading) return
    e.preventDefault()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Scroll to the section, not the heading: a heading that has not risen into place yet
    // would land too low and then slide up under the header.
    const target = heading.closest('section') ?? heading
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    heading.focus({ preventScroll: true })
  }

  return (
    <nav className={`section-waypoint ${className}`} aria-label={label}>
      <div className="section-waypoint__inner">
        <ul className="section-waypoint__ticks" aria-hidden="true">
          {sections.map((s, i) => (
            <li
              key={s.id}
              className={`section-waypoint__tick ${active === s.id ? 'is-active' : ''}`}
              style={{ '--tick': `${TICK_WIDTHS[i % TICK_WIDTHS.length]}px` }}
            />
          ))}
        </ul>
        <ul className="section-waypoint__menu">
          {sections.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className="section-waypoint__link"
                aria-current={active === s.id ? 'location' : undefined}
                onClick={jump(s.id)}
              >
                <span className="section-waypoint__number">
                  {active === s.id && <CaretRight size={12} aria-hidden="true" focusable="false" />}
                  {s.number}
                </span>
                {s.name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
