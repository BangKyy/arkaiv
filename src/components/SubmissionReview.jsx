import { useState } from 'react'
import { Link } from 'react-router'
import Button from './Button'
import StudioEditor from './StudioEditor'
import VerificationBadge from './VerificationBadge'
import { verificationOf } from '../lib/verification'
import { TextArea } from './Fields'
import t from '../i18n/id'
import { categoryName, getArea, photoTags } from '../lib/catalog'
import { KIND_LABEL, STATUS_LABEL, formatDateTime, friendlyError, reviewSubmission } from '../lib/admin'

// Payload keys from RegisterForm and RemovalForm, in display order.
const FIELDS = [
  ['name', 'Nama studio'],
  ['address', 'Alamat'],
  ['area', 'Wilayah'],
  ['website', 'Website'],
  ['instagram', 'Instagram'],
  ['categories', 'Kategori'],
  ['description', 'Deskripsi'],
  ['logo_url', 'Logo'],
  ['cover_url', 'Gambar header'],
  ['founded_year', 'Sejak'],
  ['studio_type', 'Jenis'],
  ['specialties', 'Subspesialisasi'],
  ['approaches', 'Pendekatan & Proses'],
  ['approach', 'Catatan pendekatan'],
  ['process', 'Langkah proses'],
  ['people', 'Tim'],
  ['projects', 'Portofolio'],
  ['photos', 'Dokumentasi'],
  ['role', 'Hubungan dengan studio'],
  ['email', 'Email pengaju'],
  ['reason', 'Alasan'],
  ['details', 'Keterangan'],
]
// Fields a correction can change, compared against the current record.
const COMPARABLE = [
  'name',
  'address',
  'area',
  'website',
  'instagram',
  'categories',
  'description',
  'logo_url',
  'cover_url',
  'founded_year',
  'studio_type',
  'specialties',
  'approaches',
  'approach',
  'process',
  'people',
  'projects',
  'photos',
]
const IMAGES = new Set(['logo_url', 'cover_url'])
const tagLabel = (value) => photoTags.find((tag) => tag.value === value)?.label ?? value

// Rows of the list fields as review cards: [image key, title, details].
const ROWS = {
  approaches: (a) => [null, a.title, [a.body]],
  people: (p) => [p.photo, p.name, [p.role, p.internship && 'Internship']],
  projects: (p) => [p.image, p.title, [p.year, p.category && categoryName(p.category), p.description, p.url]],
  photos: (p) => [p.src, p.alt || 'Tanpa keterangan', [p.tag && tagLabel(p.tag)]],
}

