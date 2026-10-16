import { describeUnit } from '../lib/units.js'
import { normalizeLocation, summarize } from '../lib/sites.js'

// Content sourced from the current greensstorage.com (Oct 2026).
// Prices and live availability are not published there; they come from the Cubby
// rental system, so units show "Check availability" until that feed is wired in.

export const brand = {
  name: 'Greens Storage',
  phone: '(949) 546-0570',
  phoneHref: 'tel:+19495460570',
  email: 'info@greensstorage.com',
  payUrl: 'https://greensstorage.cubby.cc',
  founded: 2001,
  parentSince: 1955,
}

export const fees = [
  'Every lease is subject to a one-time $25 administration fee on move-in.',
  'Every customer must maintain active coverage for their unit, including vehicle storage.',
  'All self-storage customers must provide a management-approved lock prior to move-in.',
]

const img = (f) => `/img/facilities/${f}`

// Each location only needs city, address, cityLine, phone and coords (all in Cubby);
// normalizeLocation fills defaults for anything else. heroRank orders the home slideshow
// (sharpest photos first).
export const locations = [
  {
    slug: 'escondido',
    heroRank: 1,
    city: 'Escondido',
    region: 'San Diego County',
    headline: 'Premium RV, Boat & Self Storage in Escondido',
    address: '25260 North Centre City Parkway',
    cityLine: 'Escondido, CA 92026',
    zip: '92026',
    phone: '(760) 993-5550',
    office: [['Mon – Sat', '8:30 AM – 5:30 PM'], ['Sunday', 'Closed']],
    access: 'Daily 6:00 AM – 10:00 PM',
    coords: [33.178, -117.098],
    serves: ['Escondido', 'San Marcos', 'Vista', 'Valley Center'],
    directions: 'At Jesmond Dene Rd and Centre City Pkwy, with CA-78 to the east and I-15 to the west.',
    features: ['24 Hour Access', 'Online Payments', 'Drive-Up Access', 'Climate Control', 'Code Gate Entry', 'RV, Car & Boat Parking', 'Covered Parking', 'Power Access', 'Se Habla Español'],
    services: ['Air compressor station', 'Vacuum station', 'Propane filling station', 'Water fill station', 'EV charging'],
    extras: ['Video monitoring', 'Unit alarm options', 'On-site management', 'Business center', 'Commercial storage'],
    types: ['24-hour-access', 'alarmed-units', 'business-center', 'climate-controlled', 'commercial', 'drive-up', 'rv-boat', 'video-surveillance'],
    hero: '/img/hero/escondido.webp',
    photos: ['/img/hero/escondido.webp', img('escondido-main.webp'), img('escondido-04.webp'), img('escondido-05.webp'), img('escondido-03.webp')],
  },
  {
    slug: 'valley-center',
    heroRank: 2,
    city: 'Valley Center',
    region: 'San Diego County',
    headline: 'Storage Units & RV Storage in Valley Center',
    address: '28407 Lizard Rocks Road',
    cityLine: 'Valley Center, CA 92082',
    zip: '92082',
    phone: '(760) 749-2000',
    office: [['Mon – Sat', '8:30 AM – 5:30 PM'], ['Sunday', 'Closed']],
    access: 'Daily 6:00 AM – 10:00 PM',
    coords: [33.232, -117.035],
    serves: ['Valley Center', 'Escondido', 'Bonsall', 'Pauma Valley', 'San Marcos'],
    directions: 'Every unit is alarmed, every entrance is gated, and cameras monitor the property around the clock.',
    features: ['Drive-Up Access', 'Online Payments', 'RV, Car & Boat Parking', 'Rental Truck', '24 Hr Video Surveillance', 'On-site Manager', 'Elevator', 'Boxes & Packing Supplies', 'Se Habla Español'],
    services: ['Enclosed RV units', 'Indoor vehicle storage', '12 ft and 14 ft tall doors', 'Air and water station', 'Mailbox services', 'Delivery acceptance'],
    extras: ['Alarmed units', 'Interior hallway units', 'Fire sprinklers and detection', 'ADA accessible units', 'Solar powered facility'],
    types: ['alarmed-units', 'commercial', 'drive-up', 'rv-boat', 'video-surveillance'],
    hero: '/img/hero/valley-center.webp',
    photos: ['/img/hero/valley-center.webp', img('valley-center-main.webp'), img('valley-center-02.webp')],
  },
  {
    slug: 'temecula',
    heroRank: 4,
    city: 'Temecula',
    region: 'Riverside County',
    headline: 'RV, Boat & Self Storage in Temecula',
    address: '47355 Rainbow Canyon Road',
    cityLine: 'Temecula, CA 92592',
    zip: '92592',
    phone: '(951) 693-2343',
    office: [['Mon – Sat', '8:30 AM – 5:30 PM'], ['Sunday', 'Closed']],
    access: 'Daily 6:00 AM – 10:00 PM',
    coords: [33.468, -117.125],
    serves: ['Temecula', 'Murrieta'],
    directions: 'Our very first location, open since 2001 on Rainbow Canyon Road in Temecula.',
    features: ['Drive-Up Access', 'Online Payments', 'RV, Car & Boat Parking', 'Rental Truck', '24 Hr Video Surveillance', 'On-site Manager', 'Secure Facility', 'Gated Entry', 'Se Habla Español'],
    services: ['Touchless online move-ins', 'Truck rental', 'Moving supplies'],
    extras: ['Month-to-month leases', 'Clean, bright, professionally maintained', 'Household, business and vehicle storage'],
    types: ['commercial', 'drive-up', 'rv-boat', 'video-surveillance'],
    hero: '/img/hero/temecula.webp',
    photos: [img('temecula-main.webp'), img('temecula-01.webp'), img('temecula-02.webp')],
  },
  {
    slug: 'murrieta',
    heroRank: 3,
    city: 'Murrieta',
    region: 'Riverside County',
    headline: 'RV, Boat & Self Storage in Murrieta',
    address: '25698 Adams Avenue',
    cityLine: 'Murrieta, CA 92562',
    zip: '92562',
    phone: '(951) 698-8577',
    office: [['Mon – Fri', '8:30 AM – 5:30 PM'], ['Saturday', '8:30 AM – 4:00 PM'], ['Sunday', 'Closed']],
    access: 'Daily 6:00 AM – 10:00 PM',
    coords: [33.567, -117.205],
    serves: ['Murrieta', 'Wildomar', 'Temecula'],
    directions: 'Near Interstate 215 and Murrieta Hot Springs Road, close to Town Square Park.',
    features: ['Drive-Up Access', 'Online Payments', 'RV, Car & Boat Parking', 'Rental Truck', '24 Hr Video Surveillance', 'On-site Manager', 'Secure Facility', 'Gated Entry', 'Se Habla Español'],
    services: ['Touchless online move-ins', 'Truck rental', 'Moving supplies'],
    extras: ['Month-to-month leases', 'Clean, bright, professionally maintained', 'Household, business and vehicle storage'],
    types: ['commercial', 'drive-up', 'rv-boat', 'video-surveillance'],
    hero: '/img/hero/murrieta.webp',
    photos: ['/img/hero/murrieta.webp', img('murrieta-01.webp'), img('murrieta-02.webp')],
  },
  {
    slug: 'fairfield',
    heroRank: 5,
    city: 'Fairfield',
    region: 'Solano County',
    headline: 'RV, Boat & Self Storage in Fairfield',
    address: '5044 Peabody Road',
    cityLine: 'Fairfield, CA 94533',
    zip: '94533',
    phone: '(707) 378-6500',
    office: [['Mon – Sat', '8:30 AM – 5:30 PM'], ['Sunday', 'Closed']],
    access: 'Daily 6:00 AM – 10:00 PM',
    coords: [38.3, -121.97],
    serves: ['Fairfield', 'Vacaville', 'Elmira', 'Travis AFB'],
    directions: 'About ten minutes from downtown Vacaville via Peabody Road, roughly 3 miles north of Travis Air Force Base. Formerly Sun-Ray RV & Boat Storage, now under new ownership.',
    features: ['Drive-Up Access', 'Online Payments', 'RV, Car & Boat Parking', 'Gated Entry', '24 Hr Video Surveillance', 'Ground Floor', 'Secure Facility', 'Month-to-Month Lease', 'Se Habla Español'],
    services: ['Outdoor RV, boat and car parking', 'Storage containers', 'Coded gate access'],
    extras: ['On-site management', 'Flexible month-to-month leases', 'Weather-protected container space'],
    types: ['drive-up', 'rv-boat', 'video-surveillance'],
    hero: '/img/hero/fairfield.webp',
    photos: [img('fairfield-main.webp'), img('fairfield-02.webp')],
  },
].map(normalizeLocation)

