// Kinds of storage, in the order they are listed on the site. Each gets a page at
// /storage-types/<slug>/. A yard offers a type when the slug is in its "types" list
// (locations.js).
//
// Four kinds of space a person can actually rent. Things every yard has (cameras, gate
// codes) and add-ons at one yard (24-hour access, the business center) are listed on
// the yard pages instead; their old pages redirect (public/_redirects).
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
    short: 'Open, covered and enclosed spaces for rigs up to 50 feet.',
    body: 'Parking for RVs, boats, trailers and cars: open spaces, covered spaces, pull-through spaces and fully enclosed garages. What each yard has, and what it costs, is in the table below.',
    points: ['Spaces from 15 to 50 feet', 'Open, covered or enclosed', 'Pull-through spaces for long rigs', 'Your own gate code, 6 AM to 10 PM'],
    photo: 'temecula-main.webp',
  },
  {
    slug: 'drive-up',
    name: 'Drive-Up Units',
    icon: 'truck',
    short: 'Park right at your door. Load, lock, leave.',
    body: 'Ground-level units with a roll-up door you can park in front of, so loading is a few steps instead of a hallway and an elevator.',
    points: ['Ground-level access', 'Park at your door', 'Roll-up doors', 'Good for heavy or bulky things'],
    photo: 'valley-center-main.webp',
  },
  {
    slug: 'climate-controlled',
    name: 'Climate-Controlled',
    icon: 'thermometer',
    short: 'Indoor units held between 55° and 80° all year.',
    body: 'Climate-controlled storage adds an extra level of protection for things that heat, cold or moisture can damage. Indoor units help regulate temperature and humidity year-round.',
    points: ['For things heat can damage', 'Indoor units', 'The same all year', 'Sizes from 5×5 up'],
    photo: 'valley-center-02.webp',
  },
  {
    slug: 'commercial',
    name: 'Commercial Storage',
    icon: 'building-2',
    short: 'Flexible space without a warehouse lease.',
    body: 'Commercial storage gives a business room for inventory, documents, tools and equipment without the cost of a long-term warehouse lease.',
    points: ['Month to month', 'Drive-up units for loading', 'Room for work vehicles and trailers', 'Online payments'],
    photo: 'temecula-02.webp',
  },
]
