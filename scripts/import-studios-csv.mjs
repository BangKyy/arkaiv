// Turns a Notion export of the studio list ("Studio Desain Surabaya … .csv") into SQL that
// adds every studio as a draft, for admins to complete and publish in /admin.
//
//   node scripts/import-studios-csv.mjs "<export>.csv" > import.sql
//
// Only the CSV's columns are read, so export the view with the columns to import
// visible. The output holds the studios' contacts: run it in the Supabase SQL editor
// and do not commit it. Safe to run again: studios already there (same slug) are skipped.
//
// Columns: Nama studio, ADGI, Company Profile / Portfolio, Email, Founder, Instagram,
// Kontak, Letak, Spesialisasi, Tahun berdiri, Website.
import { readFileSync } from 'node:fs'

const file = process.argv[2]
if (!file) {
  console.error('Usage: node scripts/import-studios-csv.mjs "<export>.csv" > import.sql')
  process.exit(1)
}

/** RFC 4180: quoted fields, doubled quotes, line breaks inside quotes. */
function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  text = text.replace(/^﻿/, '')
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c !== '"') field += c
      else if (text[i + 1] === '"') field += text[++i]
      else quoted = false
    } else if (c === '"') quoted = true
    else if (c === ',') {
      row.push(field)
      field = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else field += c
  }
  if (field || row.length) rows.push([...row, field])
  return rows.filter((r) => r.some((x) => x.trim()))
}

// ADGI membership -> studios.verification (members are ADGI-verified, non-members were
// checked by the admins, the rest are not validated yet).
const VERIFICATION = { Anggota: 'adgi', 'Non Anggota': 'admin', 'Belum diketahui': 'unverified' }
const AREAS = { Pusat: 'pusat', Utara: 'utara', Timur: 'timur', Selatan: 'selatan', Barat: 'barat' }
// Spesialisasi -> the directory's categories (lib/catalog). Exact matches become only a
// category; near ones (`keep`) stay a free specialty tag too; the rest are tags only.
const CATEGORIES = {
  'Branding / Identity': { id: 'branding' },
  Illustration: { id: 'illustration' },
  'Motion / 3D': { id: 'motion' },
  'UI/UX': { id: 'uiux' },
  'Web Design / Dev': { id: 'uiux', keep: true },
  'Social Media / Content': { id: 'advertising', keep: true },
}
const MAX_CATEGORIES = 3

const slugify = (s) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** Absolute URL without tracking parameters (utm_*, fbclid, …); empty stays empty. */
function cleanUrl(s) {
  if (!s) return ''
  try {
    const url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`)
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid|igsh|hl$|mibextid)/i.test(key)) url.searchParams.delete(key)
    }
    return url.toString()
  } catch {
    return ''
  }
}

/** "instagram.com/studio/?hl=en", "intragram.com/studio" -> "studio". */
const instagramHandle = (s) =>
  s
    .replace(/^https?:\/\//i, '')
    .replace(/^(www\.)?[a-z]+gram\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[/?#].*$/, '')

/** "wa.me/62812…", "https://wa.me/62812…", "8123…", "08123…" -> "62812…". */
function whatsapp(s) {
  const digits = s.replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('62')) return digits
  if (digits.startsWith('0')) return `62${digits.slice(1)}`
  return digits.startsWith('8') ? `62${digits}` : digits
}

/** "LinkedIn …/in/felani-jhuangger-51b857144" -> "Felani Jhuangger". */
const nameFromLinkedin = (url) =>
  (url.match(/linkedin\.com\/in\/([^/?#]+)/i)?.[1] ?? '')
    .split('-')
    .filter((w) => !/\d/.test(w))
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')

/**
 * Founder -> team rows: "Name (Role Studio)" gives the role without the studio's name;
 * several names are comma-separated; a LinkedIn link stands in for a missing name.
 */
function founders(value, studioName) {
  let text = value.trim()
  if (!text || text === '-') return []
  const linkedin = text.match(/https?:\/\/\S*linkedin\.com\/in\/[^\s?#]+(\?\S*)?/i)?.[0]
  if (linkedin) {
    const rest = text.replace(linkedin, '').trim()
    const derived = nameFromLinkedin(linkedin)
    // The export can run the link into the name ("…49Yharles Rezandi (…)"); the link's
    // own name repairs it.
    text = !rest ? derived : derived && derived.toLowerCase().endsWith(rest.split(' (')[0].toLowerCase()) ? `${derived}${rest.slice(rest.split(' (')[0].length)}` : rest
  }
  const studio = studioName.toLowerCase()
  return text
    .split(/,\s*(?![^()]*\))/)
    .map((part) => {
      const m = part.trim().match(/^(.*?)\s*\((.*)\)$/)
      const name = (m ? m[1] : part).trim()
      let role = m ? m[2].trim() : 'Founder'
      if (role.toLowerCase().endsWith(studio)) role = role.slice(0, -studio.length).trim()
      return name && { name, role: role || 'Founder' }
    })
    .filter(Boolean)
}

const sql = (v) => (v === null || v === undefined || v === '' ? 'null' : `'${String(v).replace(/'/g, "''")}'`)
const sqlJson = (v) => `${sql(JSON.stringify(v))}::jsonb`
const sqlArray = (a) => (a.length ? `array[${a.map(sql).join(', ')}]::text[]` : `'{}'::text[]`)