export const network = summarize(locations)

// Sizes shown in the picker. Only w/d (and parking) are required: describeUnit fills
// in tier, comparison, what fits and stats. The copy below is from greensstorage.com
// and overrides the generated text.
export const sizes = [
  {
    w: 5, d: 5,
    copy: 'Compact yet powerful. Comparable to a walk-in closet and ideal for household clutter, seasonal items and small furniture.',
    fits: ['Small furniture or appliances', 'Office supplies & tax files', 'Garden tools & camping gear', 'Seasonal decor & offseason clothing'],
  },
  {
    w: 5, d: 10,
    copy: 'Our most versatile size. Comparable to a large shed, with room for a bedroom set and seasonal gear.',
    fits: ['Bed sets, dressers & side tables', 'Lawn mowers & snowboards', 'Art & musical instruments', 'Business files & inventory'],
  },
  {
    w: 10, d: 10,
    copy: 'Not too big, not too small. About half a standard garage, it easily takes the belongings of a one-bedroom home.',
    fits: ['Sofas, tables & mattress sets', 'Electronics & instruments', 'Bicycles, skis & garden tools', 'Office furniture'],
  },
  {
    w: 10, d: 15,
    copy: 'Roughly a spacious bedroom, sized for the contents of a two-bedroom home with appliances.',
    fits: ['Large household items', 'Washers, dryers & refrigerators', 'Outdoor gear', 'Business inventory & furnishings'],
  },
  {
    w: 10, d: 20,
    copy: 'Built for big transitions: between homes, staging a sale or a major renovation. Holds a three or four-bedroom house.',
    fits: ['Sectionals & dining sets', 'Pianos & televisions', 'Grills, bikes & small boats', 'Major appliances'],
  },
  {
    w: 10, d: 30,
    copy: 'Similar to a large garage. Room for a four or five-bedroom house and the hard-to-box things.',
    fits: ['Oversized furniture', 'Major appliances', 'Small boats & canoes', 'Pallets of business inventory'],
  },
  // Vehicle space: rendered as an open, gated parking bay instead of a container.
  { w: 12, d: 40, parking: true },
].map(describeUnit)

