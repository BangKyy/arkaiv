// "Kabar arkaiv" weekly digest (supabase/10-newsletter.sql). Called once a week by pg_cron
// (see supabase/README.md, "Weekly email"); mails every active subscriber the studios
// published and the labels changed since the last digest, through Resend, then marks
// those updates sent. A quiet week sends nothing.
//
// Secrets (supabase secrets set ...): RESEND_API_KEY, DIGEST_FROM (an address on a domain
// verified in Resend, e.g. "arkaiv <kabar@arkaiv.id>"), DIGEST_SECRET (the cron job sends
// it as x-digest-secret), SITE_URL (e.g. https://arkaiv-directory.vercel.app).
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
// Deploy with --no-verify-jwt: the digest secret is the check.
import { createClient } from 'npm:@supabase/supabase-js@2'

const env = (name: string) => {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`Missing secret ${name}`)
  return value
}

const LABELS: Record<string, string> = {
  adgi: 'Terverifikasi ADGI',
  admin: 'Terverifikasi Admin',
  unverified: 'Belum Tervalidasi',
  danger: 'Bermasalah',
}
const BATCH = 100 // Resend's batch limit

const esc = (s = '') =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

type Studio = { name: string; slug: string; status: string; description: string | null }
type Update = { id: number; kind: 'published' | 'verification'; verification: string | null; studios: Studio | null }
type Entry = { studio: Studio; label: string | null }

Deno.serve(async (req) => {
  if (req.headers.get('x-digest-secret') !== env('DIGEST_SECRET')) {
    return new Response('Forbidden', { status: 403 })
  }
  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'))
  const site = env('SITE_URL').replace(/\/$/, '')

  const { data: updates, error } = await db
    .from('studio_updates')
    .select('id, kind, verification, studios(name, slug, status, description)')
    .is('sent_at', null)
    .order('created_at')
  if (error) throw error

  // Studios taken down since are left out. A studio that is new this week is listed once,
  // as new, with its current label; otherwise its latest label change counts.
  const fresh = new Map<string, Entry>()
  const relabeled = new Map<string, Entry>()
  for (const u of updates as Update[]) {
    const studio = u.studios
    if (!studio || studio.status !== 'published') continue
    if (u.kind === 'published') fresh.set(studio.slug, { studio, label: u.verification })
    else relabeled.set(studio.slug, { studio, label: u.verification })
  }
  for (const [slug, entry] of relabeled) {
    if (fresh.has(slug)) {
      fresh.get(slug)!.label = entry.label
      relabeled.delete(slug)
    }
  }

  const ids = (updates as Update[]).map((u) => u.id)
  const markSent = async () => {
    if (!ids.length) return
    const { error: markError } = await db.from('studio_updates').update({ sent_at: new Date().toISOString() }).in('id', ids)
    if (markError) throw markError
  }
  if (!fresh.size && !relabeled.size) {
    await markSent()
    return Response.json({ sent: 0, reason: 'nothing new' })
  }

  const { data: subscribers, error: subError } = await db
    .from('subscribers')
    .select('email, token')
    .is('unsubscribed_at', null)
  if (subError) throw subError
  if (!subscribers.length) {
    await markSent()
    return Response.json({ sent: 0, reason: 'no subscribers' })
  }

  const subject = digestSubject(fresh.size, relabeled.size)
  const emails = subscribers.map(({ email, token }) => {
    const unsubscribe = `${site}/berhenti-langganan?token=${token}`
    return {
      from: env('DIGEST_FROM'),
      to: [email],
      subject,
      html: digestHtml(site, [...fresh.values()], [...relabeled.values()], unsubscribe),
      text: digestText(site, [...fresh.values()], [...relabeled.values()], unsubscribe),
      headers: { 'List-Unsubscribe': `<${unsubscribe}>` },
    }
  })

  const failures: string[] = []
  for (let i = 0; i < emails.length; i += BATCH) {
    const res = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(emails.slice(i, i + BATCH)),
    })
    if (!res.ok) failures.push(`${res.status} ${await res.text()}`)
  }
  // Updates stay unsent when a batch failed, so next week's digest carries them again.
  if (failures.length) return Response.json({ sent: emails.length, failures }, { status: 502 })
  await markSent()
  return Response.json({ sent: emails.length, studios: fresh.size, labels: relabeled.size })
})

