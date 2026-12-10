import { joinList } from '../../lib/site.js'
import { button, cx, section, wrap } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Icon from '../Icon.jsx'

// Where the yard is: the address, how to find it and the towns it serves on the left; a
// map on the right. The map is Google's, so it is only fetched when the visitor asks for
// it (src/scripts/yard.js): until then the page makes no request to Google.
//   types          the storage types this yard offers
//   mapUrl         address of the embedded Google map
//   directionsUrl  Google Maps directions to the yard
export default function WhereSection({ location: l, fullAddress, types, mapUrl, directionsUrl }) {
  return (
    <section className={cx(section, 'bg-white')} id="map">
      <div className={cx(wrap, 'grid grid-cols-2 gap-[clamp(28px,4vw,56px)] max-[960px]:grid-cols-[1fr]')}>
        <div className="grid content-start justify-items-start gap-3">
          <h2 className="text-h-md">Getting here</h2>
          <p className="font-semibold">{fullAddress}</p>
          <p className="max-w-[52ch] text-slate">
            {l.directions}
            {l.note ? ` ${l.note}` : ''}
          </p>
          <p className="max-w-[52ch] text-slate">Serving {joinList(l.serves)}.</p>
          <Button href={directionsUrl} variant="dark" size="sm" target="_blank" rel="noreferrer" className="mt-1">
            <Icon name="navigation" size={16} /> Get directions
          </Button>
          {types.length > 0 && (
            <p className="mt-3 text-[15px]">
              <span className="text-slate">Storage types here: </span>
              {types.map((type, i) => (
                <span key={type.slug}>
                  {i > 0 && ', '}
                  <a href={type.url} className="font-semibold text-lime-deep underline-offset-4 hover:underline">
                    {type.name}
                  </a>
                </span>
              ))}
            </p>
          )}
        </div>
        <div className="relative min-h-[300px] overflow-hidden rounded-3xl border border-line bg-paper-2" data-map-frame="" data-map-src={mapUrl} data-map-title={`Map of Greens Storage ${l.city}`}>
          <div className="grid-lines absolute inset-0 opacity-60" aria-hidden="true"></div>
          <div className="relative grid h-full min-h-[300px] place-content-center justify-items-center gap-3 p-6 text-center">
            <Icon name="map-pin" size={28} className="text-lime-deep" />
            <p className="max-w-[30ch] font-semibold">{fullAddress}</p>
            <button type="button" className={button({ variant: 'ghost', size: 'sm' })} data-map-load="">
              Show the map
            </button>
            <p className="max-w-[34ch] text-[13px] text-slate">The map is loaded from Google when you ask for it.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
