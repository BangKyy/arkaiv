import { useState } from 'react'
import { Link } from 'react-router'
import Button from './Button'
import { TextField } from './Fields'
import { ArrowUpRight } from './icons'
import logo from '../assets/logo.svg'
import { track } from '../lib/analytics'
import { CONTACT_EMAIL } from '../lib/contact'
import { SUBSCRIBE } from '../lib/features'
import { subscribe } from '../lib/studios'
import t from '../i18n/id'

const f = t.footer
const CREDIT_URL = 'https://kyyspace.framer.website'

/**
 * Site footer: the "Kabar arkaiv" sign-up, then four columns: the logo and a line about
 * the directory, the submission links, the info pages (FAQ, privacy, terms, disclaimer),
 * and the contact. Under them, "Organism/Global Footer": one centered line under an ink
 * rule, here with the web designer's credit. Size 'auto' is Size=lg, switching to Size=sm
 * on phones; 'sm' keeps Size=sm everywhere.
 */
export default function GlobalFooter({ size = 'auto' }) {
  return (
    <footer className={`global-footer global-footer--${size}`}>
      <section className="global-footer__subscribe" aria-labelledby="footer-subscribe">
        <div className="global-footer__subscribe-text">
          <h2 id="footer-subscribe" className="global-footer__subscribe-title">
            {f.subscribeTitle}
          </h2>
          <p>{f.subscribeBody}</p>
        </div>
        <SubscribeForm />
      </section>

      <div className="global-footer__main">
        <div className="global-footer__intro">
          <Link to="/" className="global-footer__brand" aria-label={`${t.siteName}, ${t.siteTagline}`}>
            <img src={logo} alt="" width="133" height="28" />
          </Link>
          <p className="global-footer__about">{f.about}</p>
        </div>

        <nav className="global-footer__group" aria-labelledby="footer-submit">
          <h2 id="footer-submit" className="global-footer__heading">
            {f.submit}
          </h2>
          <ul className="global-footer__links">
            <li>
              <Link to="/daftar">{f.register}</Link>
            </li>
            <li>
              <Link to="/daftar?jenis=koreksi">{f.correct}</Link>
            </li>
            <li>
              <Link to="/daftar?jenis=hapus">{f.remove}</Link>
            </li>
          </ul>
        </nav>

        <nav className="global-footer__group" aria-labelledby="footer-info">
          <h2 id="footer-info" className="global-footer__heading">
            {f.info}
          </h2>
          <ul className="global-footer__links">
            {t.info.pages.map((page) => (
              <li key={page.id}>
                <Link to={page.path}>{page.title}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <section className="global-footer__group" aria-labelledby="footer-contact">
          <h2 id="footer-contact" className="global-footer__heading">
            {f.contact}
          </h2>
          <ul className="global-footer__links">
            <li>
              <span className="global-footer__label">{f.email}</span>
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            </li>
          </ul>
        </section>
      </div>

      <div className="global-footer__bar">
        <p>{f.line}</p>
        <p className="global-footer__credit">
          {f.credit}{' '}
          <a href={CREDIT_URL} target="_blank" rel="noopener">
            {f.creditName}
            <ArrowUpRight size={12} aria-hidden="true" />
            <span className="visually-hidden"> {f.newTab}</span>
          </a>
        </p>
      </div>
    </footer>
  )
}

/**
 * One email field; on success the form gives way to a thank-you line. Disabled, with a
 * "coming soon" note, while SUBSCRIBE (lib/features) is off.
 */
function SubscribeForm() {
  const [status, setStatus] = useState('idle') // 'idle' | 'sending' | 'done'
  const [error, setError] = useState('')

  async function onSubmit(event) {
    event.preventDefault()
    const email = new FormData(event.currentTarget).get('email')?.trim() ?? ''
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError(f.subscribeBadEmail)
      return
    }
    setError('')
    setStatus('sending')
    try {
      await subscribe(email)
      track('subscribe')
      setStatus('done')
    } catch {
      setError(f.subscribeFailed)
      setStatus('idle')
    }
  }

  return (
    <div className="subscribe" aria-live="polite">
      {status === 'done' ? (
        <p className="subscribe__done">{f.subscribeDone}</p>
      ) : (
        <form onSubmit={onSubmit} noValidate>
          <div className="subscribe__row">
            <TextField
              name="email"
              type="email"
              aria-label={f.subscribeLabel}
              placeholder="nama@email.com"
              autoComplete="email"
              error={error || undefined}
              disabled={!SUBSCRIBE}
              className="subscribe__field"
            />
            <Button type="submit" size="lg" disabled={!SUBSCRIBE || status === 'sending'}>
              {status === 'sending' ? f.subscribeSending : f.subscribeButton}
            </Button>
          </div>
          {SUBSCRIBE ? (
            <p className="subscribe__note">
              {f.subscribeNote} <Link to="/kebijakan-privasi">{f.subscribePrivacy}</Link>.
            </p>
          ) : (
            <p className="subscribe__note">{f.subscribeSoon}</p>
          )}
        </form>
      )}
    </div>
  )
}
