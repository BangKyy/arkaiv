import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useMediaQuery, usePageMeta } from '../lib/hooks'
import { useLoading } from '../lib/progress'
import { hasSupabase } from '../lib/studios'
import {
  KIND_LABEL,
  STATUS_LABEL,
  STUDIO_STATUS_LABEL,
  formatDateTime,
  getAdminClient,
  isAdmin,
  listStudios,
  listSubmissions,
  loadNewsletter,
  scrollToDetail,
  signIn,
  signOut,
} from '../lib/admin'
import { verificationOf, VERIFICATIONS } from '../lib/verification'
import {
  ArrowClockwise,
  ArrowUpRight,
  Buildings,
  CaretDown,
  CaretLineLeft,
  CaretLineRight,
  ChartLineUp,
  EnvelopeSimple,
  Flag,
  SignOut,
  ThumbsDown,
  ThumbsUp,
  Tray,
} from '../components/icons'
import Button from '../components/Button'
import { TextField } from '../components/Fields'
import SubmissionReview from '../components/SubmissionReview'
import StudioManager from '../components/StudioManager'
import SubscriberManager from '../components/SubscriberManager'
import VerificationBadge from '../components/VerificationBadge'
import logo from '../assets/logo.svg'

// Admin dashboard, laid out like a typical dashboard: no site header or footer (App.jsx),
// a sidebar with the sections, a live summary and the account, and the section beside
// it. "Pengajuan": every request from the registration, correction, removal and report
// forms waits here as `pending` until an admin approves or rejects it; only approval
// changes the directory. "Studio": admins edit, publish, hide, add and delete studios
// directly. Not linked from the site and kept out of search engines.

export default function Admin() {
  usePageMeta('Admin')
  useNoIndex()
  const auth = useAdminAuth()
  useLoading(auth.phase === 'loading')

  if (auth.phase === 'ready') return <Dashboard email={auth.email} />

  // Signed out, checking or refused: a card in the middle of the screen.
  return (
    <div className="dash-gate">
      <div className="dash-gate__card">
        <Link to="/" className="dash-gate__brand">
          <img src={logo} alt="arkaiv" width="133" height="28" />
        </Link>
        <h1 className="dash-gate__title">
          Dasbor <span className="dash-gate__accent">Admin.</span>
        </h1>
        {auth.phase === 'unconfigured' && (
          <p className="notice" role="status">
            Supabase belum diatur. Isi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> di
            file <code>.env</code>.
          </p>
        )}
        {auth.phase === 'loading' && <p className="admin__muted">Memeriksa sesi…</p>}
        {auth.phase === 'signedOut' && <LoginForm />}
        {auth.phase === 'denied' && (
          <div className="admin__login">
            <p className="notice" role="alert">
              Akun {auth.email} tidak punya akses admin.
            </p>
            <Button variant="outlined" size="lg" onClick={signOut}>
              Keluar
            </Button>
          </div>
        )}
        {auth.phase === 'error' && (
          <p className="notice notice--error" role="alert">
            Tidak bisa memeriksa akses: {auth.message}
          </p>
        )}
        <Link to="/" className="dash-gate__back">
          Kembali ke situs
        </Link>
      </div>
    </div>
  )
}

function useNoIndex() {
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.append(meta)
    return () => meta.remove()
  }, [])
}

/** loading | unconfigured | signedOut | denied | error | ready */
function useAdminAuth() {
  const [session, setSession] = useState(undefined)
  const [check, setCheck] = useState({ userId: null, phase: 'loading' })

  useEffect(() => {
    if (!hasSupabase) return undefined
    let sub
    getAdminClient().then((client) => {
      client.auth.getSession().then(({ data }) => setSession(data.session))
      // No Supabase calls inside this callback (supabase-js can deadlock); the effect below does them.
      sub = client.auth.onAuthStateChange((_event, next) => setSession(next)).data.subscription
    })
    return () => sub?.unsubscribe()
  }, [])

  const userId = session?.user?.id
  useEffect(() => {
    if (!userId) return
    let live = true
    isAdmin()
      .then((ok) => live && setCheck({ userId, phase: ok ? 'ready' : 'denied' }))
      .catch((err) => live && setCheck({ userId, phase: 'error', message: err.message }))
    return () => {
      live = false
    }
  }, [userId])

  if (!hasSupabase) return { phase: 'unconfigured' }
  if (session === undefined) return { phase: 'loading' }
  if (!session) return { phase: 'signedOut' }
  const email = session.user.email
  return check.userId === userId ? { ...check, email } : { phase: 'loading' }
}

