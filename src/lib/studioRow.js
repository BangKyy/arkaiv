// Maps a Supabase `studios` row (see supabase/02-studios.sql) to the shape the app uses.
// Pure module with no imports, so both the browser and scripts/snapshot.js can use it.

export const STUDIO_SELECT = '*, studio_categories(category_id)'

export function rowToStudio(row) {
  const extra = (row.studio_categories ?? []).map((r) => r.category_id)
  const categories = [row.primary_category, ...extra.filter((c) => c !== row.primary_category)]
  return {
    slug: row.slug,
    code: row.code ?? '',
    name: row.name,
    description: row.description ?? '',
    about: row.about ?? '',
    founded: row.founded_year ?? null,
    type: row.studio_type ?? '',
    categories,
    primaryCategory: row.primary_category,
    specialties: row.specialties ?? [],
    address: row.address ?? '',
    area: row.area,
    lat: Number(row.lat),
    lng: Number(row.lng),
    website: row.website ?? '',
    instagram: row.instagram ?? '',
    contact: {
      email: row.contact_email ?? '',
      phone: row.contact_phone ?? '',
      whatsapp: row.contact_whatsapp ?? '',
    },
    hours: row.opening_hours ?? '',
    accent: row.accent ?? '',
    logo: row.logo_url ?? null,
    cover: row.cover_url ?? null,
    people: row.people ?? [],
    approaches: row.approaches ?? [],
    approach: row.approach ?? '',
    process: row.process ?? [],
    projects: row.projects ?? [],
    photos: row.photos ?? [],
    status: row.status,
    source: row.source ?? '',
    lastVerified: row.last_verified ?? '',
    // Counts for the profile's "Analisis" boxes and the map list's rate tags; there are
    // no such columns yet, so the profile shows a dash and the list leaves them out.
    views: row.view_count ?? null,
    likes: row.like_count ?? null,
    dislikes: row.dislike_count ?? null,
  }
}

/** Only published studios with coordinates and at least one public link are shown. */
export function isListable(s) {
  return (
    s.status === 'published' &&
    Number.isFinite(s.lat) &&
    Number.isFinite(s.lng) &&
    Boolean(s.website || s.instagram) &&
    s.categories.length > 0
  )
}

export const byName = (a, b) => a.name.localeCompare(b.name, 'id', { sensitivity: 'base' })
