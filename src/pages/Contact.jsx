import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, Mail, MapPin, Phone } from 'lucide-react'
import { Page, Reveal, ease } from '../components/Motion.jsx'
import PageHero from '../components/PageHero.jsx'
import { brand, locations } from '../data/site.js'
import './pages.css'
import './contact.css'

// No backend yet: the form composes an email in the visitor's mail app.
export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', location: '', message: '' })
  const [sent, setSent] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const subject = `Website enquiry${form.location ? ` · ${form.location}` : ''}`
    const body = [
      `Name: ${form.name}`,
      `Email: ${form.email}`,
      `Phone: ${form.phone}`,
      `Location: ${form.location || 'Any'}`,
      '',
      form.message,
    ].join('\n')
    window.location.href = `mailto:${brand.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    setSent(true)
  }

  return (
    <Page>
      <PageHero
        eyebrow="Contact"
        title="Talk to a storage expert."
        highlight={[3, 4]}
        lede="Ask a question, get advice on sizes, or give us feedback. Fill out the form or call the location nearest you."
      />
      <section className="section">
        <div className="wrap contact-grid">
          <Reveal className="contact-form-card">
            <AnimatePresence mode="wait">
              {sent ? (
                <motion.div
                  key="ok"
                  className="contact-ok"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, ease }}
                >
                  <span className="ok-ico">
                    <Check size={28} />
                  </span>
                  <h2 className="h-sm">Your email is ready to send</h2>
                  <p className="muted">
                    We opened your mail app with the message filled in. If nothing opened, email us at{' '}
                    <a href={`mailto:${brand.email}`}>{brand.email}</a> or call {brand.phone}.
                  </p>
                  <button className="btn dark-btn" onClick={() => setSent(false)}>
                    Back to the form
                  </button>
                </motion.div>
              ) : (
                <motion.form key="form" onSubmit={submit} className="contact-form" exit={{ opacity: 0, y: -10 }}>
                  <div className="field-row">
                    <label className="field">
                      <span>Name</span>
                      <input required value={form.name} onChange={set('name')} autoComplete="name" />
                    </label>
                    <label className="field">
                      <span>Phone</span>
                      <input value={form.phone} onChange={set('phone')} type="tel" autoComplete="tel" />
                    </label>
                  </div>
                  <label className="field">
                    <span>Email</span>
                    <input required value={form.email} onChange={set('email')} type="email" autoComplete="email" />
                  </label>
                  <label className="field">
                    <span>Location</span>
                    <select value={form.location} onChange={set('location')}>
                      <option value="">Any location</option>
                      {locations.map((l) => (
                        <option key={l.slug} value={l.city}>
                          {l.city}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>How can we help?</span>
                    <textarea required rows={5} value={form.message} onChange={set('message')} />
                  </label>
                  <button type="submit" className="btn">
                    Send message <ArrowRight size={18} />
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </Reveal>

          <div className="contact-side">
            <Reveal className="contact-corp dark">
              <span className="eyebrow">Corporate office</span>
              <a href={brand.phoneHref}>
                <Phone size={18} /> {brand.phone}
              </a>
              <a href={`mailto:${brand.email}`}>
                <Mail size={18} /> {brand.email}
              </a>
            </Reveal>
            {locations.map((l, i) => (
              <Reveal key={l.slug} delay={i * 0.05} className="contact-loc">
                <div>
                  <strong>{l.city}</strong>
                  <span>
                    <MapPin size={13} /> {l.address}, {l.cityLine}
                  </span>
                </div>
                <a href={`tel:${l.phone.replace(/\D/g, '')}`} className="pill">
                  <Phone size={14} /> {l.phone}
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </Page>
  )
}