function LoginForm() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      await signIn(form.get('email').trim(), form.get('password'))
    } catch (err) {
      setError(err?.message?.includes('Invalid login') ? 'Email atau kata sandi salah.' : 'Gagal masuk. Coba lagi.')
      setBusy(false)
    }
  }

  return (
    <form className="register-form admin__login" onSubmit={handleSubmit}>
      <TextField name="email" type="email" label="Email" icon={EnvelopeSimple} autoComplete="username" required />
      <TextField name="password" type="password" label="Kata sandi" autoComplete="current-password" required />
      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" size="xl" icon={ArrowUpRight} className="register-form__submit" disabled={busy}>
        Masuk
      </Button>
    </form>
  )
}

// The collapsed sidebar is a per-browser preference; without storage it just starts open.
const COLLAPSED_KEY = 'arkaiv-admin-sidebar-collapsed'
const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSED_KEY) === '1'
  } catch {
    return false
  }
}
const writeCollapsed = (value) => {
  try {
    localStorage.setItem(COLLAPSED_KEY, value ? '1' : '0')
  } catch {
    // Not remembered; the toggle still works for this visit.
  }
}

const activeSubscribers = (newsletter) => newsletter?.subscribers.filter((s) => !s.unsubscribed_at).length ?? 0

const STATUS_FILTERS = ['pending', 'approved', 'rejected', 'all']
// Requests from the forms on /daftar; reports (from studio pages) are their own section.
const REQUEST_KINDS = ['new', 'correction', 'removal']
const LEDES = {
  pengajuan: 'Pengajuan dari formulir pendaftaran, koreksi, dan penghapusan. Data studio baru berubah setelah disetujui.',
  laporan:
    'Laporan pengunjung dari tombol Laporkan di halaman studio. Tandai studio Bermasalah, catat sudah ditindaklanjuti, atau tolak.',
  studio: 'Ubah, terbitkan, sembunyikan, tambah, dan hapus studio, termasuk label verifikasinya.',
  pelanggan:
    'Pelanggan Kabar arkaiv. Mereka berhenti lewat tautan di setiap email; hentikan langganan di sini hanya untuk yang memintanya lewat email.',
}

