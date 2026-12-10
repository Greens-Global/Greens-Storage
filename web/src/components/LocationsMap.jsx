import { cx } from '../lib/ui.js'

// How the map takes its size from what is around it. Height, minimum height and corners
// change together, so they are picked as one set and never fight each other.
const FITS = {
  // Fills the height of its parent.
  fill: 'h-full min-h-[420px] rounded-card',
  // Grows to fill a flex parent (home page, beside the list of locations).
  flex: 'h-auto min-h-[420px] flex-1 rounded-card',
  // Inside a bordered card that already sets the height and the rounded corners.
  card: 'h-full min-h-0 rounded-none',
}

// Mount point for the Leaflet map (src/scripts/map.js finds it by data-map). The pins
// come from window.GS.locations; the pin and Leaflet styles are in
// src/styles/locations-map.css, which map.js loads together with Leaflet.
//   fit  'fill' (default) | 'flex' | 'card'
export default function LocationsMap({ fit = 'fill' }) {
  return (
    <div
      className={cx('gs-map isolate z-0 w-full overflow-hidden bg-paper-2', FITS[fit])}
      data-map=""
      role="region"
      aria-label="Map of Greens Storage facilities"
    ></div>
  )
}
