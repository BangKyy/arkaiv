// Figma "Profiles" (Category=Verified-ADGI | Verified-Admin | Non-Verified | Danger): the
// square label on a studio's logo (lib/verification). Each value has its own color
// (index.css, .verification--*) and fill-weight seal.
import { Medal, SealCheck, SealQuestion, SealWarning } from './icons'
import t from '../i18n/id'

const ICONS = { adgi: Medal, admin: SealCheck, unverified: SealQuestion, danger: SealWarning }

/**
 * The label as an icon box; `kind` is a studios.verification value. It names itself to
 * screen readers (role img), unless `decorative` because the label is written nearby.
 */
export default function VerificationBadge({ kind, size, decorative = false, className = '' }) {
  const Icon = ICONS[kind] ?? ICONS.unverified
  const label = t.verification[kind] ?? t.verification.unverified
  return (
    <span
      className={`verification verification--${kind} ${className}`}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}
      title={label}
    >
      <Icon size={size} weight="fill" aria-hidden="true" focusable="false" />
    </span>
  )
}
