import { Link } from 'react-router'
import { usePageMeta } from '../lib/hooks'
import { CONTACT_EMAIL } from '../lib/contact'
import { isShown } from '../lib/features'
import t from '../i18n/id'

const { info } = t

/**
 * FAQ, Kebijakan Privasi, Syarat & Ketentuan and Disclaimer: one page each, from the
 * `info.pages` list in i18n/id.js. `id` picks the page.
 */
export default function InfoPage({ id }) {
  const page = info.pages.find((p) => p.id === id)
  usePageMeta(page.title, page.description)
  const others = info.pages.filter((p) => p.id !== id)

  return (
    <article className="info-page">
      <div className="info-page__inner">
        <header className="info-page__header">
          <p className="info-page__eyebrow">{info.eyebrow}</p>
          <h1 className="info-page__title">{page.heading}</h1>
          <p className="info-page__lede">{page.description}</p>
        </header>

        <div className="info-page__items">
          {page.items.filter(isShown).map((item) => (
            <section key={item.title} className="info-page__item">
              <h2>{item.title}</h2>
              {[item.body].flat().map((text) => (
                <p key={text}>{text}</p>
              ))}
            </section>
          ))}
        </div>

        <p className="info-page__updated">
          {page.id !== 'faq' && `${info.updated} `}
          {info.ask} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>

        <nav className="info-page__more" aria-labelledby="info-more">
          <h2 id="info-more">{info.more}</h2>
          <ul>
            {others.map((p) => (
              <li key={p.id}>
                <Link to={p.path}>{p.title}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </article>
  )
}
