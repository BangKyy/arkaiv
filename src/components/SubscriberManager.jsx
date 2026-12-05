import { useState } from 'react'
import Button from './Button'
import { SearchField } from './Fields'
import { adminUnsubscribe, formatDateTime, friendlyError } from '../lib/admin'

const FILTERS = [
  ['active', 'Aktif'],
  ['off', 'Berhenti'],
  ['all', 'Semua'],
]
const isActive = (s) => !s.unsubscribed_at

/**
 * "Pelanggan" tab of /admin: the "Kabar arkaiv" subscribers. Subscribers leave through the
 * link in each email; this is for those who ask by email instead. Coming back is the
 * footer form. `onChanged(message)` reloads the data in the parent.
 */
export default function SubscriberManager({ subscribers, onChanged, onSelect }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('active')
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')

  const q = query.trim().toLowerCase()
  const matches = subscribers.filter((s) => !q || s.email.includes(q))
  const count = (f) => matches.filter((s) => f === 'all' || (f === 'active') === isActive(s)).length
  const shown = matches.filter((s) => filter === 'all' || (filter === 'active') === isActive(s))

  const stop = async (s) => {
    onSelect?.()
    setError('')
    if (!window.confirm(`Hentikan langganan ${s.email}? Mereka tidak akan menerima kabar arkaiv lagi.`)) return
    setBusyId(s.id)
    try {
      await adminUnsubscribe(s.id)
      await onChanged(`Langganan ${s.email} dihentikan.`)
    } catch (err) {
      setError(friendlyError(err))
    }
    setBusyId(null)
  }

  return (
    <section aria-label="Daftar pelanggan" className="subscribers">
      <div className="admin__side-tools subscribers__tools">
        <SearchField
          size="sm"
          aria-label="Cari email pelanggan"
          placeholder="Cari email"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <fieldset className="choice choice--row">
          <legend className="visually-hidden">Status langganan</legend>
          <div className="choice__options">
            {FILTERS.map(([value, label]) => (
              <label key={value} className="choice__option">
                <input
                  type="radio"
                  name="subscriber-filter"
                  checked={filter === value}
                  onChange={() => setFilter(value)}
                />
                <span className="btn btn--sm choice__btn">
                  {label} ({count(value)})
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}
      {!shown.length && (
        <p className="admin__muted">{subscribers.length ? 'Tidak ada pelanggan di sini.' : 'Belum ada pelanggan.'}</p>
      )}
      <ul className="admin__list">
        {shown.map((s) => (
          <li key={s.id} className="subscribers__row">
            <div className="subscribers__info">
              <span className="subscribers__email">{s.email}</span>
              <span className="admin__item-date">
                Bergabung {formatDateTime(s.created_at)}
                {s.unsubscribed_at && ` · berhenti ${formatDateTime(s.unsubscribed_at)}`}
              </span>
            </div>
            {isActive(s) ? (
              <Button
                variant="outlined"
                tone="danger"
                size="sm"
                disabled={busyId === s.id}
                onClick={() => stop(s)}
                aria-label={`Hentikan langganan ${s.email}`}
              >
                {busyId === s.id ? 'Menghentikan…' : 'Hentikan langganan'}
              </Button>
            ) : (
              <span className="review-status review-status--draft">Berhenti</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