function Dashboard({ email }) {
  const [params] = useSearchParams()
  const tab = ['studio', 'laporan', 'pelanggan'].includes(params.get('tab')) ? params.get('tab') : 'pengajuan'
  const [data, setData] = useState({ submissions: [], studios: [], newsletter: null, loaded: false })
  const [loadError, setLoadError] = useState('')
  const [flash, setFlash] = useState('')

  const load = useCallback(
    () =>
      Promise.all([listSubmissions(), listStudios(), loadNewsletter()]).then(
        ([submissions, studios, newsletter]) => {
          setData({ submissions, studios, newsletter, loaded: true })
          setLoadError('')
        },
        (err) => setLoadError(err.message),
      ),
    [],
  )

  useEffect(() => {
    load()
  }, [load])

  const onChanged = async (message) => {
    setFlash(message)
    await load()
  }
  // Visitors' reports have a section of their own; Pengajuan keeps the other requests.
  const waiting = (kinds) => data.submissions.filter((s) => s.status === 'pending' && kinds.includes(s.kind)).length
  const sections = [
    { id: 'pengajuan', to: '/admin', label: 'Pengajuan', Icon: Tray, count: waiting(REQUEST_KINDS), countLabel: 'menunggu' },
    { id: 'laporan', to: '/admin?tab=laporan', label: 'Laporan', Icon: Flag, count: waiting(['report']), countLabel: 'menunggu' },
    { id: 'studio', to: '/admin?tab=studio', label: 'Studio', Icon: Buildings, count: data.studios.length, countLabel: 'studio' },
    {
      id: 'pelanggan',
      to: '/admin?tab=pelanggan',
      label: 'Pelanggan',
      Icon: EnvelopeSimple,
      count: activeSubscribers(data.newsletter),
      countLabel: 'pelanggan aktif',
    },
  ]
  const current = sections.find((s) => s.id === tab)
  const wide = useMediaQuery('(min-width: 1000px)')
  // Desktop only: the sidebar collapses to a rail of icons; the choice is remembered.
  const [collapsedPref, setCollapsedPref] = useState(readCollapsed)
  const collapsed = wide && collapsedPref
  const toggleCollapsed = () => {
    setCollapsedPref(!collapsedPref)
    writeCollapsed(!collapsedPref)
  }

  return (
    <div className={`dash ${collapsed ? 'is-collapsed' : ''}`}>
      <aside className="dash__sidebar" aria-label="Panel admin">
        <div className="dash__brand">
          {!collapsed && (
            <>
              <Link to="/" className="dash__logo">
                <img src={logo} alt="arkaiv" width="133" height="28" />
              </Link>
              <span className="dash__brand-tag">Admin</span>
            </>
          )}
          {wide && (
            <button
              type="button"
              className="dash__collapse"
              aria-expanded={!collapsed}
              title={collapsed ? 'Buka panel' : 'Ciutkan panel'}
              onClick={toggleCollapsed}
            >
              {collapsed ? (
                <CaretLineRight size={20} aria-hidden="true" focusable="false" />
              ) : (
                <CaretLineLeft size={20} aria-hidden="true" focusable="false" />
              )}
              <span className="visually-hidden">{collapsed ? 'Buka panel' : 'Ciutkan panel'}</span>
            </button>
          )}
        </div>

        <nav className="dash__nav" aria-label="Bagian admin">
          {sections.map(({ id, to, label, Icon, count, countLabel }) => (
            <Link
              key={id}
              to={to}
              className="dash__nav-link"
              aria-current={tab === id ? 'page' : undefined}
              title={collapsed ? label : undefined}
              onClick={() => setFlash('')}
            >
              <Icon size={20} aria-hidden="true" focusable="false" />
              <span className={collapsed ? 'visually-hidden' : 'dash__nav-label'}>{label}</span>
              {data.loaded && (
                <span className="dash__nav-count">
                  {count}
                  <span className="visually-hidden"> {countLabel}</span>
                </span>
              )}
            </Link>
          ))}
        </nav>

        {/* Stacked above the section (below 1000px) the summary folds away, so the work comes
            first; in the collapsed rail it is left out. */}
        {data.loaded &&
          !collapsed &&
          (wide ? (
            <Summary submissions={data.submissions} studios={data.studios} newsletter={data.newsletter} />
          ) : (
            <details className="dash__fold">
              <summary className="dash__fold-toggle">
                Ringkasan
                <CaretDown size={18} aria-hidden="true" focusable="false" />
              </summary>
              <Summary submissions={data.submissions} studios={data.studios} newsletter={data.newsletter} />
            </details>
          ))}

        {collapsed ? (
          <div className="dash__account">
            <Button
              variant="outlined"
              size="sm"
              icon={ArrowClockwise}
              iconPosition="only"
              aria-label="Muat ulang"
              title="Muat ulang"
              onClick={load}
            />
            <Button
              variant="outlined"
              size="sm"
              icon={SignOut}
              iconPosition="only"
              aria-label={`Keluar (${email})`}
              title={`Keluar (${email})`}
              onClick={signOut}
            />
          </div>
        ) : (
          <div className="dash__account">
            <p className="dash__account-email">
              Masuk sebagai <strong>{email}</strong>
            </p>
            <div className="dash__account-actions">
              <Button variant="outlined" size="sm" icon={ArrowClockwise} iconPosition="left" onClick={load}>
                Muat ulang
              </Button>
              <Button variant="outlined" size="sm" icon={SignOut} iconPosition="left" onClick={signOut}>
                Keluar
              </Button>
            </div>
            <a href="/" target="_blank" rel="noopener noreferrer" className="dash__site-link">
              Lihat situs
              <ArrowUpRight size={14} aria-hidden="true" focusable="false" />
              <span className="visually-hidden"> (membuka tab baru)</span>
            </a>
          </div>
        )}
      </aside>

      <div className="dash__main">
        <header className="dash__head">
          <p className="dash__eyebrow">Dasbor admin</p>
          <h1 className="dash__title">{current.label}</h1>
          <p className="dash__lede">{LEDES[tab]}</p>
        </header>

        {loadError && (
          <p className="notice notice--error" role="alert">
            Gagal memuat data: {loadError}
          </p>
        )}
        {flash && (
          <p className="notice" role="status">
            {flash}
          </p>
        )}
        {!data.loaded && !loadError && <p className="admin__muted">Memuat…</p>}

        {data.loaded &&
          (tab === 'studio' ? (
            <StudioManager studios={data.studios} onChanged={onChanged} onSelect={() => setFlash('')} />
          ) : tab === 'pelanggan' ? (
            data.newsletter ? (
              <SubscriberManager
                subscribers={data.newsletter.subscribers}
                onChanged={onChanged}
                onSelect={() => setFlash('')}
              />
            ) : (
              <p className="admin__muted">Daftar pelanggan belum tersedia. Jalankan supabase/10-newsletter.sql.</p>
            )
          ) : tab === 'laporan' ? (
            <SubmissionsTab
              key="laporan"
              kinds={['report']}
              empty="Tidak ada laporan di sini."
              prompt="Pilih laporan untuk melihat isinya dan menindaklanjutinya."
              submissions={data.submissions}
              studios={data.studios}
              onReviewed={(decision) =>
                onChanged(decision === 'approved' ? 'Laporan ditindaklanjuti.' : 'Laporan ditolak.')
              }
              onSelect={() => setFlash('')}
            />
          ) : (
            <SubmissionsTab
              key="pengajuan"
              kinds={REQUEST_KINDS}
              empty="Tidak ada pengajuan di sini."
              prompt="Pilih pengajuan untuk melihat detail dan meninjaunya."
              submissions={data.submissions}
              studios={data.studios}
              onReviewed={(decision) =>
                onChanged(decision === 'approved' ? 'Pengajuan disetujui dan data studio diperbarui.' : 'Pengajuan ditolak.')
              }
              onSelect={() => setFlash('')}
            />
          ))}
      </div>
    </div>
  )
}