export const storageTypes = [
  {
    slug: 'climate-controlled', name: 'Climate-Controlled', icon: 'Thermometer',
    short: 'Indoor units held between 55° and 80° all year.',
    body: 'Climate-controlled storage adds an extra level of protection for items that can be affected by heat, cold or moisture. Indoor units help regulate temperature and humidity year-round.',
    points: ['Protection for sensitive items', 'Indoor storage environment', 'Year-round solution', 'Clean and secure'],
  },
  {
    slug: 'drive-up', name: 'Drive-Up Units', icon: 'Truck',
    short: 'Park right at your door. Load, lock, leave.',
    body: 'Drive-up storage gives you direct vehicle access. These ground-level exterior units let you park directly in front of your unit, so loading and unloading is fast.',
    points: ['Ground-level access', 'Park at your door', 'Roll-up doors', 'Ideal for heavy items'],
  },
  {
    slug: 'rv-boat', name: 'RV & Boat Storage', icon: 'Caravan',
    short: 'Covered, enclosed and open spaces for big toys.',
    body: 'RV and boat storage is a practical way to keep larger vehicles when they are not in use, and keep them out of HOA-restricted driveways. Covers RVs, boats, trailers and cars.',
    points: ['Space for larger vehicles', 'Covered & enclosed options', 'No more HOA parking issues', 'Secure, gated lots'],
  },
  {
    slug: 'commercial', name: 'Commercial Storage', icon: 'Building2',
    short: 'Flexible space without a warehouse lease.',
    body: 'Commercial storage gives businesses a reliable, flexible way to manage space without the cost of long-term warehouse leases. Store inventory, documents, tools and equipment.',
    points: ['Flexible space for business', 'Convenient access', 'Cost-effective alternative', 'Simple account management'],
  },
  {
    slug: 'alarmed-units', name: 'Alarmed Units', icon: 'BellRing',
    short: 'Every door armed the moment you lock it.',
    body: 'Alarmed units add an extra layer of security. Each unit has its own alarm connected to the facility; it arms when the door closes and the unit is locked.',
    points: ['Individual door alarms', 'Arms automatically on lock', 'High-value items', 'Business inventory'],
  },
  {
    slug: '24-hour-access', name: '24-Hour Access', icon: 'Clock',
    short: 'Round-the-clock access, upon approval.',
    body: 'For small business owners, contractors and anyone with an unpredictable schedule, 24/7 access is available once you complete a simple approval process.',
    points: ['Simple approval process', 'Built for contractors', 'Retrieve items any time', 'Personal access code'],
  },
  {
    slug: 'business-center', name: 'Business Center', icon: 'Briefcase',
    short: 'On-site resources for everyday business.',
    body: 'A designated area inside the facility with tools and services that support everyday business needs, right next to your inventory.',
    points: ['Designated business area', 'Tools and services on site', 'Next to your inventory', 'At our Escondido facility'],
  },
  {
    slug: 'video-surveillance', name: 'Video Surveillance', icon: 'Cctv',
    short: 'Cameras on every entrance, exit and hallway.',
    body: 'Video surveillance runs across the entire property, covering entrances, exits, loading docks, hallways and offices to support overall security.',
    points: ['Property-wide coverage', 'Entrances & loading docks', 'Motion sensors', 'Monitored around the clock'],
  },
]

