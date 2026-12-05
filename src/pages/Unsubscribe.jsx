import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { usePageMeta } from '../lib/hooks'
import { unsubscribe } from '../lib/studios'
import Button from '../components/Button'
import { ArrowUpRight } from '../components/icons'
import t from '../i18n/id'

const u = t.unsubscribe

/** /berhenti-langganan?token=…: the link in every "Kabar arkaiv" email. */
export default function Unsubscribe() {
  usePageMeta(u.title)
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const valid = /^[0-9a-f-]{36}$/i.test(token)
  const [status, setStatus] = useState(valid ? 'working' : 'unknown') // 'working' | 'done' | 'unknown' | 'failed'

  useEffect(() => {
    if (!valid) return
    let live = true
    unsubscribe(token).then(
      (found) => live && setStatus(found ? 'done' : 'unknown'),
      () => live && setStatus('failed'),
    )
    return () => {
      live = false
    }
  }, [token, valid])

  return (
    <article className="info-page">
      <div className="info-page__inner">
        <header className="info-page__header">
          <p className="info-page__eyebrow">{t.footer.subscribeTitle}</p>
          <h1 className="info-page__title">{u.title}</h1>
          <p className="info-page__lede" role="status">
            {u[status]}
            {status === 'done' && ` ${u.again}`}
          </p>
        </header>
        <Button as={Link} to="/" size="xl" icon={ArrowUpRight} className="info-page__home">
          {u.home}
        </Button>
      </div>
    </article>
  )
}
