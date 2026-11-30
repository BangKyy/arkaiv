import { useId } from 'react'
import Button from './Button'
import Checkbox from './Checkbox'
import ImageField from './ImageField'
import { TextArea, TextField } from './Fields'
import { ArrowDown, Plus, TrashSimpleFill } from './icons'
import { emptyItem } from '../lib/forms'

/**
 * Repeating rows (approaches, team members, projects, photos) for the registration form
 * and the admin editor, after the Figma "Input/Form/Special Form": each row is a box
 * tagged "<itemLabel> <n>", with Turunkan and Hapus at its foot and an outlined
 * "Tambahkan …" under the list. `fields` is [{ key, label, type: 'text' | 'textarea' |
 * 'number' | 'select' | 'checkbox' | 'image', options, placeholder, maxLength, hint,
 * leading, rows, wide }], where an image field takes an ImageField `slot`, `title` and
 * `hints`, and `wide` spans the row. `items` are plain objects keyed the same way. Rows
 * can be added (up to `max`), moved down and removed; their order is the order on the
 * studio page. `hideLegend` keeps the legend for screen readers only, for a list whose
 * section heading already names it.
 */
export default function ListEditor({
  legend,
  hint,
  hideLegend = false,
  itemLabel,
  addLabel,
  fields,
  items,
  onChange,
  errors = {},
  max = Infinity,
  disabled = false,
}) {
  const update = (i, key, value) => onChange(items.map((item, j) => (j === i ? { ...item, [key]: value } : item)))
  const remove = (i) => onChange(items.filter((_, j) => j !== i))
  const moveDown = (i) => onChange(items.map((item, j) => (j === i ? items[i + 1] : j === i + 1 ? items[i] : item)))
  const add = () => onChange([...items, emptyItem(fields)])

  return (
    <fieldset className="list-editor">
      <legend className={hideLegend ? 'visually-hidden' : 'field__label list-editor__legend'}>{legend}</legend>
      {hint && <p className="list-editor__hint">{hint}</p>}
      {items.length === 0 && <p className="list-editor__empty">Belum ada.</p>}
      <ol className="list-editor__items">
        {items.map((item, i) => (
          <li key={item._key ?? i} className="list-editor__item">
            <fieldset className="list-editor__row">
              <legend className="list-editor__title">
                <span>
                  {itemLabel} {i + 1}
                </span>
              </legend>
              <div className="register-form__row">
                {fields.map((f) => (
                  <Field
                    key={f.key}
                    field={f}
                    value={item[f.key]}
                    error={errors[`${i}.${f.key}`]}
                    disabled={disabled}
                    onChange={(value) => update(i, f.key, value)}
                  />
                ))}
              </div>
              <div className="list-editor__actions">
                {i < items.length - 1 && (
                  <Button size="sm" icon={ArrowDown} iconPosition="left" onClick={() => moveDown(i)} disabled={disabled}>
                    Turunkan<span className="visually-hidden"> {itemLabel} {i + 1}</span>
                  </Button>
                )}
                <Button
                  size="sm"
                  tone="danger"
                  icon={TrashSimpleFill}
                  iconPosition="left"
                  className="list-editor__remove"
                  onClick={() => remove(i)}
                  disabled={disabled}
                >
                  Hapus<span className="visually-hidden"> {itemLabel} {i + 1}</span>
                </Button>
              </div>
            </fieldset>
          </li>
        ))}
      </ol>
      {items.length < max ? (
        <Button
          size="lg"
          variant="outlined"
          icon={Plus}
          iconPosition="left"
          className="list-editor__add"
          onClick={add}
          disabled={disabled}
        >
          {addLabel}
        </Button>
      ) : (
        <p className="list-editor__empty">Maksimal {max}.</p>
      )}
    </fieldset>
  )
}

function Field({ field: f, value, error, disabled, onChange }) {
  const id = useId()
  const wide = f.wide ? 'list-editor__wide' : ''
  if (f.type === 'image') {
    return (
      <ImageField
        slot={f.slot}
        label={f.label}
        title={f.title}
        hints={f.hints}
        value={value || null}
        onChange={onChange}
        error={error}
        disabled={disabled}
        className={wide}
      />
    )
  }
  if (f.type === 'textarea') {
    return (
      <TextArea
        label={f.label}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={f.placeholder}
        maxLength={f.maxLength}
        rows={f.rows}
        hint={f.hint}
        error={error}
        disabled={disabled}
        className={`${wide} ${f.rows ? 'list-editor__area--short' : ''}`}
      />
    )
  }
  if (f.type === 'checkbox') {
    return (
      <Checkbox
        className={`list-editor__check ${wide}`}
        label={f.label}
        hint={f.hint}
        checked={Boolean(value)}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
      />
    )
  }
  if (f.type === 'select') {
    return (
      <div className={`field field--input ${wide}`}>
        <label className="field__label" htmlFor={id}>
          {f.label}
        </label>
        <div className="field__box">
          <select
            id={id}
            className="field__input"
            value={value ?? ''}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
          >
            <option value="">{f.placeholder ?? '—'}</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    )
  }
  return (
    <TextField
      label={f.label}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={f.placeholder}
      inputMode={f.type === 'number' ? 'numeric' : undefined}
      maxLength={f.maxLength}
      leading={f.leading}
      error={error}
      disabled={disabled}
      className={wide}
    />
  )
}