function digestSubject(fresh: number, relabeled: number) {
  const parts = [fresh && `${fresh} studio baru`, relabeled && `${relabeled} perubahan label`].filter(Boolean)
  return `Kabar arkaiv: ${parts.join(', ')}`
}

const studioUrl = (site: string, s: Studio) => `${site}/studio/${s.slug}`

function digestHtml(site: string, fresh: Entry[], relabeled: Entry[], unsubscribe: string) {
  const item = ({ studio, label }: Entry, note: string) => `
    <tr><td style="padding:12px 0;border-bottom:1px solid #c4c1b9">
      <a href="${esc(studioUrl(site, studio))}" style="font:700 16px/24px Arial,sans-serif;color:#252722">${esc(studio.name)}</a>
      ${label ? `<div style="font:12px/18px monospace;color:#7f7d7d">${esc(note)}${esc(LABELS[label] ?? label)}</div>` : ''}
      ${studio.description ? `<div style="font:14px/22px Arial,sans-serif;color:#4c4b4d;margin-top:4px">${esc(studio.description)}</div>` : ''}
    </td></tr>`
  const section = (title: string, entries: Entry[], note: string) =>
    entries.length
      ? `<h2 style="font:700 18px/26px Arial,sans-serif;color:#252722;margin:24px 0 4px">${title}</h2>
         <table width="100%" cellpadding="0" cellspacing="0">${entries.map((e) => item(e, note)).join('')}</table>`
      : ''
  return `<!doctype html><html lang="id"><body style="margin:0;background:#f3f0e8">
  <div style="max-width:560px;margin:0 auto;padding:32px 20px">
    <p style="font:900 12px/18px monospace;letter-spacing:.1em;text-transform:uppercase;color:#7f7d7d;margin:0">Kabar arkaiv</p>
    <h1 style="font:700 26px/34px Arial,sans-serif;color:#252722;margin:8px 0 0">Yang baru di direktori minggu ini</h1>
    ${section('Studio baru', fresh, 'Label: ')}
    ${section('Perubahan label', relabeled, 'Label sekarang: ')}
    <p style="margin:28px 0 0"><a href="${esc(site)}/peta" style="font:700 14px/22px Arial,sans-serif;color:#252722">Jelajahi peta studio</a></p>
    <p style="font:12px/18px Arial,sans-serif;color:#7f7d7d;margin:32px 0 0">
      Kamu menerima email ini karena berlangganan kabar arkaiv, Direktori Studio Desain Surabaya.
      <a href="${esc(unsubscribe)}" style="color:#7f7d7d">Berhenti berlangganan</a>
    </p>
  </div></body></html>`
}

function digestText(site: string, fresh: Entry[], relabeled: Entry[], unsubscribe: string) {
  const line = ({ studio, label }: Entry, note: string) =>
    `- ${studio.name}${label ? ` (${note}${LABELS[label] ?? label})` : ''}\n  ${studioUrl(site, studio)}`
  return [
    'Kabar arkaiv: yang baru di direktori minggu ini',
    fresh.length && `\nStudio baru\n${fresh.map((e) => line(e, 'label: ')).join('\n')}`,
    relabeled.length && `\nPerubahan label\n${relabeled.map((e) => line(e, 'label sekarang: ')).join('\n')}`,
    `\nJelajahi peta studio: ${site}/peta`,
    `\nBerhenti berlangganan: ${unsubscribe}`,
  ]
    .filter(Boolean)
    .join('\n')
}
