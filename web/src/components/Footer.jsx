import { tel } from '../lib/site.js'
import { wrap } from '../lib/ui.js'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'

const COLUMN_HEADING = 'mb-3 text-[15px] font-bold text-white'
const LIST = 'grid gap-2'
const ROW = 'flex justify-between gap-3'
// On a phone every link is a full 44px tap target.
const LINK = 'inline-flex items-center gap-1 text-[14.5px] text-white transition-colors duration-[250ms] hover:text-lime max-[760px]:min-h-11'
const SMALL_LINK = 'underline-offset-4 hover:text-white hover:underline max-[760px]:inline-flex max-[760px]:min-h-11 max-[760px]:items-center'

// Compact footer: four short link columns and the fine print in one block. Every page
// ends with it, so it stays tight. Solid black, so a page ends with some weight (Neil,
// 12/23/2026): white and white-gray words, the logo's word in white, no gradient.
//   legal  the legal and policy pages (src/data/legal.js), linked from the fine print
export default function Footer({ brand, locations, storageTypes, fees, legal = [], year }) {
  return (
    <footer id="site-footer" className="site-footer relative overflow-hidden bg-ink text-white [--logo-word:#fff] [&_:focus-visible]:outline-lime">
      <div className={wrap}>
        <div className="grid grid-cols-[1.2fr_1.1fr_1.3fr_0.8fr] gap-8 pb-6 pt-[clamp(32px,3.4vw,48px)] max-[900px]:grid-cols-2 max-[520px]:grid-cols-1">
          <div className="max-[900px]:col-span-full">
            <Logo again className="mb-3.5 inline h-11 w-auto align-baseline" />
            <p className="mb-3 text-[14px] text-white/70">
              Storage units and parking for RVs, boats and vehicles at five facilities in California.
            </p>
            <a href={`mailto:${brand.email}`} className="inline-flex items-center gap-2 text-[14.5px] font-semibold max-[760px]:min-h-11 [&_svg]:text-lime">
              <Icon name="mail" size={16} /> {brand.email}
            </a>
          </div>
          <div>
            <h2 className={COLUMN_HEADING}>Locations</h2>
            <ul className={LIST}>
              {locations.map((l) => (
                <li className={ROW} key={l.slug}>
                  <a href={l.url} className={LINK}>
                    {l.city}
                  </a>
                  <a
                    href={tel(l.phone)}
                    aria-label={`Call Greens Storage ${l.city} at ${l.phone}`}
                    className="inline-flex items-center text-[13.5px] text-white/70 transition-colors duration-[250ms] hover:text-lime max-[760px]:min-h-11"
                  >
                    {l.phone}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className={COLUMN_HEADING}>Storage</h2>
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
            <h2 className={COLUMN_HEADING}>Resources</h2>
            <ul className={LIST}>
              <li className={ROW}><a href="/size-guide/" className={LINK}>Size guide</a></li>
              <li className={ROW}><a href="/faq/" className={LINK}>FAQ</a></li>
              <li className={ROW}><a href="/about/" className={LINK}>About us</a></li>
              <li className={ROW}><a href="/contact/" className={LINK}>Contact</a></li>
              <li className={ROW}>
                <a href={brand.payPath} className={LINK}>
                  Pay bill online
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Fine print: the fees and the note on unit sizes as one paragraph, then the legal
            links on the left and the copyright on the right. On a phone the links
            are in two even columns, the copyright on a line of its own under them. */}
        <div className="grid gap-3 border-t border-white/20 pb-5 pt-4 text-[12.5px] text-white/70">
          <p>{[...fees, 'Unit sizes are approximate. Inspect your unit before renting.'].join(' ')}</p>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 max-[760px]:grid max-[760px]:grid-cols-2 max-[760px]:items-center max-[760px]:gap-x-4 max-[760px]:gap-y-0">
            {legal.length > 0 && (
              <nav aria-label="Legal" className="max-[760px]:contents">
                <ul className="flex flex-wrap gap-x-4 gap-y-0.5 max-[760px]:contents">
                  {legal.map((page) => (
                    <li key={page.slug}>
                      <a href={`/${page.slug}/`} className={SMALL_LINK}>
                        {page.title}
                      </a>
                    </li>
                  ))}
                  {/* The opt-out link California asks for on every page, with the state's own icon beside it. */}
                  <li>
                    <a href="/privacy-policy/#privacy-choices" className={SMALL_LINK}>
                      Your Privacy Choices
                      <img src="/img/privacy-options.svg" alt="" width="26" height="12" className="ml-1.5 inline-block" />
                    </a>
                  </li>
                </ul>
              </nav>
            )}
            {/* data-year: src/scripts/app.js sets it to the current year, so it never trails the build. */}
            <span className="ml-auto max-[760px]:col-span-2 max-[760px]:ml-0 max-[760px]:pt-2">
              © <span data-year="">{year}</span> Greens Storage. All rights reserved.
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
