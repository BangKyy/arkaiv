import { useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Button from './Button'
import ImageField from './ImageField'
import ListEditor from './ListEditor'
import RegionSelect from './RegionSelect'
import { TagCategory } from './Tags'
import { TextArea, TextField } from './Fields'
import { ArrowUpRight, CaretRight, EnvelopeSimple, InstagramLogo } from './icons'
import { categories, photoTags } from '../lib/catalog'
import { clearFixedErrors, emptyItem, prefixed } from '../lib/forms'

const MAX_CATEGORIES = 3
const DESCRIPTION_MAX = 300
const MAX_SPECIALTIES = 5
const MAX_APPROACHES = 5
const APPROACH_MAX = 100
const MAX_PEOPLE = 8
const MAX_PROJECTS = 6
const MAX_PHOTOS = 8
const THIS_YEAR = new Date().getFullYear()

const CARD_HINTS = ['*Potret 3:4, dipotong di tengah dan dikompres otomatis.']

// The list fields follow the Figma "Input/Form/Special Form" variants (Proses, Team,
// Portofolio, Dokum). Rows are optional: a row left empty is dropped, so only fields
// required in every row sent carry the asterisk.
const APPROACH_FIELDS = [
  { key: 'title', label: 'Judul', placeholder: 'Masukkan judul', maxLength: 80, wide: true },
  {
    key: 'body',
    label: 'Isi',
    type: 'textarea',
    placeholder: 'Penjelasan singkat tentang proses tersebut',
    hint: `*Maksimal ${APPROACH_MAX} karakter.`,
    maxLength: APPROACH_MAX,
    rows: 2,
    wide: true,
  },
]

const PEOPLE_FIELDS = [
  { key: 'photo', label: 'Cover', type: 'image', slot: 'card', title: 'Unggah Foto', hints: CARD_HINTS, wide: true },
  { key: 'name', label: 'Nama', placeholder: 'Masukkan nama', maxLength: 80 },
  { key: 'role', label: 'Peran', placeholder: 'Creative Director', maxLength: 80 },
  { key: 'internship', label: 'Internship', hint: 'Tandai hanya untuk anggota magang.', type: 'checkbox', wide: true },
]

const PROJECT_FIELDS = [
  { key: 'image', label: 'Cover', type: 'image', slot: 'card', title: 'Unggah Gambar', hints: CARD_HINTS, wide: true },
  { key: 'title', label: 'Judul proyek', placeholder: 'Masukkan judul', maxLength: 100 },
  { key: 'year', label: 'Tahun', type: 'number', placeholder: String(THIS_YEAR), maxLength: 4 },
  {
    key: 'category',
    label: 'Kategori',
    type: 'select',
    placeholder: 'Pilih kategori',
    options: categories.map((c) => ({ value: c.id, label: c.name })),
  },
  { key: 'description', label: 'Deskripsi singkat', placeholder: 'Deskripsi', maxLength: 160 },
  { key: 'url', label: 'Tautan', leading: 'https://', placeholder: 'arkaiv.com', maxLength: 200, wide: true },
]

const PHOTO_FIELDS = [
  { key: 'src', label: 'Cover*', type: 'image', slot: 'card', title: 'Unggah Foto', hints: CARD_HINTS, wide: true },
  { key: 'tag', label: 'Jenis foto', type: 'select', options: photoTags, placeholder: 'Pilih jenis' },
  { key: 'alt', label: 'Keterangan', placeholder: 'Keterangan foto', maxLength: 120 },
]

// A row counts once anything in it is filled in; rows left empty are dropped, not flagged.
const isFilled = (item, keys) => keys.some((k) => (typeof item[k] === 'string' ? item[k].trim() : item[k]))
const PERSON_KEYS = ['photo', 'name', 'role', 'internship']
const PROJECT_KEYS = ['image', 'title', 'year', 'category', 'description', 'url']
const PHOTO_KEYS = ['src', 'tag', 'alt']
const APPROACH_KEYS = ['title', 'body']

/** "studio.com" -> "https://studio.com"; empty stays empty. */
const normalizeUrl = (s) => (s && !/^https?:\/\//i.test(s) ? `https://${s}` : s)

const splitList = (s = '') =>
  s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)

/**
 * A correction needs only what matches it to a listed studio (name and region) and an
 * email to reply to; every other field is optional there and checked only when filled.
 */
function validate(values, correction) {
  const errors = {}
  if (!values.name) errors.name = 'Nama studio wajib diisi.'
  if (!values.area) errors.area = 'Pilih wilayah studio.'
  if (!values.email || !/^\S+@\S+\.\S+$/.test(values.email)) errors.email = 'Masukkan email yang valid.'
  const founded = values.founded_year
  if (!correction) {
    if (!values.address) errors.address = 'Alamat wajib diisi.'
    if (!values.website && !values.instagram) errors.website = 'Isi website atau Instagram (min salah satu).'
    if (!values.categories.length) errors.categories = 'Pilih minimal satu kategori.'
    if (!founded) errors.founded_year = 'Tahun berdiri wajib diisi.'
  }
  if (founded && !(/^\d{4}$/.test(founded) && founded >= 1900 && founded <= THIS_YEAR)) {
    errors.founded_year = `Tulis tahun empat angka, 1900 sampai ${THIS_YEAR}.`
  }
  if (splitList(values.specialties).length > MAX_SPECIALTIES) {
    errors.specialties = `Maksimal ${MAX_SPECIALTIES} subspesialisasi.`
  }
  values.approaches.forEach((a, i) => {
    if (isFilled(a, APPROACH_KEYS) && !a.title.trim()) errors[`approaches.${i}.title`] = 'Judul wajib diisi (atau hapus baris ini).'
  })
  values.people.forEach((p, i) => {
    if (isFilled(p, PERSON_KEYS) && !p.name.trim()) errors[`people.${i}.name`] = 'Nama wajib diisi (atau hapus baris ini).'
  })
  values.projects.forEach((p, i) => {
    if (!isFilled(p, PROJECT_KEYS)) return
    if (!p.title.trim()) errors[`projects.${i}.title`] = 'Judul wajib diisi (atau hapus baris ini).'
    if (p.year.trim() && !/^\d{4}$/.test(p.year.trim())) errors[`projects.${i}.year`] = 'Tulis tahun empat angka.'
  })
  values.photos.forEach((p, i) => {
    if (isFilled(p, PHOTO_KEYS) && !p.src) errors[`photos.${i}.src`] = 'Unggah fotonya (atau hapus baris ini).'
  })
  return errors
}

/**
 * The values as sent: text trimmed, lists split, empty rows dropped. Images stay as
 * prepared images (lib/images) for the caller to upload.
 */
function toPayload(v) {
  const optional = (o) => Object.fromEntries(Object.entries(o).filter(([, x]) => x !== '' && x !== false && x != null))
  return {
    ...v,
    founded_year: v.founded_year ? Number(v.founded_year) : null,
    specialties: splitList(v.specialties),
    approaches: v.approaches
      .filter((a) => isFilled(a, APPROACH_KEYS))
      .map((a) => optional({ title: a.title.trim(), body: a.body.trim() })),
    people: v.people
      .filter((p) => isFilled(p, PERSON_KEYS))
      .map((p) => optional({ name: p.name.trim(), role: p.role.trim(), photo: p.photo, internship: p.internship })),
    projects: v.projects
      .filter((p) => isFilled(p, PROJECT_KEYS))
      .map((p) =>
        optional({
          title: p.title.trim(),
          year: p.year.trim() ? Number(p.year) : null,
          category: p.category,
          description: p.description.trim(),
          url: normalizeUrl(p.url.trim()),
          image: p.image,
        }),
      ),
    photos: v.photos
      .filter((p) => isFilled(p, PHOTO_KEYS))
      .map((p) => optional({ src: p.src, tag: p.tag, alt: p.alt.trim() })),
  }
}

const Optional = ({ children }) => (
  <>
    {children} <span className="field__optional">(opsional)</span>
  </>
)

/**
 * A form section after the Figma "Section heading" Variant=SubHeading: caret, title, ink
 * rule. The heading is a button that shows or hides the fields; hidden fields stay in the
 * form, so what was typed is kept (and sent).
 */
function Section({ title, open, onToggle, children }) {
  const id = useId()
  return (
    <section className={`register-form__section ${open ? 'is-open' : ''}`} aria-labelledby={`${id}-title`}>
      <h3 className="register-form__heading">
        <button
          type="button"
          id={`${id}-title`}
          className="register-form__toggle"
          aria-expanded={open}
          aria-controls={`${id}-body`}
          onClick={onToggle}
        >
          <CaretRight className="register-form__caret" aria-hidden="true" focusable="false" />
          {title}
        </button>
      </h3>
      <div id={`${id}-body`} className="register-form__body" hidden={!open}>
        {children}
      </div>
    </section>
  )
}

// The section each list's errors are in; every other field is in Informasi Umum.
const ERROR_SECTION = { approaches: 'approach', people: 'team', projects: 'portfolio', photos: 'portfolio' }
const sectionOf = (errorKey) => ERROR_SECTION[errorKey.split('.')[0]] ?? 'general'

/**
 * "Form" (studio registration) from the Figma library, in five sections: Informasi Umum,
 * Pendekatan & Proses, Unggah Tim, Portofolio & Dokumentasi and Informasi Tambahan. Two
 * columns on wide screens (Size=lg), one on phones (Size=sm). Validates on submit and hands the values
 * to `onSubmit({ name, address, area, email, website, instagram, categories, description,
 * logo, cover, founded_year, specialties, approaches, people,
 * projects, photos })`. The optional sections use the `studios` column names, so an
 * approval can take them as they are. logo, cover, people[].photo, projects[].image and
 * photos[].src are compressed images (lib/images); sending them anywhere is up to the
 * caller. `onValuesChange` gets the raw values while the form is filled in (for the
 * progress checklist). With `correction`, only the studio's name and region (to match
 * it to the listing) and the email are required; the rest is what the studio wants
 * changed, and fields left empty are not sent as changes.
 */
export default function RegisterForm({ onSubmit, onValuesChange, submitting = false, correction = false }) {
  // Fields required only for a new listing: an asterisk there, "(opsional)" in a correction.
  const requiredIfNew = (label) => (correction ? <Optional>{label}</Optional> : `${label}*`)
  const formRef = useRef(null)
  const [area, setArea] = useState('')
  const [picked, setPicked] = useState([])
  const [logo, setLogo] = useState(null)
  const [cover, setCover] = useState(null)
  // Each list opens with one blank row, as in the design.
  const [people, setPeople] = useState(() => [emptyItem(PEOPLE_FIELDS)])
  const [projects, setProjects] = useState(() => [emptyItem(PROJECT_FIELDS)])
  const [photos, setPhotos] = useState(() => [emptyItem(PHOTO_FIELDS)])
  const [approaches, setApproaches] = useState(() => [emptyItem(APPROACH_FIELDS)])
  const [errors, setErrors] = useState({})
  // Only Informasi Umum starts open; the other sections open from their headings.
  const [open, setOpen] = useState({ general: true })
  const section = (key) => ({ open: Boolean(open[key]), onToggle: () => setOpen((o) => ({ ...o, [key]: !o[key] })) })

  const togglePick = (id) =>
    setPicked((p) => (p.includes(id) ? p.filter((c) => c !== id) : p.length < MAX_CATEGORIES ? [...p, id] : p))

  const readValues = (formEl) => {
    const form = new FormData(formEl)
    return {
      name: form.get('name')?.trim(),
      address: form.get('address')?.trim(),
      area,
      email: form.get('email')?.trim(),
      website: form.get('website')?.trim(),
      instagram: form.get('instagram')?.trim(),
      categories: picked,
      description: form.get('description')?.trim(),
      logo,
      cover,
      founded_year: form.get('founded_year')?.trim(),
      specialties: form.get('specialties')?.trim(),
      approaches,
      people,
      projects,
      photos,
    }
  }
  // Reports the values and drops the errors of fields that are now filled in correctly.
  const report = () => {
    const values = readValues(formRef.current)
    onValuesChange?.(values)
    setErrors((prev) => clearFixedErrors(prev, validate(values, correction)))
  }

  // Region, categories, images and the lists live in state, so their changes are reported
  // from here, once the new state is in.
  useEffect(() => {
    report()
  }, [area, picked, logo, cover, approaches, people, projects, photos]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = (e) => {
    e.preventDefault()
    const values = readValues(e.currentTarget)
    const next = validate(values, correction)
    const keys = Object.keys(next)
    // Render the errors, and open every section holding one, before focusing the first.
    flushSync(() => {
      setErrors(next)
      if (keys.length) setOpen((o) => ({ ...o, ...Object.fromEntries(keys.map((k) => [sectionOf(k), true])) }))
    })
    if (keys.length) {
      e.currentTarget.querySelector('[aria-invalid="true"]')?.focus()
      return
    }
    onSubmit?.(toPayload(values))
  }

  return (
    <form ref={formRef} className="register-form" noValidate onSubmit={handleSubmit} onInput={report}>
      <Section title="Informasi Umum" {...section('general')}>
        <div className="register-form__row">
          <ImageField
            slot="logo"
            label={<Optional>Logo</Optional>}
            title="Unggah Logo"
            hints={[
              'Persegi 1:1 minimal 400×400 px.',
              'Format JPG, PNG, atau WebP.',
              'Dipotong di tengah dan dikompres otomatis.',
            ]}
            value={logo}
            onChange={setLogo}
            disabled={submitting}
          />
          <ImageField
            slot="cover"
            label={<Optional>Header</Optional>}
            title="Unggah Header"
            hints={[
              'Rasio 4:1 disarankan 2400×600 px.',
              'Garis putus-putus menandai area yang terlihat di semua perangkat.',
              'Dikompres otomatis.',
            ]}
            value={cover}
            onChange={setCover}
            disabled={submitting}
            className="register-form__cover"
          />
        </div>
        <div className="register-form__row">
          <TextField
            name="name"
            label="Nama resmi studio*"
            placeholder="Nama studio"
            hint={correction ? 'Sesuai nama di direktori, untuk mencocokkan data.' : undefined}
            error={errors.name}
            autoComplete="organization"
          />
          <TextField
            name="founded_year"
            label={requiredIfNew('Berdiri sejak kapan')}
            placeholder="2011"
            inputMode="numeric"
            maxLength={4}
            error={errors.founded_year}
          />
        </div>
        <TextField
          name="address"
          label={requiredIfNew('Alamat jalan')}
          placeholder="Jl. ..."
          error={errors.address}
          autoComplete="street-address"
        />
        <div className="register-form__row">
          <RegionSelect label="Wilayah*" name="area" value={area} onChange={setArea} error={errors.area} />
          <TextField
            name="email"
            type="email"
            label="Email*"
            icon={EnvelopeSimple}
            placeholder="nama@studio.com"
            hint={correction ? 'Untuk mengabari hasil koreksi.' : undefined}
            error={errors.email}
            autoComplete="email"
          />
        </div>
        <div className="register-form__row">
          <TextField
            name="website"
            type="url"
            label={<Optional>Website</Optional>}
            leading="https://"
            placeholder="studio.com"
            error={errors.website}
          />
          <TextField name="instagram" label={<Optional>Instagram</Optional>} icon={InstagramLogo} placeholder="@studio" />
        </div>
        <fieldset className="register-form__categories" aria-describedby={errors.categories ? 'register-cat-error' : undefined}>
          <legend className="field__label">{requiredIfNew(`Pilih kategori maksimal ${MAX_CATEGORIES}`)}</legend>
          <div className="register-form__tags">
            {categories.map((c) => {
              const on = picked.includes(c.id)
              return (
                <TagCategory
                  key={c.id}
                  as="button"
                  category={c.id}
                  variant="outlined-netral"
                  aria-pressed={on}
                  aria-invalid={errors.categories && !picked.length ? true : undefined}
                  disabled={!on && picked.length >= MAX_CATEGORIES}
                  onClick={() => togglePick(c.id)}
                />
              )
            })}
          </div>
          {errors.categories && (
            <p id="register-cat-error" className="field__hint register-form__error">
              {errors.categories}
            </p>
          )}
        </fieldset>
        <TextField
          name="specialties"
          label={<Optional>Subspesialisasi</Optional>}
          placeholder="identitas visual, packaging"
          hint={`Pisahkan dengan koma, maksimal ${MAX_SPECIALTIES}.`}
          error={errors.specialties}
          maxLength={200}
        />
      </Section>

      <Section title="Pendekatan & Proses" {...section('approach')}>
        <ListEditor
          legend="Pendekatan & Proses"
          hideLegend
          itemLabel="Proses"
          addLabel="Tambahkan proses"
          fields={APPROACH_FIELDS}
          items={approaches}
          onChange={setApproaches}
          errors={prefixed(errors, 'approaches')}
          max={MAX_APPROACHES}
          disabled={submitting}
        />
      </Section>

      <Section title="Unggah Tim" {...section('team')}>
        <ListEditor
          legend="Anggota tim"
          hideLegend
          itemLabel="Anggota"
          addLabel="Tambahkan anggota"
          fields={PEOPLE_FIELDS}
          items={people}
          onChange={setPeople}
          errors={prefixed(errors, 'people')}
          max={MAX_PEOPLE}
          disabled={submitting}
        />
      </Section>

      <Section title="Portofolio & Dokumentasi" {...section('portfolio')}>
        <ListEditor
          legend="Portofolio"
          hint="Karya yang pernah dikerjakan studio."
          itemLabel="Proyek"
          addLabel="Tambahkan proyek"
          fields={PROJECT_FIELDS}
          items={projects}
          onChange={setProjects}
          errors={prefixed(errors, 'projects')}
          max={MAX_PROJECTS}
          disabled={submitting}
        />
        <ListEditor
          legend="Dokumentasi"
          hint="Foto suasana studio, tim, dan proses kerja."
          itemLabel="Dokumentasi"
          addLabel="Tambahkan foto"
          fields={PHOTO_FIELDS}
          items={photos}
          onChange={setPhotos}
          errors={prefixed(errors, 'photos')}
          max={MAX_PHOTOS}
          disabled={submitting}
        />
      </Section>

      <Section title="Informasi Tambahan" {...section('extra')}>
        <TextArea
          name="description"
          label={<Optional>Deskripsi</Optional>}
          placeholder="Masukkan deskripsi"
          maxLength={DESCRIPTION_MAX}
        />
      </Section>

      {/* Outside the sections, so it shows while they are closed; indented like their fields. */}
      <Button
        type="submit"
        size="xl"
        icon={ArrowUpRight}
        className="register-form__submit register-form__submit--indented"
        disabled={submitting}
      >
        Kirim pengajuan
      </Button>
    </form>
  )
}
