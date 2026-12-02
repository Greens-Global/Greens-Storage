// Unit sizes shown in the size guide. Only w and d (feet) are required: tier,
// comparison, what fits and the stats are worked out in src/lib/units.js. The copy and
// lists below are hand-written and replace the generated text for that size.
//
//   parking  true for an open vehicle space instead of an enclosed unit
export const sizes = [
  {
    w: 5,
    d: 5,
    copy: 'Compact yet powerful. Comparable to a walk-in closet and ideal for household clutter, seasonal items and small furniture.',
    fits: ['Small furniture or appliances', 'Office supplies & tax files', 'Garden tools & camping gear', 'Seasonal decor & offseason clothing'],
  },
  {
    w: 5,
    d: 10,
    copy: 'Our most versatile size. Comparable to a large shed, with room for a bedroom set and seasonal gear.',
    fits: ['Bed sets, dressers & side tables', 'Lawn mowers & snowboards', 'Art & musical instruments', 'Business files & inventory'],
  },
  {
    w: 10,
    d: 10,
    copy: 'Not too big, not too small. About half a standard garage, it easily takes the belongings of a one-bedroom home.',
    fits: ['Sofas, tables & mattress sets', 'Electronics & instruments', 'Bicycles, skis & garden tools', 'Office furniture'],
  },
  {
    w: 10,
    d: 15,
    copy: 'Roughly a spacious bedroom, sized for the contents of a two-bedroom home with appliances.',
    fits: ['Large household items', 'Washers, dryers & refrigerators', 'Outdoor gear', 'Business inventory & furnishings'],
  },
  {
    w: 10,
    d: 20,
    copy: 'Built for big transitions: between homes, staging a sale or a major renovation. Holds a three or four-bedroom house.',
    fits: ['Sectionals & dining sets', 'Pianos & televisions', 'Grills, bikes & small boats', 'Major appliances'],
  },
  {
    w: 10,
    d: 30,
    copy: 'Similar to a large garage. Room for a four or five-bedroom house and the hard-to-box things.',
    fits: ['Oversized furniture', 'Major appliances', 'Small boats & canoes', 'Pallets of business inventory'],
  },
  // Vehicle space: drawn as an open, gated parking bay instead of a container.
  { w: 12, d: 40, parking: true },
]
