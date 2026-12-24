// The storage facilities, in the order they are listed on the site.
//
// To add a facility, copy an entry and change it. Only slug, city, cityLine, address,
// phone and coords are required; everything else has a sensible default
// (src/lib/site.js), and every count or "California" in the page copy is worked out
// from this list. Sizes and prices are in inventory.js, under the same slug.
//
//   slug       last part of the page address: /facility/greens-storage-<slug>
//   cityLine   "City, ST 12345": the state and ZIP are read from it
//   email      the store office's own mailbox, for the Email link on the contact page
//   headline   what the facility is, for the page title and search results
//   intro      one sentence on what is here, under the facility's name
//   directions how to find it. Only what can be checked on a map
//   note       a short extra line, e.g. the name the facility used to trade under
//   office     office hours as [days, hours] pairs (default: Mon – Sat 8:30 – 5:30)
//   access     gate hours (default: daily 6 AM – 10 PM)
//   accessExtra  a line under the gate hours, e.g. a paid add-on for longer access
//   area       the part of the state, for the map's area buttons (default: the region)
//   amenities  what the facility has, in four groups: access, security, vehicles, services.
//              Use the same words for the same thing at every facility
//   types      slugs from storageTypes.js that this facility offers
//   heroRank   order of the photo tiles on the home page; the lowest gets the big tile
//   photos     file names in src/assets/photos; the first is the main photo
//   hero       photo for the home page tile, when it should differ from the first photo
//   cubbyFacility  only if Cubby's ID is not "greens-storage-<slug>"
//
// Leave these out until there is something real to show; the page skips them when empty:
//   manager    { name, role, since, photo, note }   the person who runs the facility
//
// Google ratings and quoted reviews are not entered here: they are in src/data/reviews.js.
export const locations = [
  {
    slug: 'escondido',
    city: 'Escondido',
    region: 'San Diego County',
    area: 'Southern California',
    headline: 'Self-Storage, RV and Boat Storage in Escondido',
    intro: 'Climate-controlled units from closet size up, drive-up units, enclosed RV garages and parking for vehicles up to 50 feet.',
    address: '25260 N. Centre City Parkway',
    cityLine: 'Escondido, CA 92026',
    phone: '(760) 993-5550',
    email: 'gm04@greensstorage.com',
    coords: [33.178, -117.098],
    serves: ['Escondido', 'San Marcos', 'Vista', 'Valley Center'],
    accessExtra: '24-Hour Access available, subject to background check and additional fee.',
    directions: 'On North Centre City Parkway at Jesmond Dene Road, beside I-15 on the north side of Escondido.',
    amenities: {
      access: ['Your own gate code', '24-Hour Access, subject to background check and additional fee', 'Drive-up units', 'Online payments', 'Se habla español'],
      security: ['Video monitoring', 'Unit alarm options', 'On-site management'],
      vehicles: [
        'RV, car and boat parking',
        'Enclosed RV garages, some with power',
        'Air compressor station',
        'Vacuum station',
        'Propane filling station',
        'Water fill station',
        'EV charging',
      ],
      services: ['Climate-controlled units', 'Business center', 'Commercial storage'],
    },
    types: ['rv-boat', 'climate-controlled', 'drive-up', 'commercial'],
    heroRank: 1,
    photos: [
      'escondido.webp',
      'escondido-main.webp',
      'escondido-04.webp',
      'escondido-05.webp',
      'escondido-03.webp',
    ],
  },
  {
    slug: 'valley-center',
    city: 'Valley Center',
    region: 'San Diego County',
    area: 'Southern California',
    headline: 'Self-Storage and Enclosed RV Storage in Valley Center',
    intro: 'Storage units on two floors, drive-up units, and enclosed garages that take an RV or a boat up to 50 feet.',
    address: '28407 Lizard Rocks Road',
    cityLine: 'Valley Center, CA 92082',
    phone: '(760) 749-2000',
    email: 'gm02@greensstorage.com',
    coords: [33.232, -117.035],
    serves: ['Valley Center', 'Escondido', 'Bonsall', 'Pauma Valley', 'San Marcos'],
    directions: 'On Lizard Rocks Road in Valley Center.',
    amenities: {
      access: [
        'Your own gate code',
        'Drive-up units',
        'Interior hallway units',
        'Elevator',
        'ADA accessible units',
        'Online payments',
        'Se habla español',
      ],
      security: ['24-hour video surveillance', 'Alarmed units', 'On-site manager', 'Fire sprinklers and detection'],
      vehicles: ['Enclosed RV units', 'Indoor vehicle storage', '12 ft and 14 ft tall doors', 'Air and water station'],
      services: ['Rental truck', 'Boxes and packing supplies', 'Mailbox services', 'Delivery acceptance', 'Solar powered facility'],
    },
    types: ['drive-up', 'rv-boat', 'commercial'],
    heroRank: 2,
    photos: ['valley-center.webp', 'valley-center-main.webp', 'valley-center-02.webp'],
  },
  {
    slug: 'temecula',
    city: 'Temecula',
    region: 'Riverside County',
    area: 'Southern California',
    headline: 'RV, Boat and Self-Storage in Temecula',
    intro: 'Mostly vehicle parking: open, covered and pull-through spaces from 15 to 50 feet, plus drive-up storage units.',
    address: '47355 Rainbow Canyon Road',
    cityLine: 'Temecula, CA 92592',
    phone: '(951) 693-2343',
    email: 'gm01@greensstorage.com',
    coords: [33.468, -117.125],
    serves: ['Temecula', 'Murrieta'],
    directions: 'On Rainbow Canyon Road in Temecula.',
    amenities: {
      access: ['Your own gate code', 'Drive-up units', 'Online payments', 'Se habla español'],
      security: ['Gated entry', '24-hour video surveillance', 'On-site manager'],
      vehicles: ['RV, car and boat parking', 'Covered spaces', 'Pull-through spaces'],
      services: ['Rental truck', 'Moving supplies'],
    },
    types: ['rv-boat', 'drive-up', 'commercial'],
    heroRank: 4,
    photos: ['temecula-main.webp', 'temecula-01.webp', 'temecula-02.webp'],
    hero: 'temecula.webp',
  },
  {
    slug: 'murrieta',
    city: 'Murrieta',
    region: 'Riverside County',
    area: 'Southern California',
    headline: 'RV, Boat and Vehicle Storage in Murrieta',
    intro: 'A paved vehicle facility: spaces from 20 to 50 feet, with pull-through spaces for longer vehicles.',
    address: '25698 Adams Avenue',
    cityLine: 'Murrieta, CA 92562',
    phone: '(951) 698-8577',
    email: 'gm03@greensstorage.com',
    coords: [33.567, -117.205],
    office: [
      ['Mon – Fri', '8:30 AM – 5:30 PM'],
      ['Saturday', '8:30 AM – 4:00 PM'],
      ['Sunday', 'Closed'],
    ],
    serves: ['Murrieta', 'Wildomar', 'Temecula'],
    directions: 'On Adams Avenue in Murrieta, close to Town Square Park.',
    amenities: {
      access: ['Your own gate code', 'Online payments', 'Se habla español'],
      security: ['Gated entry', '24-hour video surveillance', 'On-site manager'],
      vehicles: ['RV, car and boat parking', 'Paved spaces', 'Pull-through spaces'],
      services: ['Rental truck', 'Moving supplies'],
    },
    types: ['rv-boat'],
    heroRank: 3,
    photos: ['murrieta.webp', 'murrieta-01.webp', 'murrieta-02.webp'],
  },
  {
    slug: 'fairfield',
    city: 'Fairfield',
    region: 'Solano County',
    area: 'Northern California',
    headline: 'RV, Boat and Vehicle Storage in Fairfield',
    intro: 'Outdoor parking for RVs, boats, trailers and cars in spaces up to 48 feet, plus drive-up storage containers.',
    address: '5044 Peabody Road',
    cityLine: 'Fairfield, CA 94533',
    phone: '(707) 378-6500',
    email: 'gm05@greensstorage.com',
    coords: [38.3, -121.97],
    serves: ['Fairfield', 'Vacaville', 'Elmira', 'Travis AFB'],
    directions: 'On Peabody Road, about ten minutes from downtown Vacaville and roughly 3 miles north of Travis Air Force Base.',
    // No office on site for now (12/17/2026): our team answers its phone from the other
    // locations, so its page says "Phone" hours and "our team", never "the office".
    hasOffice: false,
    amenities: {
      access: ['Your own gate code', 'Ground-level access', 'Online payments', 'Se habla español'],
      security: ['Gated entry', '24-hour video surveillance'],
      vehicles: ['RV, car and boat parking'],
      services: ['Storage containers'],
    },
    types: ['rv-boat', 'drive-up'],
    heroRank: 5,
    photos: ['fairfield-main.webp', 'fairfield-02.webp'],
    hero: 'fairfield.webp',
  },
]