const [head, ...rows] = parseCsv(readFileSync(file, 'utf8'))
const col = Object.fromEntries(head.map((h, i) => [h.trim(), i]))
// NFKC turns styled Unicode text (e.g. a "bold" 𝗴𝗺𝗮𝗶𝗹.𝗰𝗼𝗺 email) back into plain characters.
const get = (row, name) => (col[name] === undefined ? '' : (row[col[name]] ?? '').normalize('NFKC').trim())

// One studio per Instagram account: repeated rows fill in what the first one lacks.
const studios = new Map()
for (const row of rows) {
  const name = get(row, 'Nama studio')
  if (!name) continue
  const handle = instagramHandle(get(row, 'Instagram')).toLowerCase()
  const key = handle || slugify(name)
  const specs = get(row, 'Spesialisasi').split(/,\s*/).filter(Boolean)
  // Exact matches first, so the primary category is the closest one.
  const ranked = specs.filter((s) => CATEGORIES[s]).sort((a, b) => !!CATEGORIES[a].keep - !!CATEGORIES[b].keep)
  const categories = [...new Set(ranked.map((s) => CATEGORIES[s].id))].slice(0, MAX_CATEGORIES)
  const email = get(row, 'Email').toLowerCase().replace(/\.+$/, '')
  const portfolio = cleanUrl(get(row, 'Company Profile / Portfolio'))
  const year = Number(get(row, 'Tahun berdiri'))
  const next = {
    name,
    verification: VERIFICATION[get(row, 'ADGI')] ?? 'unverified',
    website: cleanUrl(get(row, 'Website')),
    instagram: handle,
    contact_email: /^\S+@\S+\.\S+$/.test(email) ? email : '',
    contact_whatsapp: whatsapp(get(row, 'Kontak')),
    founded_year: year >= 1900 && year <= 2100 ? year : null,
    area: AREAS[get(row, 'Letak')] ?? null,
    categories,
    specialties: specs.filter((s) => !CATEGORIES[s] || CATEGORIES[s].keep),
    people: founders(get(row, 'Founder'), name),
    projects: portfolio ? [{ title: 'Company Profile / Portofolio', url: portfolio }] : [],
  }
  const prev = studios.get(key)
  studios.set(
    key,
    prev
      ? Object.fromEntries(
          Object.entries(prev).map(([k, v]) => [k, (Array.isArray(v) ? v.length : v) ? v : next[k]]),
        )
      : next,
  )
}

// Slugs are the profile URLs: unique, so a repeated name gets a number.
const taken = new Set()
const out = [
  `-- Studios imported from ${file.split(/[\\/]/).pop()} (${new Date().toISOString().slice(0, 10)}).`,
  `-- ${studios.size} studios, all as drafts. Contains contact details: do not commit.`,
  'begin;',
]
for (const s of studios.values()) {
  let slug = slugify(s.name) || 'studio'
  for (let n = 2; taken.has(slug); n++) slug = `${slugify(s.name)}-${n}`
  taken.add(slug)
  out.push(
    `insert into public.studios (slug, name, verification, website, instagram, contact_email, contact_whatsapp,` +
      ` founded_year, area, primary_category, specialties, people, projects, status, source)\nvalues (${[
        sql(slug),
        sql(s.name),
        sql(s.verification),
        sql(s.website),
        sql(s.instagram),
        sql(s.contact_email),
        sql(s.contact_whatsapp),
        s.founded_year ?? 'null',
        sql(s.area),
        sql(s.categories[0]),
        sqlArray(s.specialties),
        sqlJson(s.people),
        sqlJson(s.projects),
        sql('draft'),
        sql('Notion: Studio Desain Surabaya'),
      ].join(', ')})\non conflict (slug) do nothing;`,
  )
  if (s.categories.length > 1) {
    out.push(
      `insert into public.studio_categories (studio_id, category_id)\n` +
        `select id, c from public.studios, unnest(${sqlArray(s.categories.slice(1))}) as c where slug = ${sql(slug)}\n` +
        `on conflict do nothing;`,
    )
  }
}
out.push('commit;')
console.log(out.join('\n\n'))
console.error(`import-studios-csv: ${rows.length} rows -> ${studios.size} studios`)
