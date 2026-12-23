// What each facility actually has: its unit sizes and vehicle spaces, with the lowest web
// rate for each (the rate a person pays renting online, Cubby's web_rate; it can differ
// from the walk-in rate by cents or more, e.g. $64.50 online for a $64 walk-in rate). A
// snapshot read from Cubby on the date below, used for "from $79 a month" on the pages
// until the site shows Cubby's live prices (PUBLIC_CUBBY_KEY). To refresh it, read the
// sizes and web rates again and change the date.
//
// No availability is kept here: a size on this list is a size the facility has, not a
// promise that one is free today. One-off sizes (a single odd unit) are left out.
//
//   units    enclosed storage units      u(width, depth, from, ...tags)
//   garages  large drive-up units that take an RV, boat or work truck
//   spaces   vehicle parking, by length  p(length, from, { widths, covered, tags })
//   garagesAsParking  true to list the facility's garages under RV, boat and vehicle
//            parking too, not only under storage units (Escondido's 15x40s, 12/17/2026;
//            Valley Center's 12x25, 12x35 and 12x50, Neil, 12/23/2026).
//   leads    'parking' at a facility that is mainly vehicle parking, so its page shows
//            parking first. Left out, the page shows storage units first.
//
// Tags on a unit:
//   drive-up        every unit of this size is drive-up      some-drive-up  some are
//   climate         every unit is climate controlled         some-climate   some are
//   upstairs        every unit is upstairs                   some-upstairs  some are
//   power           power in the unit
//   pull-through    a door at both ends
// On a space: `covered` is the lowest rate for a covered space of that length, when the
// facility has them; tags are pull-through (every space) or some-pull-through.
export const asOf = '2026-12-11'

const u = (w, d, from, ...tags) => ({ w, d, from, tags })
const p = (d, from, { widths = [12], covered = null, tags = [] } = {}) => ({ d, from, widths, covered, tags })

export const inventory = {
  escondido: {
    garagesAsParking: true,
    units: [
      u(5, 5, 79, 'climate'),
      u(5, 10, 119, 'climate'),
      u(10, 10, 179, 'climate'),
      u(10, 15, 199, 'climate', 'some-drive-up'),
      u(10, 20, 349, 'some-drive-up', 'some-climate'),
      u(10, 25, 399, 'drive-up'),
    ],
    garages: [u(15, 40, 1100, 'drive-up'), u(15, 44, 1200, 'drive-up', 'power'), u(15, 45, 1200, 'drive-up', 'power')],
    spaces: [
      p(15, 159),
      p(17, 164),
      p(20, 169, { widths: [10, 12] }),
      p(22, 174),
      p(25, 189, { widths: [10, 12] }),
      p(28, 214.5),
      p(30, 239.5, { widths: [10, 12, 13] }),
      p(32, 244.5),
      p(35, 269.5, { widths: [10, 12, 13] }),
      p(38, 289.5),
      p(40, 309.5),
      p(42, 367.5),
      p(45, 369.5),
      p(50, 379),
    ],
  },
  'valley-center': {
    garagesAsParking: true,
    units: [
      u(5, 5, 54, 'some-upstairs'),
      u(5, 10, 64.5, 'some-upstairs'),
      u(8, 10, 89.5, 'upstairs'),
      u(9, 10, 109.5, 'some-upstairs'),
      u(10, 10, 101.5, 'some-drive-up', 'some-upstairs'),
      u(10, 12, 139.5),
      u(10, 15, 179.5, 'drive-up'),
      u(10, 20, 239, 'drive-up'),
    ],
    garages: [u(12, 25, 499.5, 'drive-up'), u(12, 35, 529, 'drive-up'), u(12, 50, 799, 'drive-up', 'pull-through')],
    spaces: [],
  },
  temecula: {
    leads: 'parking',
    units: [u(8, 10, 124, 'drive-up'), u(8, 12, 144, 'drive-up'), u(8, 16, 179, 'drive-up'), u(8, 20, 199, 'drive-up'), u(8, 40, 289, 'drive-up')],
    garages: [],
    spaces: [
      p(15, 69, { widths: [10, 11] }),
      p(18, 84, { widths: [10, 11] }),
      p(20, 89, { widths: [10, 11] }),
      p(25, 119, { widths: [10, 11] }),
      p(28, 144, { widths: [11] }),
      p(30, 139, { widths: [10, 11], tags: ['some-pull-through'] }),
      p(35, 144, { widths: [10, 11, 12], covered: 229 }),
      p(40, 154, { widths: [10, 11, 12], covered: 289, tags: ['some-pull-through'] }),
      p(45, 179, { widths: [11] }),
      p(50, 319, { covered: 319 }),
    ],
  },
  murrieta: {
    leads: 'parking',
    units: [],
    garages: [],
    spaces: [
      p(20, 134, { widths: [10, 12] }),
      p(24, 144, { widths: [10] }),
      p(30, 184, { widths: [10, 12] }),
      p(33, 204, { tags: ['pull-through'] }),
      p(35, 189, { widths: [10] }),
      p(36, 219, { widths: [13] }),
      p(45, 200, { widths: [12, 14] }),
      p(50, 279, { tags: ['pull-through'] }),
    ],
  },
  fairfield: {
    leads: 'parking',
    units: [u(8, 10, 114, 'drive-up'), u(8, 20, 169, 'drive-up')],
    garages: [],
    spaces: [p(22, 119), p(26, 84), p(32, 114), p(48, 139)],
  },
}
