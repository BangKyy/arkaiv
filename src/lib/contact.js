// Official arkaiv address (footer contact, problem reports); VITE_CONTACT_EMAIL overrides it.
export const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || 'directory.arkaiv@gmail.com'

/** A mailto: link to arkaiv with the subject and body filled in. */
export const mailtoContact = ({ subject, body }) =>
  `mailto:${CONTACT_EMAIL}?${new URLSearchParams({ subject, body }).toString().replaceAll('+', '%20')}`
