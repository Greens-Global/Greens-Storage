// Cubby's own name for a special in the pieces a phone lays out with the discount leading:
// "First 3 Months 60% Off New Tenants Only" → ['First 3 Months', '60% Off', 'New Tenants Only'].
// The words and their order stay Cubby's (a computer shows them as one line); only the style
// sheet moves the discount. A name that does not carry its own percent, or has something in
// front of it that changes what it promises ("Up to 60% Off"), is one piece.
//   special  { name, percent } from src/lib/cubbyUnits.js
//   returns  [{ text, off }]   off: true on the discount
const LENGTH = /^(the )?first (\d+ )?months?$/i

export function offerPieces({ name, percent }) {
  const whole = [{ text: name, off: false }]
  const found = /(?<![\d.])(\d+(?:\.\d+)?)\s*% off\b/i.exec(name)
  if (!found || Number(found[1]) !== percent) return whole
  const before = name.slice(0, found.index).trim()
  const after = name.slice(found.index + found[0].length).trim()
  if ((before && !LENGTH.test(before)) || /^[^\w(]/.test(after)) return whole
  return [
    { text: before, off: false },
    { text: found[0], off: true },
    { text: after, off: false },
  ].filter((piece) => piece.text)
}

// The pieces as text nodes, a space between them: nothing Cubby sends is read as markup.
export function offerNodes(special) {
  return offerPieces(special).flatMap(({ text, off }, i) => {
    const span = Object.assign(document.createElement('span'), { className: off ? 'offer-off' : '', textContent: text })
    return i ? [' ', span] : [span]
  })
}
