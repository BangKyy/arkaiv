import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { useParams } from 'react-router'
import { useDirectory } from '../state/directory'
import Button from '../components/Button'
import CardPager from '../components/CardPager'
import PhotoCard from '../components/PhotoCard'
import SectionHeading from '../components/SectionHeading'
import { StatBox, StepBox } from '../components/LabeledBox'
import SectionWaypoint from '../components/SectionWaypoint'
import { ArchiveBadge, CategoryBadge, CodeBadge } from '../components/RegionalBadge'
import StudioContact from '../components/StudioContact'
import StudioFeedback from '../components/StudioFeedback'
import VerificationBadge from '../components/VerificationBadge'
import { verificationOf } from '../lib/verification'
import { Tag, TagCategory } from '../components/Tags'
import {
  ArrowUpRight,
  CaretDown,
  ChartLineUp,
  Check,
  Copy,
  FolderOpen,
  Heart,
  SealCheck,
} from '../components/icons'
import { categoryName, getArea, googleMapsUrl, instagramUrl } from '../lib/catalog'
import { formatDate, useMediaQuery, usePageMeta } from '../lib/hooks'
import { track } from '../lib/analytics'
import { REACTIONS } from '../lib/features'
import { recordProfileView } from '../lib/studios'
import { useIntro } from '../lib/intro'
import { inView, riseGroup } from '../lib/motion'
import NotFound from './NotFound'
// Figma "Maskot Arkaiv": stands in for a missing cover or logo.
import placeholder from '../assets/maskot-arkaiv.png'
import t from '../i18n/id'

const PHONE_QUERY = '(max-width: 727px)'
const COMPACT_QUERY = '(max-width: 1099px)'
// Photo tags from the deck, in the order of the portfolio filter.
const PHOTO_TAGS = ['People', 'Environment', 'Activity', 'Process', 'Work']

/** Projects and tagged photos as portfolio cards. Projects count as "Work". */
function portfolioItems(s) {
  const projects = (s.projects ?? []).map((p) => ({
    key: `project-${p.title}-${p.year}`,
    tag: 'Work',
    label: p.category ? categoryName(p.category) : 'Work',
    image: p.image,
    alt: p.title,
    title: p.title,
    subtitle: p.description || (p.year ? String(p.year) : ''),
    href: p.url,
  }))
  const photos = (s.photos ?? []).map((p) => ({
    key: `photo-${p.src}`,
    tag: p.tag,
    label: p.tag,
    image: p.src,
    alt: p.alt ?? '',
    title: p.title || p.alt || p.tag,
    subtitle: p.caption,
    href: p.url,
  }))
  return [...projects, ...photos]
}

/** The book's six-part order (PRD section 8). Empty parts are left out entirely. */
function buildSections(s, portfolio) {
  const has = {
    about: true,
    people: s.people?.length > 0,
    specialty: s.categories.length > 0,
    approach: s.process?.length > 0 || s.approaches?.length > 0 || Boolean(s.approach),
    projects: portfolio.length > 0,
    contact: true,
  }
  return Object.keys(t.profile.sections).filter((id) => has[id])
}

/**
 * Figma "Pages/Detailed Studio": a standalone page per studio (stable URL, QR target).
 * Desktop >= 1100px (110px gutters), tablet 728-1099px (62px), mobile < 728px (32px).
 */
