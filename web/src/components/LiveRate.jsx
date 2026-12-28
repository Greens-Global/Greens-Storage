// One "from" price in a card or a table. On a site with a Cubby key the page is printed with
// no price: src/scripts/live-prices.js puts today's lowest rent in, "Full right now" when
// Cubby has none open to rent, and leaves the fallback when Cubby does not answer. Without a
// key it is the saved rate.
//   live      the site has a Cubby key
//   slugs     the facilities the rate is the lowest of
//   kind      which rate: a key of `rates` in src/lib/liveFigures.js
//   text      the words around the live rate, "From {} a month"
//   fallback  what stands there without a price
//   saved     what a site without a Cubby key shows
export default function LiveRate({ live, slugs, kind, text = '{}', fallback, saved }) {
  if (!live) return saved
  return (
    <span className="live-slot" data-live-rate={kind} data-live-slugs={slugs.join(' ')} data-live-text={text}>
      {fallback}
    </span>
  )
}
