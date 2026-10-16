import { Link } from 'react-router-dom'
import { ArrowRight, Mail, Phone } from 'lucide-react'
import { Page, Reveal } from '../components/Motion.jsx'
import PageHero from '../components/PageHero.jsx'
import Accordion from '../components/Accordion.jsx'
import { brand, faqs, fees } from '../data/site.js'
import './pages.css'

export default function Faq() {
  return (
    <Page>
      <PageHero
        eyebrow="FAQ"
        title="Questions, answered."
        highlight={[1]}
        lede="Move-in, leases, access, payments and fees. If you don't see your question here, our managers are a phone call away."
      />
      <section className="section">
        <div className="wrap faq-page">
          <Accordion items={faqs} />
          <aside className="faq-side">
            <Reveal className="faq-help dark">
              <h2 className="h-sm">Still unsure?</h2>
              <p className="muted">Talk to a storage expert. We'll help you pick a size and a location.</p>
              <a href={brand.phoneHref} className="btn">
                <Phone size={18} /> {brand.phone}
              </a>
              <a href={`mailto:${brand.email}`} className="faq-mail">
                <Mail size={16} /> {brand.email}
              </a>
            </Reveal>
            <Reveal className="faq-fees" delay={0.1}>
              <h3>Good to know before move-in</h3>
              <ul className="check-list">
                {fees.map((f) => (
                  <li key={f} className="fine">
                    {f}
                  </li>
                ))}
              </ul>
              <Link to="/size-guide" className="faq-link">
                Open the size guide <ArrowRight size={16} />
              </Link>
            </Reveal>
          </aside>
        </div>
      </section>
    </Page>
  )
}
