// Kinds of storage, in the order they are listed on the site. Each gets a page at
// /storage-types/<slug>/. A yard offers a type when the slug is in its "types" list
// (locations.js).
//
//   icon    a name from src/components/Icon.jsx
//   short   one line for cards and menus
//   body    the paragraph at the top of the type page
//   points  four short selling points
//   photo   file name in src/assets/photos
export const storageTypes = [
  {
    slug: 'climate-controlled',
    name: 'Climate-Controlled',
    icon: 'thermometer',
    short: 'Indoor units held between 55° and 80° all year.',
    body: 'Climate-controlled storage adds an extra level of protection for items that can be affected by heat, cold or moisture. Indoor units help regulate temperature and humidity year-round.',
    points: [
      'Protection for sensitive items',
      'Indoor storage environment',
      'Year-round solution',
      'Clean and secure',
    ],
    photo: 'valley-center-02.webp',
  },
  {
    slug: 'drive-up',
    name: 'Drive-Up Units',
    icon: 'truck',
    short: 'Park right at your door. Load, lock, leave.',
    body: 'Drive-up storage gives you direct vehicle access. These ground-level exterior units let you park directly in front of your unit, so loading and unloading is fast.',
    points: ['Ground-level access', 'Park at your door', 'Roll-up doors', 'Ideal for heavy items'],
    photo: 'valley-center-main.webp',
  },
  {
    slug: 'rv-boat',
    name: 'RV & Boat Storage',
    icon: 'caravan',
    short: 'Covered, enclosed and open spaces for big toys.',
    body: 'RV and boat storage is a practical way to keep larger vehicles when they are not in use, and keep them out of HOA-restricted driveways. Covers RVs, boats, trailers and cars.',
    points: [
      'Space for larger vehicles',
      'Covered & enclosed options',
      'No more HOA parking issues',
      'Secure, gated lots',
    ],
    photo: 'temecula-main.webp',
  },
  {
    slug: 'commercial',
    name: 'Commercial Storage',
    icon: 'building-2',
    short: 'Flexible space without a warehouse lease.',
    body: 'Commercial storage gives businesses a reliable, flexible way to manage space without the cost of long-term warehouse leases. Store inventory, documents, tools and equipment.',
    points: [
      'Flexible space for business',
      'Convenient access',
      'Cost-effective alternative',
      'Simple account management',
    ],
    photo: 'temecula-02.webp',
  },
  {
    slug: 'alarmed-units',
    name: 'Alarmed Units',
    icon: 'bell-ring',
    short: 'Every door armed the moment you lock it.',
    body: 'Alarmed units add an extra layer of security. Each unit has its own alarm connected to the facility; it arms when the door closes and the unit is locked.',
    points: [
      'Individual door alarms',
      'Arms automatically on lock',
      'High-value items',
      'Business inventory',
    ],
    photo: 'escondido-05.webp',
  },
  {
    slug: '24-hour-access',
    name: '24-Hour Access',
    icon: 'clock',
    short: 'Round-the-clock access as a paid extra, upon approval.',
    body: 'For small business owners, contractors and anyone with an unpredictable schedule, 24/7 access is available as a paid extra once you complete a simple approval process.',
    points: [
      'Simple approval process',
      'Built for contractors',
      'Retrieve items any time',
      'Personal access code',
    ],
    photo: 'escondido-01.webp',
  },
  {
    slug: 'business-center',
    name: 'Business Center',
    icon: 'briefcase',
    short: 'On-site resources for everyday business.',
    body: 'A designated area inside the facility with tools and services that support everyday business needs, right next to your inventory.',
    points: [
      'Designated business area',
      'Tools and services on site',
      'Next to your inventory',
      'At our Escondido facility',
    ],
    photo: 'escondido-04.webp',
  },
  {
    slug: 'video-surveillance',
    name: 'Video Surveillance',
    icon: 'cctv',
    short: 'Cameras on every entrance, exit and hallway.',
    body: 'Video surveillance runs across the entire property, covering entrances, exits, loading docks, hallways and offices to support overall security.',
    points: [
      'Property-wide coverage',
      'Entrances & loading docks',
      'Motion sensors',
      'Monitored around the clock',
    ],
    photo: 'security.jpg',
  },
]
