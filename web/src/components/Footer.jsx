import { tel } from '../lib/site.js'
import { wrap } from '../lib/ui.js'
import Button from './Button.jsx'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'

const COLUMN_HEADING = 'mb-3.5 text-[12px] uppercase tracking-[0.16em] text-lime-deep'
const LIST = 'grid gap-2'
const ROW = 'flex justify-between gap-3'
// On a phone every link is a full 44px tap target.
const LINK = 'inline-flex items-center gap-1 text-[14.5px] text-ink transition-colors duration-[250ms] hover:text-lime-deep max-[760px]:min-h-11'
const SMALL_LINK = 'underline-offset-4 hover:text-ink hover:underline max-[760px]:inline-flex max-[760px]:min-h-11 max-[760px]:items-center'

// Compact footer: a dark call-to-action band, four short link columns, and the fine
// print in one block. Every page ends with it, so it stays tight.
//   legal  the legal and policy pages (src/data/legal.js), linked from the fine print
export default function Footer({ brand, locations, storageTypes, fees, legal = [], year }) {
  return (
    <footer id="site-footer" className="site-footer relative overflow-hidden border-t border-line bg-white pt-[clamp(24px,2.6vw,36px)]">
      <div className={wrap}>
        {/* One compact dark band, not a poster-sized heading: the ask, and the two ways to act on it. */}
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-3xl bg-ink px-[clamp(22px,2.8vw,40px)] py-[clamp(20px,2.2vw,28px)] text-white max-[520px]:p-5">
          <h2 className="text-[clamp(22px,2.2vw,32px)]">
            Need space? <span className="text-lime">Let&apos;s open a door.</span>
          </h2>
          <div className="flex flex-wrap gap-2.5">
            <Button href="/locations/" magnetic>
              Find a unit <Icon name="arrow-right" size={18} />
            </Button>
            <Button href={brand.phoneHref} variant="ghost">
              <Icon name="phone" size={18} /> {brand.phone}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-[1.2fr_1.1fr_1.3fr_0.8fr] gap-8 pb-6 pt-9 max-[900px]:grid-cols-2 max-[520px]:grid-cols-1">
          <div className="max-[900px]:col-span-full">
            <Logo again className="mb-3.5 inline h-11 w-auto align-baseline" />
            <p className="mb-3 max-w-[34ch] text-[14px] text-slate">
              The storage arm of Greens Global, a family-owned Southern California company operating since {brand.parentSince}.
            </p>
            <a href={`mailto:${brand.email}`} className="inline-flex items-center gap-2 text-[14.5px] font-semibold max-[760px]:min-h-11 [&_svg]:text-lime-deep">
              <Icon name="mail" size={16} /> {brand.email}
            </a>
          </div>
          <div>
            {/* h3, not h4: the last heading before these is the h2 above. */}
            <h3 className={COLUMN_HEADING}>Locations</h3>
            <ul className={LIST}>
              {locations.map((l) => (
                <li className={ROW} key={l.slug}>
                  <a href={l.url} className={LINK}>
                    {l.city}
                  </a>
                  <a
                    href={tel(l.phone)}
                    aria-label={`Call Greens Storage ${l.city} at ${l.phone}`}
                    className="inline-flex items-center text-[13.5px] text-slate transition-colors duration-[250ms] hover:text-lime-deep max-[760px]:min-h-11"
                  >
                    {l.phone}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className={COLUMN_HEADING}>Storage</h3>
            <ul className={LIST}>
              {storageTypes.map((t) => (
                <li className={ROW} key={t.slug}>
                  <a href={t.url} className={LINK}>
                    {t.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className={COLUMN_HEADING}>Resources</h3>
            <ul className={LIST}>
              <li className={ROW}><a href="/size-guide/" className={LINK}>Size guide</a></li>
              <li className={ROW}><a href="/faq/" className={LINK}>FAQ</a></li>
              <li className={ROW}><a href="/about/" className={LINK}>About us</a></li>
              <li className={ROW}><a href="/contact/" className={LINK}>Contact</a></li>
              <li className={ROW}>
                <a href={brand.payUrl} target="_blank" rel="noreferrer" className={LINK}>
                  Pay bill online <Icon name="arrow-up-right" size={14} />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Fine print in one block: the fees on a line, then the legal line. */}
        <div className="grid gap-2 border-t border-line pb-5 pt-4 text-[12.5px] text-slate">
          {/* One line with dots between on wide screens; on phones each fee is its own line, no dots. */}
          <ul className="flex flex-wrap gap-y-0.5 max-[760px]:flex-col">
            {fees.map((fee) => (
              <li className="not-last:after:mx-2.5 not-last:after:content-['·'] max-[760px]:after:hidden" key={fee}>
                {fee}
              </li>
            ))}
          </ul>
          {legal.length > 0 && (
            <nav aria-label="Legal">
              <ul className="flex flex-wrap gap-x-4 gap-y-0.5">
                {legal.map((page) => (
                  <li key={page.slug}>
                    <a href={`/${page.slug}/`} className={SMALL_LINK}>
                      {page.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
            <span>© {year} Greens Storage. All rights reserved.</span>
            <span>Unit sizes are approximate. Inspect your unit before renting.</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