export const highlights = [
  { icon: 'Ruler', title: 'Many sizes', body: 'From a 25 sq ft closet to 300+ sq ft garages, plus vehicle parking.' },
  { icon: 'KeyRound', title: 'Automated gates', body: 'Your own access code, 6 AM to 10 PM, 365 days a year.' },
  { icon: 'MousePointerClick', title: 'Rent & pay online', body: 'Touchless rentals, online bill pay and supplies.' },
  { icon: 'Thermometer', title: 'Drive-up & climate', body: 'Ground-level doors or indoor units held at 55–80°.' },
  { icon: 'ShieldCheck', title: 'Serious security', body: 'Cameras, motion sensors and alarmed units.' },
  { icon: 'CalendarDays', title: 'Month to month', body: 'No long-term lease. 6 and 12-month terms available.' },
]

export const faqs = [
  ['When can I move in?', 'If a space that meets your needs is available, you can move in any time during office hours, Monday through Saturday, 8:30 AM to 5:30 PM. Touchless online rentals are available at most locations.'],
  ['How much notice do I need to give before moving out?', 'We require a 10-day notice before you move out.'],
  ['What documents do I need to rent?', 'A government-issued ID such as a driver\'s license, state ID or passport.'],
  ['Do I need to sign a long-term lease?', 'No. Leases are month to month. We also offer 6-month and one-year terms.'],
  ['Does someone need to be in the office to let me through the gate?', 'No. When you sign, you get your own security access code that works from 6 AM to 10 PM, 365 days a year.'],
  ['What forms of payment do you accept?', 'Checks, money orders, Visa, American Express, Discover and Mastercard. Cash is accepted in person only.'],
  ['Do you sell boxes and storage supplies?', 'Yes. We sell moving supplies in our offices.'],
  ['How do I know what size I need?', 'Use our interactive size guide, or call any location and our team will help you pick.'],
  ['Can I stop by to see the facility?', 'Yes, any time during business hours, 8:30 AM to 5:30 PM Monday through Saturday. Call ahead to check size availability.'],
  ['Do I need to bring my own lock?', 'You need a lock that meets our specifications. If you don\'t have one, locks are available for purchase at the office.'],
  ['Is there anything I can\'t store?', 'Liquids, explosives, flammable liquids, toxic materials, perishables, firearms and ammunition. Contact us about any specific item.'],
  ['Are there other costs?', 'Each tenant must keep active coverage for their unit. Our protection plans are $14 or $25 per month depending on coverage. You also need a compatible lock.'],
  ['Are there one-time fees?', 'Yes, a one-time $25 administration fee on move-in.'],
]

export const nav = [
  { to: '/locations', label: 'Locations' },
  { to: '/storage-types', label: 'Storage Types' },
  { to: '/size-guide', label: 'Size Guide' },
  { to: '/faq', label: 'FAQ' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
]

export function findLocations(query) {
  const q = query.trim().toLowerCase()
  if (!q) return locations
  return locations.filter(
    (l) =>
      l.zip.startsWith(q) ||
      l.city.toLowerCase().includes(q) ||
      l.region.toLowerCase().includes(q) ||
      l.serves.some((s) => s.toLowerCase().includes(q)),
  )
}
