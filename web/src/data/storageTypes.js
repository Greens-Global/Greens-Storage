// Kinds of storage, in the order they are listed on the site. Each gets a page at
// /storage-types/<slug>/. A facility offers a type when the slug is in its "types" list
// (locations.js).
//
// Four kinds of space a person can actually rent. Things every facility has (cameras, gate
// codes) and add-ons at one facility (24-hour access, the business center) are listed on
// the facility pages instead; their old pages redirect (public/_redirects).
//
//   icon    a name from src/components/Icon.jsx
//   short   one line for cards and menus
//   body    the paragraph at the top of the type page
//   points  four short facts
//   photo   file name in src/assets/photos
export const storageTypes = [
  {
    slug: 'rv-boat',
    name: 'RV & Boat Storage',
    icon: 'caravan',
    short: 'Open, covered and enclosed spaces for vehicles up to 50 feet.',
    body: 'Parking for RVs, boats, trailers and cars up to 50 feet long: open spaces, covered spaces, pull-through spaces and fully enclosed garages.',
    points: ['Spaces from 15 to 50 feet', 'Open, covered or enclosed', 'Pull-through spaces for long vehicles', 'Your own gate code, 6 AM to 10 PM'],
    photo: 'temecula-main.webp',
  },
  {
    slug: 'drive-up',
    name: 'Drive-Up Units',
    icon: 'truck',
    short: 'Ground-level units you can drive up to.',
    body: 'Ground-level units with a roll-up door you can park in front of, so loading is a few steps instead of a hallway and an elevator.',
    points: ['Ground-level access', 'Park at your door', 'Roll-up doors', 'Good for heavy or bulky things'],
    photo: 'valley-center-main.webp',
  },
  {
    slug: 'climate-controlled',
    name: 'Climate-Controlled',
    icon: 'thermometer',
    short: 'Indoor units held between 55° and 80° all year.',
    body: 'Indoor units held between 55 and 80 degrees all year, for things that heat, cold or damp can damage: wood furniture, electronics, photographs, instruments and paper records.',
    points: ['Held between 55° and 80°', 'Indoor units', 'For furniture, electronics and records', 'Sizes from 5×5 up'],
    photo: 'valley-center-02.webp',
  },
  {
    slug: 'commercial',
    name: 'Commercial Storage',
    icon: 'building-2',
    short: 'Space for stock, tools and records, month-to-month.',
    body: 'Room for a business to keep inventory, documents, tools and equipment, rented month-to-month instead of on a warehouse lease.',
    points: ['Month-to-month', 'Drive-up units for loading', 'Room for work vehicles and trailers', 'Online payments'],
    photo: 'temecula-02.webp',
  },
]
