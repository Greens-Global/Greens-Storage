import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Mail, Phone } from 'lucide-react'
import Logo from './Logo.jsx'
import { Magnetic } from './Motion.jsx'
import { brand, fees, locations, storageTypes } from '../data/site.js'
import './footer.css'

export default function Footer() {
  return (
    <footer className="site-footer dark">
      <div className="wrap">
        <div className="foot-cta">
          <h2 className="h-lg">
            Need space?
            <br />
            <span className="accent">Let's open a door.</span>
          </h2>
          <div className="foot-cta-actions">
            <Magnetic>
              <Link to="/locations" className="btn">
                Find a unit <ArrowRight size={18} />
              </Link>
            </Magnetic>
            <a href={brand.phoneHref} className="btn ghost">
              <Phone size={18} /> {brand.phone}
            </a>
          </div>
        </div>

        <div className="foot-cols">
          <div className="foot-brand">
            <Logo className="foot-logo" />
            <p>
              The storage arm of Greens Global, a family-owned Southern California company operating since{' '}
              {brand.parentSince}.
            </p>
            <a href={`mailto:${brand.email}`} className="foot-mail">
              <Mail size={16} /> {brand.email}
            </a>
          </div>
          <div>
            <h4>Locations</h4>
            <ul>
              {locations.map((l) => (
                <li key={l.slug}>
                  <Link to={`/locations/${l.slug}`}>{l.city}</Link>
                  <a href={`tel:${l.phone.replace(/\D/g, '')}`} className="foot-phone">
                    {l.phone}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>Storage</h4>
            <ul>
              {storageTypes.map((t) => (
                <li key={t.slug}>
                  <Link to={`/storage-types/${t.slug}`}>{t.name}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>Resources</h4>
            <ul>
              <li><Link to="/size-guide">Size guide</Link></li>
              <li><Link to="/faq">FAQ</Link></li>
              <li><Link to="/about">About us</Link></li>
              <li><Link to="/contact">Contact</Link></li>
              <li>
                <a href={brand.payUrl} target="_blank" rel="noreferrer">
                  Pay bill online <ArrowUpRight size={14} />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <ul className="foot-fees">
          {fees.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </div>

      <div className="wrap foot-legal">
        <span>© {new Date().getFullYear()} Greens Storage. All rights reserved.</span>
        <span>Unit sizes are approximate. Inspect your unit before renting.</span>
      </div>
    </footer>
  )
}
