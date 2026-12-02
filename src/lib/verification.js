// A studio's label (studios.verification), set by admins: Figma "Profiles" categories
// Verified-ADGI, Verified-Admin, Non-Verified and Danger. VerificationBadge draws it.
import t from '../i18n/id'

/** Admin choices in label order; `value` matches studios.verification. */
export const VERIFICATIONS = ['adgi', 'admin', 'unverified', 'danger'].map((value) => ({
  value,
  label: t.verification[value],
}))

/** A studio's label; records without one (older snapshots) count as unverified. */
export const verificationOf = (studio) => (t.verification[studio?.verification] ? studio.verification : 'unverified')
