// Unit sizes shown in the size guide. Only w and d (feet) are required: tier,
// comparison, what fits and the stats are worked out in src/lib/units.js. The copy and
// lists below are hand-written and replace the generated text for that size.
//
//   parking  true for an open vehicle space instead of an enclosed unit
export const sizes = [
  {
    w: 5,
    d: 5,
    copy: 'About the size of a walk-in closet. Good for boxes, seasonal things and small furniture.',
    fits: ['Small furniture or appliances', 'Office supplies & tax files', 'Garden tools & camping gear', 'Seasonal decor & offseason clothing'],
  },
  {
    w: 5,
    d: 10,
    copy: 'About the size of a large shed, with room for a bedroom set and seasonal gear.',
    fits: ['Bed sets, dressers & side tables', 'Lawn mowers & snowboards', 'Art & musical instruments', 'Business files & inventory'],
  },
  {
    w: 10,
    d: 10,
    copy: 'About half a standard garage. It takes the contents of a one-bedroom home.',
    fits: ['Sofas, tables & mattress sets', 'Electronics & instruments', 'Bicycles, skis & garden tools', 'Office furniture'],
  },
  {
    w: 10,
    d: 15,
    copy: 'About the size of a large bedroom. It takes the contents of a two-bedroom home, appliances included.',
    fits: ['Large household items', 'Washers, dryers & refrigerators', 'Outdoor gear', 'Business inventory & furnishings'],
  },
  {
    w: 10,
    d: 20,
    copy: 'About the size of a one-car garage. It takes the contents of a three to four-bedroom home, for a move, a sale or a renovation.',
    fits: ['Sectionals & dining sets', 'Pianos & televisions', 'Grills, bikes & small boats', 'Major appliances'],
  },
  {
    w: 10,
    d: 30,
    copy: 'About the size of a large garage. It takes the contents of a four to five-bedroom home and the things that will not go in a box.',
    fits: ['Oversized furniture', 'Major appliances', 'Small boats & canoes', 'Pallets of business inventory'],
  },
  {
    w: 12,
    d: 35,
    compare: 'A long enclosed garage',
    holds: 'A large home, business stock or a vehicle',
    copy: 'An enclosed garage with a roll-up door, 35 ft deep. It takes the contents of a large house or a business, or a vehicle. Ask the office for the door height before bringing a tall one.',
    fits: ['A whole house of furniture', 'Cars, boats & trailers', 'Contractor tools & materials', 'Pallets of business stock'],
  },
  // Vehicle space: drawn as an open, gated parking bay instead of a container.
  { w: 12, d: 40, parking: true },
]