export default function StudioProfile() {
  const { slug } = useParams()
  const { bySlug, ready } = useDirectory()
  const studio = bySlug.get(slug)

  usePageMeta(studio?.name ?? (ready ? t.notFound.title : null), studio?.description)

  // Each visit is counted (once a day per browser, 09-views.sql); the count it returns is
  // newer than the one the page loaded with.
  const studioSlug = studio?.slug
  const [visit, setVisit] = useState(null)
  useEffect(() => {
    if (!studioSlug) return
    track('profile_view', { studio: studioSlug })
    let live = true
    recordProfileView(studioSlug).then((views) => {
      if (live && views != null) setVisit({ slug: studioSlug, views })
    })
    return () => {
      live = false
    }
  }, [studioSlug])

  // A slug that is not in the archive gets the site's 404 page, once the data is final;
  // while Supabase is still loading the page stays empty rather than flashing a 404.
  if (!studio) return ready ? <NotFound /> : <article className="studio-page" aria-busy="true" />

  const portfolio = portfolioItems(studio)
  const sections = buildSections(studio, portfolio)

  return (
    <article className="studio-page" aria-labelledby="profile-name">
      {/* Keyed so the intro replays, and its split text never meets a re-render. */}
      <Hero key={studio.slug} studio={studio} />
      <Stats studio={studio} views={visit?.slug === studio.slug ? visit.views : studio.views} portfolio={portfolio} />
      <div className="studio-page__sections">
        <Waypoint sections={sections} />
        {sections.map((id, i) => (
          <section key={id} className="studio-page__inner studio-page__section" aria-labelledby={`sec-${id}`}>
            <SectionHeading eyebrow={t.profile.sectionEyebrow(i + 1)} id={`sec-${id}`} tabIndex={-1}>
              {t.profile.sections[id]}
            </SectionHeading>
            <motion.div className="studio-page__body" {...inView} variants={riseGroup}>
              <SectionBody id={id} studio={studio} portfolio={portfolio} />
            </motion.div>
          </section>
        ))}
      </div>
    </article>
  )
}

/**
 * Figma "Templates/Hero Section". On tablet and phone the contact links fold behind
 * "Tampilkan Informasi Kontak"; on desktop they are always shown.
 */
