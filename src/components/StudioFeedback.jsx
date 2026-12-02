import { useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import Button from './Button'
import { TextArea, TextField } from './Fields'
import { Flag, ThumbsDown, ThumbsUp, X } from './icons'
import { hasSupabase, myReaction, reactToStudio, sendSubmission } from '../lib/studios'
import { track } from '../lib/analytics'
import { REACTIONS } from '../lib/features'
import t from '../i18n/id'

const DETAILS_MAX = 500
const REASONS = Object.entries(t.profile.reportReasons).map(([value, label]) => ({ value, label }))

/**
 * Like, dislike and "Laporkan" on a studio page (no Figma design yet; built from the
 * outlined buttons and the "Tag/Rate" icons). A visitor counts once per studio: pressing
 * the same button again takes it back. Counts update at once and roll back if saving fails.
 */
export default function StudioFeedback({ studio }) {
  const [mine, setMine] = useState(() => myReaction(studio.slug))
  const [counts, setCounts] = useState({ likes: studio.likes ?? 0, dislikes: studio.dislikes ?? 0 })
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const dialogRef = useRef(null)

  const react = async (reaction) => {
    const next = mine === reaction ? null : reaction
    const before = { mine, counts }
    // Shown at once; the saved counts replace these when they arrive.
    setMine(next)
    setCounts((c) => ({
      likes: c.likes + (next === 'like') - (mine === 'like'),
      dislikes: c.dislikes + (next === 'dislike') - (mine === 'dislike'),
    }))
    setBusy(true)
    setFailed(false)
    try {
      setCounts(await reactToStudio(studio.slug, next))
      track('studio_reaction', { studio: studio.slug, reaction: next ?? 'none' })
    } catch {
      setMine(before.mine)
      setCounts(before.counts)
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const reactions = [
    { value: 'like', label: t.profile.like, Icon: ThumbsUp, count: counts.likes },
    { value: 'dislike', label: t.profile.dislike, Icon: ThumbsDown, count: counts.dislikes },
  ]

  return (
    <div className="studio-feedback" role="group" aria-label={t.profile.feedbackLabel}>
      {/* Like / dislike wait for the MVP (lib/features); Laporkan is live. */}
      {REACTIONS && reactions.map(({ value, label, Icon, count }) => (
        <button
          key={value}
          type="button"
          className="studio-feedback__react"
          aria-pressed={mine === value}
          disabled={busy || !hasSupabase}
          onClick={() => react(value)}
        >
          <Icon size={20} weight={mine === value ? 'fill' : 'regular'} aria-hidden="true" focusable="false" />
          <span className="visually-hidden">{label}: </span>
          {count.toLocaleString('id-ID')}
        </button>
      ))}
      <Button
        variant="outlined"
        size="md"
        icon={Flag}
        iconPosition="left"
        className="studio-feedback__report"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
      >
        {t.profile.report}
      </Button>
      <p className="studio-feedback__status" role="status">
        {failed ? t.profile.reactionFailed : ''}
      </p>
      <ReportDialog ref={dialogRef} studio={studio} />
    </div>
  )
}

/** "Laporkan studio": a short form into the review queue (submissions, kind 'report'). */
function ReportDialog({ ref, studio }) {
  const id = useId()
  const [reason, setReason] = useState('')
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle') // idle | sending | sent | error

  const close = () => ref.current?.close()
  // A sent report starts a fresh form next time; an unsent one is kept.
  const onClose = () => {
    if (status !== 'sent') return
    setReason('')
    setErrors({})
    setStatus('idle')
  }

  const submit = async (e) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const details = form.get('details')?.trim() ?? ''
    const email = form.get('email')?.trim() ?? ''
    const next = {}
    if (!reason) next.reason = t.profile.reportPickReason
    if (reason === 'other' && !details) next.details = t.profile.reportNeedDetails
    if (email && !/^\S+@\S+\.\S+$/.test(email)) next.email = t.profile.reportBadEmail
    setErrors(next)
    if (Object.keys(next).length) {
      e.currentTarget.querySelector('[aria-invalid="true"]')?.focus()
      return
    }
    setStatus('sending')
    try {
      await sendSubmission({
        kind: 'report',
        studioSlug: studio.slug,
        payload: {
          name: studio.name,
          reason: t.profile.reportReasons[reason],
          ...(details && { details }),
          ...(email && { email }),
        },
      })
      track('studio_report', { studio: studio.slug, reason })
      setStatus('sent')
    } catch {
      setStatus('error')
    }
  }

  return (
    <dialog ref={ref} className="report-dialog" aria-labelledby={`${id}-title`} onClose={onClose}>
      <div className="report-dialog__head">
        <h2 id={`${id}-title`} className="report-dialog__title">
          {t.profile.reportTitle}
        </h2>
        <button type="button" className="report-dialog__close" onClick={close}>
          <X size={22} aria-hidden="true" focusable="false" />
          <span className="visually-hidden">{t.profile.reportClose}</span>
        </button>
      </div>

      {status === 'sent' ? (
        <>
          <p className="notice" role="status">
            {t.profile.reportSent}
          </p>
          <Button size="lg" className="report-dialog__done" onClick={close}>
            {t.profile.reportClose}
          </Button>
        </>
      ) : (
        <form className="register-form report-form" noValidate onSubmit={submit}>
          <p className="report-form__intro">{t.profile.reportIntro(studio.name)}</p>
          <fieldset
            className="report-form__reasons"
            aria-describedby={errors.reason ? `${id}-reason-error` : undefined}
          >
            <legend className="field__label">{t.profile.reportReason}</legend>
            {REASONS.map((r) => (
              <label key={r.value} className="report-form__reason">
                <input
                  type="radio"
                  name="reason"
                  value={r.value}
                  checked={reason === r.value}
                  onChange={() => {
                    setReason(r.value)
                    setErrors((prev) => ({ ...prev, reason: undefined, details: undefined }))
                  }}
                  aria-invalid={errors.reason ? true : undefined}
                />
                {r.label}
              </label>
            ))}
            {errors.reason && (
              <p id={`${id}-reason-error`} className="field__hint register-form__error">
                {errors.reason}
              </p>
            )}
            {reason === 'wrong' && (
              <p className="field__hint report-form__fix">
                <Link to={`/daftar?koreksi=${studio.slug}`}>{t.profile.reportFixData}</Link>
              </p>
            )}
          </fieldset>
          <TextArea
            name="details"
            label={reason === 'other' ? t.profile.reportDetailsRequired : t.profile.reportDetails}
            maxLength={DETAILS_MAX}
            rows={4}
            hint={t.profile.reportDetailsHint}
            error={errors.details}
            className="report-form__details"
          />
          <TextField
            name="email"
            type="email"
            label={
              <>
                {t.profile.reportEmail} <span className="field__optional">(opsional)</span>
              </>
            }
            placeholder="nama@email.com"
            hint={t.profile.reportEmailHint}
            error={errors.email}
            autoComplete="email"
          />
          {status === 'error' && (
            <p className="notice notice--error" role="alert">
              {t.profile.reportFailed}
            </p>
          )}
          <div className="report-form__actions">
            <Button type="submit" size="lg" disabled={status === 'sending' || !hasSupabase}>
              {t.profile.reportSend}
            </Button>
            <Button variant="outlined" size="lg" onClick={close}>
              {t.profile.reportCancel}
            </Button>
          </div>
        </form>
      )}
    </dialog>
  )
}