/**
 * The sidebar's live summary: the review queue by kind, studios by status and label, and
 * the visitors' profile visits, likes and dislikes over all studios, and "Kabar arkaiv".
 */
function Summary({ submissions, studios, newsletter }) {
  const waiting = submissions.filter((s) => s.status === 'pending' && REQUEST_KINDS.includes(s.kind))
  const byKind = (kind) => waiting.filter((s) => s.kind === kind).length
  const reports = submissions.filter((s) => s.kind === 'report')
  const reportsWaiting = reports.filter((s) => s.status === 'pending').length
  const byStatus = (status) => studios.filter((s) => s.status === status).length
  const byLabel = (value) => studios.filter((s) => verificationOf(s) === value).length
  const total = (key) => studios.reduce((sum, s) => sum + (s[key] ?? 0), 0).toLocaleString('id-ID')

  return (
    <div className="dash__summary">
      <section className="dash__group" aria-labelledby="dash-queue">
        <h2 id="dash-queue" className="dash__group-title">
          Antrean tinjauan
        </h2>
        <dl className="dash__stats">
          {REQUEST_KINDS.map((kind) => (
            <div key={kind} className={byKind(kind) ? 'is-active' : ''}>
              <dt>{KIND_LABEL[kind]}</dt>
              <dd>{byKind(kind)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="dash__group" aria-labelledby="dash-reports">
        <h2 id="dash-reports" className="dash__group-title">
          Laporan pengunjung
        </h2>
        <dl className="dash__stats">
          <div className={reportsWaiting ? 'is-active' : ''}>
            <dt>Menunggu</dt>
            <dd>{reportsWaiting}</dd>
          </div>
          <div>
            <dt>Semua</dt>
            <dd>{reports.length}</dd>
          </div>
        </dl>
      </section>

      <section className="dash__group" aria-labelledby="dash-studios">
        <h2 id="dash-studios" className="dash__group-title">
          Studio
        </h2>
        <dl className="dash__stats">
          {['published', 'draft', 'needs_review'].map((status) => (
            <div key={status}>
              <dt>{STUDIO_STATUS_LABEL[status]}</dt>
              <dd>{byStatus(status)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="dash__group" aria-labelledby="dash-labels">
        <h2 id="dash-labels" className="dash__group-title">
          Label verifikasi
        </h2>
        <dl className="dash__stats">
          {VERIFICATIONS.map((v) => (
            <div key={v.value}>
              <dt>
                <VerificationBadge kind={v.value} size={12} decorative />
                {v.label}
              </dt>
              <dd>{byLabel(v.value)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="dash__group" aria-labelledby="dash-reactions">
        <h2 id="dash-reactions" className="dash__group-title">
          Respons pengunjung
        </h2>
        <dl className="dash__stats">
          <div>
            <dt>
              <ChartLineUp size={14} aria-hidden="true" focusable="false" />
              Kunjungan profil
            </dt>
            <dd>{total('view_count')}</dd>
          </div>
          {/* Likes are switched off on the site until the MVP (lib/features). */}
          <div>
            <dt>
              <ThumbsUp size={14} aria-hidden="true" focusable="false" />
              Suka
              <span className="dash__soon">Segera</span>
            </dt>
            <dd>{total('like_count')}</dd>
          </div>
          <div>
            <dt>
              <ThumbsDown size={14} aria-hidden="true" focusable="false" />
              Tidak suka
              <span className="dash__soon">Segera</span>
            </dt>
            <dd>{total('dislike_count')}</dd>
          </div>
        </dl>
      </section>

      {newsletter && (
        <section className="dash__group" aria-labelledby="dash-newsletter">
          <h2 id="dash-newsletter" className="dash__group-title">
            Kabar arkaiv
          </h2>
          <dl className="dash__stats">
            <div>
              <dt>
                <EnvelopeSimple size={14} aria-hidden="true" focusable="false" />
                Pelanggan
              </dt>
              <dd>{activeSubscribers(newsletter).toLocaleString('id-ID')}</dd>
            </div>
            {/* Studios published and labels changed since the last weekly email. */}
            <div>
              <dt>Kabar menunggu dikirim</dt>
              <dd>{newsletter.pending.toLocaleString('id-ID')}</dd>
            </div>
          </dl>
        </section>
      )}
    </div>
  )
}

/**
 * One review queue: the submissions of `kinds` (Pengajuan: the /daftar requests; Laporan:
 * reports from studio pages), filtered by status, and by kind when there are several.
 */
function SubmissionsTab({ kinds, empty, prompt, submissions, studios, onReviewed, onSelect }) {
  const [status, setStatus] = useState('pending')
  const [kind, setKind] = useState('all')
  const [selectedId, setSelectedId] = useState(null)
  const detailRef = useRef(null)

  const ofSection = submissions.filter((s) => kinds.includes(s.kind))
  const byKind = ofSection.filter((s) => kind === 'all' || s.kind === kind)
  const shown = byKind.filter((s) => status === 'all' || s.status === status)
  const count = (st) => byKind.filter((s) => st === 'all' || s.status === st).length
  const selected = submissions.find((s) => s.id === selectedId)

  const select = (id) => {
    setSelectedId(id)
    onSelect()
    scrollToDetail(detailRef)
  }

  return (
    <>
      <div className="admin__filters">
        <FilterGroup
          legend="Status"
          name="status"
          value={status}
          onChange={setStatus}
          options={STATUS_FILTERS.map((v) => ({ value: v, label: `${v === 'all' ? 'Semua' : STATUS_LABEL[v]} (${count(v)})` }))}
        />
        {kinds.length > 1 && (
          <FilterGroup
            legend="Jenis"
            name="kind"
            value={kind}
            onChange={setKind}
            options={['all', ...kinds].map((v) => ({ value: v, label: v === 'all' ? 'Semua jenis' : KIND_LABEL[v] }))}
          />
        )}
      </div>

      <div className="admin__layout">
        <section aria-label="Daftar" className="admin__side">
          {!shown.length && <p className="admin__muted">{empty}</p>}
          <ul className="admin__list">
            {shown.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className="admin__item"
                  aria-current={s.id === selectedId ? 'true' : undefined}
                  onClick={() => select(s.id)}
                >
                  <span className="admin__item-top">
                    <span>{KIND_LABEL[s.kind]}</span>
                    <span className={`review-status review-status--${s.status}`}>{STATUS_LABEL[s.status]}</span>
                  </span>
                  <span className="admin__item-name">{s.payload?.name || 'Tanpa nama'}</span>
                  {s.kind === 'report' && s.payload?.reason && (
                    <span className="admin__item-reason">{s.payload.reason}</span>
                  )}
                  <span className="admin__item-date">{formatDateTime(s.created_at)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section ref={detailRef} className="admin__detail" aria-label="Detail">
          {selected ? (
            <SubmissionReview
              key={`${selected.id}-${selected.status}`}
              submission={selected}
              studios={studios}
              onReviewed={onReviewed}
            />
          ) : (
            <p className="admin__muted">{prompt}</p>
          )}
        </section>
      </div>
    </>
  )
}

function FilterGroup({ legend, name, value, onChange, options }) {
  return (
    <fieldset className="choice choice--row">
      <legend className="choice__legend">{legend}</legend>
      <div className="choice__options">
        {options.map((o) => (
          <label key={o.value} className="choice__option">
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span className="btn btn--sm choice__btn">{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
