// Data delivery (PRD section 12): the build ships a JSON snapshot of published studios,
// so the directory renders instantly and keeps working if Supabase is slow or paused.
// When Supabase is configured, the app refreshes from it after first paint.
import snapshot from '../data/studios.json'
import { STUDIO_SELECT, rowToStudio, isListable, byName } from './studioRow'

export const isSample = Boolean(snapshot.sample)

export function loadSnapshot() {
  return snapshot.studios.filter(isListable).sort(byName)
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_KEY)

// Loaded lazily so the Supabase client never delays the map or list.
async function getClient() {
  const { createClient } = await import('@supabase/supabase-js')
  return createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } })
}

/**
 * Returns the published studios as the admin has them, or null when Supabase is not
 * configured or unreachable (the snapshot then stays). None published yet is an empty
 * list, so the map stays empty rather than showing anything else.
 */
export async function refreshStudios({ timeoutMs = 6000 } = {}) {
  if (!hasSupabase) return null
  try {
    const client = await getClient()
    const query = client
      .from('studios')
      .select(STUDIO_SELECT)
      .eq('status', 'published')
      .abortSignal(AbortSignal.timeout(timeoutMs))
    const { data, error } = await query
    if (error || !data) return null
    return data.map(rowToStudio).filter(isListable).sort(byName)
  } catch {
    return null
  }
}

const VISITOR_KEY = 'arkaiv-visitor'
const REACTIONS_KEY = 'arkaiv-reactions'

// Browser storage can be off (private windows, blocked site data); the page then works
// without remembering, and a reaction just counts once per visit.
const readStore = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
const writeStore = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Not remembered; nothing else depends on it.
  }
}

let visitorId
/** A random id for this browser, so a visitor counts once per studio (08-reactions.sql). */
function getVisitorId() {
  visitorId ??= readStore(VISITOR_KEY, null)
  if (!visitorId) {
    visitorId = crypto.randomUUID()
    writeStore(VISITOR_KEY, visitorId)
  }
  return visitorId
}

/** This browser's reaction to a studio: 'like', 'dislike' or null. */
export const myReaction = (slug) => readStore(REACTIONS_KEY, {})[slug] ?? null

/**
 * Likes or dislikes a studio for this browser; `reaction` null takes it back. Returns the
 * studio's new counts `{ likes, dislikes }`. Throws on failure.
 */
export async function reactToStudio(slug, reaction, { timeoutMs = 8000 } = {}) {
  if (!hasSupabase) throw new Error('Supabase is not configured')
  const client = await getClient()
  const { data, error } = await client
    .rpc('react_to_studio', { p_slug: slug, p_visitor: getVisitorId(), p_reaction: reaction })
    .abortSignal(AbortSignal.timeout(timeoutMs))
  if (error) throw error
  const mine = readStore(REACTIONS_KEY, {})
  if (reaction) mine[slug] = reaction
  else delete mine[slug]
  writeStore(REACTIONS_KEY, mine)
  const counts = Array.isArray(data) ? data[0] : data
  return { likes: counts.likes, dislikes: counts.dislikes }
}

/**
 * Counts this browser's visit to a studio's profile, once a day (09-views.sql). Returns
 * the studio's visit count, or null when it could not be recorded; never throws.
 */
export async function recordProfileView(slug, { timeoutMs = 8000 } = {}) {
  if (!hasSupabase) return null
  try {
    const client = await getClient()
    const { data, error } = await client
      .rpc('record_profile_view', { p_slug: slug, p_visitor: getVisitorId() })
      .abortSignal(AbortSignal.timeout(timeoutMs))
    return error || !Number.isFinite(data) ? null : data
  } catch {
    return null
  }
}

/** Adds an address to "Kabar arkaiv" (10-newsletter.sql). Throws on failure. */
export async function subscribe(email, { timeoutMs = 8000 } = {}) {
  if (!hasSupabase) throw new Error('Supabase is not configured')
  const client = await getClient()
  const { error } = await client.rpc('subscribe', { p_email: email }).abortSignal(AbortSignal.timeout(timeoutMs))
  if (error) throw error
}

/** The link in every digest. Returns false for an unknown token; throws on failure. */
export async function unsubscribe(token, { timeoutMs = 8000 } = {}) {
  if (!hasSupabase) throw new Error('Supabase is not configured')
  const client = await getClient()
  const { data, error } = await client.rpc('unsubscribe', { p_token: token }).abortSignal(AbortSignal.timeout(timeoutMs))
  if (error) throw error
  return data === true
}

const MEDIA_BUCKET = 'studio-media'
const IMAGE_KEYS = { logo: 'logo_url', cover: 'cover_url' }
// Lists whose rows carry an image: list key -> [image key, file name prefix].
const LIST_IMAGES = { people: ['photo', 'team'], projects: ['image', 'project'], photos: ['src', 'photo'] }

/**
 * Uploads a compressed image (lib/images) to the public studio-media bucket, where
 * visitors may only add files under submissions/. Returns its public URL.
 */
async function uploadSubmissionImage(client, image, folder, name) {
  const ext = image.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `${folder}/${name}.${ext}`
  const { error } = await client.storage
    .from(MEDIA_BUCKET)
    .upload(path, image.blob, { contentType: image.type, cacheControl: '31536000', upsert: false })
  if (error) throw error
  return client.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl
}

/**
 * FR-13: queues a request in `submissions` (always pending, never read back; see
 * supabase/05-policies.sql). `kind` is 'new' | 'correction' | 'removal' | 'report'. Images in the
 * payload are uploaded first, into one folder per submission: `logo` and `cover` are
 * sent as `logo_url` / `cover_url`, and the images in `people`, `projects` and `photos`
 * rows are replaced by their URLs. Throws on failure.
 */
export async function sendSubmission({ kind, studioSlug, payload, timeoutMs = 10000 }) {
  if (!hasSupabase) throw new Error('Supabase is not configured')
  const client = await getClient()
  const folder = `submissions/${crypto.randomUUID()}`
  const upload = (image, name) => uploadSubmissionImage(client, image, folder, name)
  const data = { ...payload }
  for (const [slot, key] of Object.entries(IMAGE_KEYS)) {
    const image = data[slot]
    delete data[slot]
    if (image) data[key] = await upload(image, slot)
  }
  for (const [list, [key, prefix]] of Object.entries(LIST_IMAGES)) {
    if (!data[list]?.length) continue
    data[list] = await Promise.all(
      data[list].map(async (row, i) => (row[key] ? { ...row, [key]: await upload(row[key], `${prefix}-${i + 1}`) } : row)),
    )
  }
  const { error } = await client
    .from('submissions')
    .insert({ kind, studio_slug: studioSlug ?? null, payload: data })
    .abortSignal(AbortSignal.timeout(timeoutMs))
  if (error) throw error
}
