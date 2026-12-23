// Cubby's own name for a special ("First 3 Months 60% Off New Tenants Only") with the discount
// taken out to lead: { off: '60% OFF', parts: ['First 3 Months', 'New Tenants Only'] }. Every
// other word of the name stays. A name that does not carry its own percent, or has something in
// front of it that changes what it promises ("Up to 60% Off"), is left whole: { off: '', parts: [name] }.
//   special  { name, percent } from src/lib/cubbyUnits.js
const LENGTH = /^(the )?first (\d+ )?months?$/i

export function offerParts({ name, percent }) {
  const found = /(?<![\d.])(\d+(?:\.\d+)?)\s*% off\b/i.exec(name)
  if (!found || Number(found[1]) !== percent) return { off: '', parts: [name] }
  const tidy = (words) => words.replace(/^[\s,:-]+|[\s,:-]+$/g, '')
  const before = tidy(name.slice(0, found.index))
  const after = tidy(name.slice(found.index + found[0].length))
  if (before && !LENGTH.test(before)) return { off: '', parts: [name] }
  return { off: `${percent}% OFF`, parts: [before, after].filter(Boolean) }
}
