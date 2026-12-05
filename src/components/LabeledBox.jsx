// "Box with inner labels" from the Figma library: an ink-outlined box whose label sits
// in a dark tab on its top-left edge. Variants: Process step (text on the lighter
// surface, with an optional large Doto watermark), Analytic (a count with its icon),
// Category (lg: two columns, sm: one) and Region (one row per region tag).
// Boxes take Framer Motion props, so a parent can bring them in one by one; the
// watermark then slides up from the box's bottom edge.
import { motion } from 'motion/react'
import { CategoryIcon } from './icons'
import { RegionTag } from './Tags'
import { areas, categories } from '../lib/catalog'
import { EASE_OUT, rise } from '../lib/motion'

// Box variants: `rise`, and on `show` the watermark follows once the box is in.
const box = { ...rise, show: { ...rise.show, transition: { ...rise.show.transition, when: 'beforeChildren' } } }
const watermarkIn = {
  hidden: { y: 80 },
  show: { y: 0, transition: { duration: 0.9, ease: EASE_OUT } },
}

export default function LabeledBox({ label, watermark, className = '', children, ...rest }) {
  return (
    <motion.section
      className={`labeled-box ${watermark !== undefined ? 'labeled-box--step' : ''} ${className}`}
      variants={box}
      {...rest}
    >
      <h3 className="labeled-box__label">{label}</h3>
      {children}
      {watermark && (
        <motion.span className="labeled-box__watermark" variants={watermarkIn} aria-hidden="true">
          {watermark}
        </motion.span>
      )}
    </motion.section>
  )
}

/** Process step: a short statement with a watermark letter, e.g. label "Kriteria A", watermark "A". */
export function StepBox({ label, watermark, children, ...rest }) {
  return (
    <LabeledBox label={label} watermark={watermark} {...rest}>
      <p className="labeled-box__text">{children}</p>
    </LabeledBox>
  )
}

/**
 * Analytic: a count beside its icon over a short caption, with the icon drawn large and
 * faint in the corner. `icon` is a Phosphor component, `weight` its Phosphor weight.
 */
export function StatBox({ label, icon: Icon, weight = 'regular', value, children, ...rest }) {
  return (
    <LabeledBox label={label} className="labeled-box--stat" {...rest}>
      <div className="labeled-box__stat">
        <p className="labeled-box__count">
          <span className="labeled-box__count-icon">
            <Icon size={26} weight={weight} aria-hidden="true" focusable="false" />
          </span>
          {value}
        </p>
        <p className="labeled-box__caption">{children}</p>
      </div>
      <Icon className="labeled-box__mark" size={192} weight={weight} aria-hidden="true" focusable="false" />
    </LabeledBox>
  )
}

// The order of the Figma "Cara membaca kode" legend, read down each column; the
// one-column layout (tablet, phone) lists them in this order too.
const CATEGORY_ORDER = ['branding', 'motion', 'illustration', 'editorial', 'uiux']
const legendCategories = [...categories].sort(
  (a, b) => CATEGORY_ORDER.indexOf(a.id) - CATEGORY_ORDER.indexOf(b.id),
)

/**
 * All categories with their icons. `size` 'lg' (two columns, filled column by column)
 * or 'sm' (one column). With an odd number of categories, lg closes its second column
 * with an empty cell, so every row is a full pair of ruled cells.
 */
export function CategoryBox({ label = 'Kategori', size = 'lg', ...rest }) {
  const rows = Math.ceil(legendCategories.length / 2)
  const cells = size === 'lg' ? rows * 2 : legendCategories.length
  return (
    <LabeledBox label={label} className={`labeled-box--list labeled-box--cat-${size}`} {...rest}>
      <ul className="labeled-box__list" style={{ '--rows': rows }}>
        {Array.from({ length: cells }, (_, i) => {
          const c = legendCategories[i]
          const classes = [
            'labeled-box__row',
            size === 'lg' && i >= rows && 'labeled-box__row--col2',
            (i === rows - 1 || i === cells - 1) && 'labeled-box__row--col-end',
            i === legendCategories.length - 1 && 'labeled-box__row--last',
            !c && 'labeled-box__row--empty',
          ]
            .filter(Boolean)
            .join(' ')
          return c ? (
            <li key={c.id} className={classes}>
              <CategoryIcon icon={c.icon} size={18} />
              {c.name}
            </li>
          ) : (
            <li key="empty" className={classes} aria-hidden="true" />
          )
        })}
      </ul>
    </LabeledBox>
  )
}

// The order of the Figma "Cara membaca kode" legend; areas.json keeps the map's order.
const REGION_ORDER = ['pusat', 'selatan', 'barat', 'timur', 'utara']
const legendAreas = [...areas].sort((a, b) => REGION_ORDER.indexOf(a.id) - REGION_ORDER.indexOf(b.id))

/** All regions as rows of region tags. */
export function RegionBox({ label = 'Wilayah', ...rest }) {
  return (
    <LabeledBox label={label} className="labeled-box--list" {...rest}>
      <ul className="labeled-box__list labeled-box__list--regions">
        {legendAreas.map((a) => (
          <li key={a.id}>
            <RegionTag id={a.id} bordered={false} className="labeled-box__region" />
          </li>
        ))}
      </ul>
    </LabeledBox>
  )
}
