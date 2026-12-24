// What the contact form and the location pages' request form send, and the rules for it:
// shared by the pages (src/scripts/contact.js, facility-page.js) and by the service that
// emails the message (functions/api/contact.js), so both refuse the same things.

// Where the service answers, on whichever address the site is served from.
export const CONTACT_ENDPOINT = '/api/contact'
// The name the spam check (Cloudflare Turnstile) gives these forms.
export const CHECK_ACTION = 'contact'
// The two forms, each with the subject its email carries.
export const SUBJECTS = { contact: 'Website message', space: 'Space request' }
// Longest value each field may hold, in characters.
export const MAX_LENGTH = { name: 100, email: 254, phone: 40, location: 100, message: 5000 }
// The request form's note, and the message it goes out in: the note under a few short lines.
export const MAX_NOTE_LENGTH = 1000
export const MAX_REQUEST_LENGTH = 1500

const MIN_EMAIL_LENGTH = 6
// name@host.tld: no spaces, at least one dot in the host, and no part of the host
// starting or ending with a hyphen.
const EMAIL_PATTERN = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/

// http://, https://, www., a BBCode [url] or [link], an HTML link. A plain email address
// or "10x10" is fine.
const LINK_PATTERN = /(https?:\/\/|\bwww\.|\[\/?(url|link)\b|<\s*a\b|href\s*=)/i

// Characters that show as nothing, or turn the text after them around.
const HIDDEN_PATTERN = /[\p{Cc}\u200E\u200F\u202A-\u202E\u2066-\u2069]/gu

export const oneLine = (value) => value.replace(/\s+/g, ' ').replace(HIDDEN_PATTERN, '').trim()
// Quotes, brackets and separators would garble the Reply-To header of the email.
export const cleanName = (value) => oneLine(value.replace(/[<>",;]/g, ''))
// Counted in characters: an emoji is one, not two.
export const lengthOf = (value) => [...value].length
export const hasLink = (value) => LINK_PATTERN.test(value)
export const isEmail = (value) => value.length >= MIN_EMAIL_LENGTH && value.length <= MAX_LENGTH.email && EMAIL_PATTERN.test(value)

// Whether the forms send by themselves: only once the spam check's site key is set.
// Without it they open the visitor's own mail app.
export function delivery(siteKey) {
  const key = (siteKey ?? '').trim()
  return key ? { endpoint: CONTACT_ENDPOINT, checkKey: key } : { endpoint: '', checkKey: '' }
}