const show = (key, v) => {
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return '—'
  if (key === 'categories') return v.map(categoryName).join(', ')
  if (key === 'area') return getArea(v)?.name ?? v
  if (key === 'website') return String(v).replace(/^https?:\/\//i, '').replace(/\/$/, '')
  if (key === 'instagram') return `@${String(v).replace(/^@/, '')}`
  if (key === 'specialties') return v.join(', ')
  if (key === 'process') return v.map((step, i) => `${i + 1}. ${step}`).join('\n')
  if (ROWS[key]) return v.map((row) => ROWS[key](row)[1]).join(', ')
  return String(v)
}
// Lists compare in full (a changed photo is a change); the rest as shown, ignoring case.
const same = (key, a, b) =>
  Array.isArray(a) || Array.isArray(b)
    ? JSON.stringify(a ?? []) === JSON.stringify(b ?? [])
    : show(key, a).toLowerCase() === show(key, b).toLowerCase()

/**
 * A value as shown in the review: uploaded images as a thumbnail linking to the file,
 * team members, projects and photos as a list with theirs.
 */
function Value({ field, value }) {
  if (ROWS[field] && value?.length) {
    return (
      <ul className="review__rows">
        {value.map((row, i) => {
          const [image, title, details] = ROWS[field](row)
          return (
            <li key={i}>
              {image && <Thumb src={image} className="review__image--card" />}
              <span>
                <strong>{title}</strong>
                {details.filter(Boolean).map((d) => (
                  <span key={d} className="review__row-detail">
                    {d}
                  </span>
                ))}
              </span>
            </li>
          )
        })}
      </ul>
    )
  }
  if (!IMAGES.has(field) || !value) return <span className="review__text">{show(field, value)}</span>
  return <Thumb src={value} className={`review__image--${field}`} />
}

function Thumb({ src, className }) {
  return (
    <a href={src} target="_blank" rel="noopener noreferrer" className={`review__image ${className}`}>
      <img src={src} alt="" />
      <span className="visually-hidden">Buka gambar (tab baru)</span>
    </a>
  )
}

/**
 * Detail and decision for one submission. Nothing changes in `studios` until the admin
 * approves here; approval and the change run as one transaction (review_submission).
 */
export default function SubmissionReview({ submission: sub, studios, onReviewed }) {
  const linked = studios.find((s) => s.id === sub.studio_id) ?? studios.find((s) => s.slug === sub.studio_slug)
  const [targetId, setTargetId] = useState(linked?.id ?? '')
  const [note, setNote] = useState('')
  const [removal, setRemoval] = useState('unpublish')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const target = studios.find((s) => s.id === targetId)
  const p = sub.payload ?? {}
  const pending = sub.status === 'pending'

  const decide = async (decision, extra = {}) => {
    setBusy(true)
    setError('')
    try {
      await reviewSubmission({ id: sub.id, decision, note, ...extra })
      onReviewed(decision)
    } catch (err) {
      setError(friendlyError(err))
      setBusy(false)
    }
  }

  const reject = () => {
    if (window.confirm('Tolak pengajuan ini? Data studio tidak akan berubah.')) decide('rejected')
  }
  // A report is followed up either by labelling the studio Bermasalah or by noting it.
  const approveReport = (danger) => {
    const text = danger
      ? `Tandai ${target.name} sebagai Bermasalah? Peringatan akan tampil di halaman studionya.`
      : `Tandai laporan ini sudah ditindaklanjuti? Label ${target.name} tidak berubah.`
    if (window.confirm(text)) decide('approved', { studioId: target.id, studio: danger ? { verification: 'danger' } : {} })
  }
  const approveRemoval = () => {
    const text =
      removal === 'delete'
        ? `Hapus permanen ${target.name} beserta seluruh datanya? Tindakan ini tidak bisa dibatalkan.`
        : `Sembunyikan ${target.name} dari peta (status kembali ke draf)?`
    if (window.confirm(text)) decide('approved', { studioId: target.id, studio: { removal } })
  }

  // The editor starts from the current record and takes every value the studio sent.
  const requested = Object.fromEntries(COMPARABLE.filter((k) => show(k, p[k]) !== '—').map((k) => [k, p[k]]))
  const initial = sub.kind === 'new' ? requested : target && { ...target, ...requested }

  return (
    <div className="review">
      <header className="review__head">
        <p className="review__kind">
          {KIND_LABEL[sub.kind]} · <span className={`review-status review-status--${sub.status}`}>{STATUS_LABEL[sub.status]}</span>
        </p>
        <h2 className="review__title">{p.name || 'Tanpa nama'}</h2>
        <p className="review__meta">
          Masuk {formatDateTime(sub.created_at)}
          {sub.studio_slug && (
            <>
              {' '}· dari profil <code>/studio/{sub.studio_slug}</code>
            </>
          )}
        </p>
      </header>

      {sub.kind === 'correction' && target ? (
        <section className="review__section">
          <h3 className="review__label">Perubahan yang diminta</h3>
          <div className="review__table-wrap">
            <table className="review__table">
              <thead>
                <tr>
                  <th scope="col">Data</th>
                  <th scope="col">Sekarang</th>
                  <th scope="col">Diajukan</th>
                </tr>
              </thead>
              <tbody>
                {COMPARABLE.map((k) => {
                  const changed = k in requested && !same(k, target[k], p[k])
                  return (
                    <tr key={k} className={changed ? 'is-changed' : ''}>
                      <th scope="row">{FIELDS.find(([key]) => key === k)[1]}</th>
                      <td>
                        <Value field={k} value={target[k]} />
                      </td>
                      <td>
                        <Value field={k} value={p[k]} />
                        {changed && <span className="visually-hidden"> (berubah)</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {p.email && <p className="review__meta">Email pengaju: {p.email}</p>}
        </section>
      ) : (
        <section className="review__section">
          <h3 className="review__label">Data yang diajukan</h3>
          <dl className="review__facts">
            {FIELDS.filter(([k]) => k in p).map(([k, label]) => (
              <div key={k}>
                <dt>{label}</dt>
                <dd>
                  <Value field={k} value={p[k]} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {!pending && (
        <section className="review__section">
          <h3 className="review__label">Hasil tinjauan</h3>
          <p className="review__meta">
            {STATUS_LABEL[sub.status]} {formatDateTime(sub.reviewed_at)}
            {linked && linked.status === 'published' && (
              <>
                {' '}· <Link to={`/studio/${linked.slug}`}>Lihat profil</Link>
              </>
            )}
          </p>
          {sub.review_note && <p className="review__note">{sub.review_note}</p>}
        </section>
      )}

      {pending && (
        <section className="review__section review__decide">
          <h3 className="review__label">Tinjau</h3>

          {sub.kind !== 'new' && (
            <div className="field field--input">
              <label className="field__label" htmlFor={`target-${sub.id}`}>
                Studio yang dimaksud*
              </label>
              <div className="field__box">
                <select
                  id={`target-${sub.id}`}
                  className="field__input review__select"
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                >
                  <option value="">Pilih studio…</option>
                  {studios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.slug}){s.status === 'published' ? '' : ' · draf'}
                    </option>
                  ))}
                </select>
              </div>
              {sub.studio_slug && !linked && (
                <p className="field__hint">Studio “{sub.studio_slug}” tidak ditemukan. Pilih secara manual.</p>
              )}
            </div>
          )}

          <TextArea
            label="Catatan tinjauan (internal)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Mis. alamat dicek lewat Google Maps, Instagram aktif"
            maxLength={500}
          />

          {sub.kind === 'removal' && target && (
            <fieldset className="choice choice--row">
              <legend className="choice__legend">Cara menghapus</legend>
              <div className="choice__options">
                {[
                  { value: 'unpublish', label: 'Sembunyikan (jadi draf)' },
                  { value: 'delete', label: 'Hapus permanen' },
                ].map((o) => (
                  <label key={o.value} className="choice__option">
                    <input
                      type="radio"
                      name={`removal-${sub.id}`}
                      value={o.value}
                      checked={removal === o.value}
                      onChange={() => setRemoval(o.value)}
                    />
                    <span className="btn btn--sm choice__btn">{o.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {error && (
            <p className="notice notice--error" role="alert">
              {error}
            </p>
          )}

          {initial && sub.kind !== 'removal' && sub.kind !== 'report' && (
            <>
              <h3 className="review__label">
                {sub.kind === 'new' ? 'Lengkapi data studio sebelum disetujui' : 'Data setelah koreksi'}
              </h3>
              <StudioEditor
                key={targetId}
                initial={initial}
                isNew={sub.kind === 'new'}
                takenSlugs={new Set(studios.map((s) => s.slug))}
                submitting={busy}
                submitLabel={sub.kind === 'new' ? 'Setujui & simpan studio' : 'Setujui & simpan koreksi'}
                onSubmit={({ studio, categories }) =>
                  decide('approved', { studioId: target?.id, studio, categories })
                }
              />
            </>
          )}

          {sub.kind === 'report' && target && (
            <p className="review__meta review__verification">
              Label sekarang: <VerificationBadge kind={verificationOf(target)} size={14} decorative />
              {t.verification[verificationOf(target)]}
            </p>
          )}

          <div className="review__actions">
            {sub.kind === 'report' && (
              <>
                <Button size="xl" tone="danger" disabled={busy || !target} onClick={() => approveReport(true)}>
                  Tandai Bermasalah
                </Button>
                <Button variant="outlined" size="xl" disabled={busy || !target} onClick={() => approveReport(false)}>
                  Sudah ditindaklanjuti
                </Button>
              </>
            )}
            {sub.kind === 'removal' && (
              <Button size="xl" tone="danger" disabled={busy || !target} onClick={approveRemoval}>
                Setujui penghapusan
              </Button>
            )}
            <Button variant="outlined" size="xl" disabled={busy} onClick={reject}>
              Tolak pengajuan
            </Button>
          </div>
        </section>
      )}
    </div>
  )
}
