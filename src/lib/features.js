// Features that are built but switched off for now.

/**
 * Like / dislike on studio pages (StudioFeedback), with the counts on the map list's
 * "Tag/Rate" and the profile's "Peminat" box. The database side (supabase/08-reactions.sql)
 * is live; turn this on for the MVP.
 */
export const REACTIONS = false

/**
 * "Kabar arkaiv" sign-up in the site footer. While off, the field and button show but are
 * disabled with a "coming soon" note, and the FAQ answer about subscribing is left out.
 * The database side (supabase/10-newsletter.sql) is live; turn this on once the weekly
 * email can be sent from a verified domain (supabase/README.md, "Weekly email").
 */
export const SUBSCRIBE = false

const SWITCHES = { subscribe: SUBSCRIBE }

/** Text tied to a feature (`feature: 'subscribe'` in i18n/id.js) shows only while it is on. */
export const isShown = (item) => !item.feature || SWITCHES[item.feature]
