// Small building blocks shared by the list, the summary card and the profile.
import { RegionTag, TagCategory } from './Tags'
import { CategoryIcon, Medal, ThumbsDown, ThumbsUp } from './icons'
import { accentFor } from '../lib/colors'
import { formatCode, getArea, getCategory } from '../lib/catalog'
import t from '../i18n/id'

/** The studio's code on its accent color, like the tab on a dossier folder. */
export function CodeTab({ studio, className = '' }) {
  const { bg, fg } = accentFor(studio.accent)
  return (
    <span className={`code-tab ${className}`} style={{ background: bg, color: fg }}>
      {formatCode(studio.code)}
    </span>
  )
}

/** The primary category is the tinted "Filled" tag, the others the ink-outlined "Netral" one. */
export function CategoryChips({ ids, primary }) {
  return (
    <ul className="chips">
      {ids.map((id) =>
        getCategory(id) ? (
          <li key={id}>
            <TagCategory category={id} variant={id === primary ? 'filled' : 'outlined-netral'} />
          </li>
        ) : null,
      )}
    </ul>
  )
}

/** Region tag; `compact` drops its outline for dense rows and cards. */
export function AreaTag({ id, compact = false }) {
  return <RegionTag id={id} bordered={!compact} />
}

/**
 * The badge row of the map's short profiles and list cards (Figma "CardPreview" and
 * "Map/Sidebar"): the area code on its region color, then one 12px icon box per category.
 * `meta` adds the "Map/Sidebar" extras: the ADGI medal after the code, and the like and
 * dislike counts ("Tag/Rate") when the archive records them. A span, so it can sit inside
 * the list's card buttons.
 */
export function StudioBadges({ studio, meta = false }) {
  const area = getArea(studio.area)
  const rated = Number.isFinite(studio.likes) && Number.isFinite(studio.dislikes)
  return (
    <span className="studio-badges">
      {area && (
        <span className="studio-badges__code" style={{ '--region': `var(--region-${studio.area})` }}>
          <span className="visually-hidden">{area.name}, </span>
          {area.code}
        </span>
      )}
      {meta && studio.lastVerified && (
        <span className="studio-badges__medal" title={t.profile.verifiedAdgi}>
          <Medal size={14} weight="fill" aria-hidden="true" focusable="false" />
          <span className="visually-hidden">{t.profile.verifiedAdgi}, </span>
        </span>
      )}
      {/* The category names follow in text, so the icons are decorative. */}
      {studio.categories.map((id) => (
        <span key={id} className="studio-badges__icon">
          <CategoryIcon icon={getCategory(id)?.icon} size={12} />
        </span>
      ))}
      {meta && rated && (
        <span className="studio-badges__rates">
          <span className="studio-badges__rate">
            <ThumbsUp size={12} weight="fill" aria-hidden="true" focusable="false" />
            {studio.likes.toLocaleString('id-ID')}
            <span className="visually-hidden"> {t.profile.likes}, </span>
          </span>
          <span className="studio-badges__rate">
            <ThumbsDown size={12} weight="fill" aria-hidden="true" focusable="false" />
            {studio.dislikes.toLocaleString('id-ID')}
            <span className="visually-hidden"> {t.profile.dislikes}</span>
          </span>
        </span>
      )}
    </span>
  )
}
