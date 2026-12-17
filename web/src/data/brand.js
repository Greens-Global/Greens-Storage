// Company details and short lists of copy used on several pages.

export const brand = {
  name: 'Greens Storage',
  phone: '(949) 546-0570',
  email: 'hello@greensstorage.com',
  payUrl: 'https://greensstorage.cubby.cc',
}

// The one-time fee every lease starts with. It goes with every price on the site, in
// these words (Neil, 12/11/2026): on the price tag of a facility's price list, and as one
// line under any other price or list of prices (src/components/FeeNote.jsx).
export const ADMIN_FEE = 25
export const adminFee = 'One-Time $25.00 Administrative Fee'
export const adminFeeLine = `Plus a ${adminFee} at move-in.`

// The one line across the top of every page (src/components/FeeBar.jsx).
export const feeNotice = `${adminFee} at move-in. Lock and coverage fees may apply.`

// Shown in the footer and on the FAQ page.
export const fees = [
  `Every lease is subject to a ${adminFee} at move-in.`,
  'Every customer must maintain active coverage for their unit, including vehicle storage.',
  'All self-storage customers must provide a management-approved lock prior to move-in.',
]

// The six things every facility gives you, on the home page. Each is true of every facility,
// or says which facility it is about.
export const highlights = [
  {
    title: 'A range of sizes',
    body: 'From a 5×5 closet to a 12×50 garage, and vehicle spaces from 15 to 50 feet.',
  },
  {
    title: 'Your own gate code',
    body: 'It works 6 AM to 10 PM, every day of the year.',
  },
  {
    title: 'Prices on the page',
    body: 'Every facility lists its sizes and monthly rates. Plus a One-Time $25.00 Administrative Fee.',
  },
  {
    title: 'Drive-up and climate control',
    body: 'Ground-level doors you can park at, and climate-controlled units in Escondido.',
  },
  {
    title: 'Gated and on camera',
    body: 'A coded gate and video surveillance at every facility.',
  },
  {
    title: 'Month-to-month',
    body: 'No long-term lease. 6 and 12-month terms if you want one.',
  },
]

// Main navigation, in order. "menu" gives a link its dropdown panel in the header.
export const nav = [
  {
    href: '/locations/',
    label: 'Locations',
    menu: 'locations',
  },
  {
    href: '/storage-types/',
    label: 'Storage Types',
    menu: 'types',
  },
  {
    href: '/size-guide/',
    label: 'Size Guide',
  },
  {
    href: '/faq/',
    label: 'FAQ',
  },
  {
    href: '/about/',
    label: 'About',
  },
  {
    href: '/contact/',
    label: 'Contact',
  },
]