function Hero({ studio }) {
  const heroRef = useRef(null)
  useIntro(heroRef)
  const compact = useMediaQuery(COMPACT_QUERY)
  const [contactOpen, setContactOpen] = useState(false)
  const outbound = (type) => () => track('outbound_click', { studio: studio.slug, type })
  const verification = verificationOf(studio)
  const links = [
    studio.contact?.email && { type: 'email', label: t.profile.email, href: `mailto:${studio.contact.email}` },
    studio.instagram && { type: 'instagram', label: t.profile.instagram, href: instagramUrl(studio.instagram) },
    studio.website && { type: 'website', label: t.profile.website, href: studio.website },
    { type: 'google_maps', label: t.profile.googleMaps, href: googleMapsUrl(studio) },
  ].filter(Boolean)

  return (
    <header ref={heroRef} className="studio-hero">
      <div className="studio-hero__media">
        <img className="studio-hero__cover" src={studio.cover || placeholder} alt="" data-intro="media" />
        <div className="studio-page__inner">
          <div className="studio-hero__logo" data-intro="pop">
            <img src={studio.logo || placeholder} alt={studio.logo ? `Logo ${studio.name}` : ''} />
            {/* Figma "Profiles": the admin's label, in its own color and seal. */}
            <VerificationBadge kind={verification} className="studio-hero__medal" />
          </div>
        </div>
      </div>

      <div className="studio-page__inner studio-hero__body">
        <div className="studio-hero__badges" data-intro="rise">
          <CodeBadge code={studio.code} area={studio.area} primaryCategory={studio.primaryCategory} />
          <ArchiveBadge label={t.profile.archive} years={t.profile.archiveYears} />
          <CategoryBadge ids={studio.categories} />
        </div>

        <div className="studio-hero__text">
          {/* The date only backs a label that says verified. */}
          {studio.lastVerified && (verification === 'adgi' || verification === 'admin') && (
            <p className="studio-hero__verified" data-intro="rise">
              <SealCheck weight="fill" size={24} aria-hidden="true" focusable="false" />
              {t.profile.lastVerified(formatDate(studio.lastVerified))}
            </p>
          )}
          <h1 id="profile-name" className="studio-hero__name" tabIndex={-1} data-intro="title">
            {studio.name}
          </h1>
          <p className="studio-hero__lede" data-intro="rise">
            {studio.description}
          </p>
          {verification === 'danger' && (
            <p className="studio-hero__danger" role="note" data-intro="rise">
              <VerificationBadge kind="danger" size={20} decorative />
              <span>
                <strong>{t.verification.danger}.</strong> {t.profile.dangerNote}
              </span>
            </p>
          )}
        </div>

        <div className="studio-hero__actions">
          {compact && (
            <button
              type="button"
              className="studio-hero__toggle"
              aria-expanded={contactOpen}
              aria-controls="studio-hero-links"
              onClick={() => setContactOpen((open) => !open)}
              data-intro="rise"
            >
              {contactOpen ? t.profile.hideContact : t.profile.showContact}
              <CaretDown size={18} aria-hidden="true" focusable="false" />
            </button>
          )}
          <ul id="studio-hero-links" className="studio-hero__links" hidden={compact && !contactOpen}>
            {links.map((l) => (
              <li key={l.type} data-intro="rise">
                <Button
                  as="a"
                  href={l.href}
                  {...(l.type === 'email' ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                  variant="outlined"
                  size="xl"
                  icon={ArrowUpRight}
                  onClick={outbound(l.type)}
                >
                  {l.label}
                  {l.type !== 'email' && <span className="visually-hidden"> {t.profile.newTab}</span>}
                </Button>
              </li>
            ))}
          </ul>
          <CopyLinkButton slug={studio.slug} size={compact ? 'md' : 'xl'} />
        </div>

        <StudioFeedback studio={studio} />
      </div>
    </header>
  )
}

/** A count, or a dash while the archive does not record it yet. */
function StatValue({ value }) {
  if (Number.isFinite(value)) return value.toLocaleString('id-ID')
  return (
    <span title={t.profile.statUnknown}>
      <span aria-hidden="true">–</span>
      <span className="visually-hidden">{t.profile.statUnknown}</span>
    </span>
  )
}

/** Figma "Analisis" (desktop only, CSS): visits, portfolio size and likes. `views` is the latest visit count. */
function Stats({ studio, views, portfolio }) {
  const stats = [
    { label: t.profile.statViews, icon: ChartLineUp, weight: 'bold', value: views, note: t.profile.statViewsNote },
    { label: t.profile.statPortfolio, icon: FolderOpen, weight: 'fill', value: portfolio.length, note: t.profile.statPortfolioNote },
    // A dash ("Belum tersedia") until like / dislike is switched on (lib/features).
    { label: t.profile.statLikes, icon: Heart, weight: 'fill', value: REACTIONS ? studio.likes : null, note: t.profile.statLikesNote },
  ]
  return (
    <section className="studio-page__inner studio-page__stats" aria-labelledby="sec-stats">
      <SectionHeading id="sec-stats">{t.profile.stats}</SectionHeading>
      <motion.ul className="studio-page__boxes" {...inView} variants={riseGroup}>
        {stats.map((s) => (
          <li key={s.label}>
            <StatBox label={s.label} icon={s.icon} weight={s.weight} value={<StatValue value={s.value} />}>
              {s.note}
            </StatBox>
          </li>
        ))}
      </motion.ul>
    </section>
  )
}

/** The section waypoint, listing each section's number and name. */
function Waypoint({ sections }) {
  const key = sections.join()
  const items = useMemo(
    () =>
      key.split(',').map((id, i) => ({
        id: `sec-${id}`,
        number: String(i + 1).padStart(2, '0'),
        name: t.profile.sections[id],
      })),
    [key],
  )
  return <SectionWaypoint sections={items} label={t.profile.waypoint} className="studio-page__waypoint" />
}

function CopyLinkButton({ slug, size }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return undefined
    const id = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(id)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/studio/${slug}`)
      setCopied(true)
      track('copy_link', { studio: slug })
    } catch {
      // Clipboard can be blocked (permissions, insecure origin); the address bar still works.
    }
  }

  return (
    <Button variant="outlined" size={size} icon={copied ? Check : Copy} className="studio-hero__copy" onClick={copy} data-intro="rise">
      <span aria-live="polite">{copied ? t.profile.copied : t.profile.copyLink}</span>
    </Button>
  )
}

function SectionBody({ id, studio, portfolio }) {
  switch (id) {
    case 'about':
      return <About studio={studio} />
    case 'people':
      return <Team people={studio.people} />
    case 'specialty':
      return (
        <>
          <ul className="studio-page__tags">
            {studio.categories.map((c) => (
              <li key={c}>
                <TagCategory category={c} variant="netral" />
              </li>
            ))}
            {studio.specialties?.map((tag) => (
              <li key={tag}>
                <Tag label={tag} />
              </li>
            ))}
          </ul>
          <p className="studio-page__note">{t.profile.specialtyNote}</p>
        </>
      )
    case 'approach':
      return (
        <>
          {studio.process?.length > 0 && (
            <ol className="studio-page__boxes studio-page__boxes--steps">
              {studio.process.map((step, i) => (
                <li key={step}>
                  <StepBox label={t.profile.step(i + 1)} watermark={String(i + 1)}>
                    {step}
                  </StepBox>
                </li>
              ))}
            </ol>
          )}
          {studio.approaches?.length > 0 && (
            <ol className="studio-page__approaches">
              {studio.approaches.map((a, i) => (
                <li key={`${a.title}-${i}`} className="studio-page__approach">
                  <span className="studio-page__approach-number" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="studio-page__approach-title">{a.title}</h3>
                  {a.body && <p className="studio-page__approach-body">{a.body}</p>}
                </li>
              ))}
            </ol>
          )}
          {studio.approach && <p className="studio-page__note">{studio.approach}</p>}
        </>
      )
    case 'projects':
      return <Portfolio items={portfolio} studio={studio} />
    case 'contact':
      return <StudioContact studio={studio} />
    default:
      return null
  }
}

function About({ studio }) {
  const area = getArea(studio.area)
  const facts = [
    studio.founded && { label: t.profile.founded, value: studio.founded },
    studio.type && { label: t.profile.type, value: studio.type },
    area && { label: t.profile.area, value: area.name },
  ].filter(Boolean)

  return (
    <>
      <ul className="studio-page__boxes">
        {facts.map((f, i) => (
          <li key={f.label}>
            <StepBox label={f.label} watermark={String(i + 1)}>
              {f.value}
            </StepBox>
          </li>
        ))}
      </ul>
      <p className="studio-page__note">{studio.about || studio.description}</p>
    </>
  )
}

function Team({ people }) {
  const isPhone = useMediaQuery(PHONE_QUERY)
  return (
    <CardPager
      className="card-pager--team"
      label={t.profile.team}
      items={people}
      pageSize={isPhone ? 1 : 4}
      getKey={(p) => `${p.name}-${p.role}`}
      renderItem={(p) => (
        <PhotoCard
          image={p.photo}
          alt={p.name}
          title={p.name}
          subtitle={p.role}
          tag={p.internship ? t.profile.internship : null}
        />
      )}
    />
  )
}

function Portfolio({ items, studio }) {
  const isPhone = useMediaQuery(PHONE_QUERY)
  const [filter, setFilter] = useState('all')
  const tags = PHOTO_TAGS.filter((tag) => items.some((item) => item.tag === tag))
  const shown = filter === 'all' ? items : items.filter((item) => item.tag === filter)

  return (
    <div className="studio-page__portfolio">
      {tags.length > 1 && (
        <div className="studio-page__filters" role="group" aria-label="Filter portofolio">
          {['all', ...tags].map((tag) => (
            <Tag
              key={tag}
              as="button"
              label={tag === 'all' ? t.profile.all : tag}
              aria-pressed={filter === tag}
              onClick={() => setFilter(tag)}
            />
          ))}
        </div>
      )}
      <CardPager
        key={filter}
        className="card-pager--portfolio"
        label={t.profile.portfolio}
        items={shown}
        pageSize={isPhone ? 3 : 4}
        getKey={(item) => item.key}
        renderItem={(item) => (
          <PhotoCard
            image={item.image}
            alt={item.alt}
            tag={item.label}
            title={item.title}
            subtitle={item.subtitle}
            href={item.href}
            linkLabel={t.profile.seeMore}
            onLinkClick={() => track('outbound_click', { studio: studio.slug, type: 'portfolio' })}
          />
        )}
      />
    </div>
  )
}
