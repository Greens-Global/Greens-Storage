// Structured data (schema.org, as JSON-LD) that tells search engines what each page is:
// the company, a facility with its address and hours, the trail of pages above this one,
// and questions with their answers. Built from the same data as the visible page, so
// the two cannot disagree. Plain JavaScript, unit-tested.
import { gateWeek, openingHoursSpec, weekOf } from './hours.js'
import { money } from './inventory.js'
import { tel } from './site.js'

const CONTEXT = 'https://schema.org'
const abs = (site, path) => new URL(path, site).href
const dial = (phone) => tel(phone).replace('tel:', '')

export function organizationSchema({ site, brand, locations }) {
  return {
    '@context': CONTEXT,
    '@type': 'Organization',
    '@id': `${abs(site, '/')}#organization`,
    name: brand.name,
    url: abs(site, '/'),
    logo: abs(site, '/img/brand/greens-storage-logo.svg'),
    email: brand.email,
    telephone: dial(brand.phone),
    areaServed: [...new Set(locations.map((l) => l.region))],
  }
}

// One facility. The office hours are the opening hours; the gate hours go in as a second,
// named set, since a customer with a code can come and go outside office hours.
export function facilitySchema({ site, brand, location: l, stock, image }) {
  const schema = {
    '@context': CONTEXT,
    '@type': 'SelfStorage',
    '@id': `${abs(site, l.url)}#facility`,
    name: `${brand.name} ${l.city}`,
    description: l.intro || l.headline,
    url: abs(site, l.url),
    telephone: dial(l.phone),
    parentOrganization: { '@id': `${abs(site, '/')}#organization` },
    address: {
      '@type': 'PostalAddress',
      streetAddress: l.address,
      addressLocality: l.city,
      addressRegion: l.state,
      postalCode: l.zip,
      addressCountry: 'US',
    },
    geo: { '@type': 'GeoCoordinates', latitude: l.coords[0], longitude: l.coords[1] },
    areaServed: l.serves,
    // Where there is no office, the facility is open when its gate is.
    openingHoursSpecification: openingHoursSpec(l.hasOffice === false ? gateWeek(l.access) : weekOf(l.office)),
    amenityFeature: Object.values(l.amenities)
      .flat()
      .map((name) => ({ '@type': 'LocationFeatureSpecification', name, value: true })),
  }
  if (gateWeek(l.access)[0]) schema.additionalProperty = { '@type': 'PropertyValue', name: 'Gate access hours', value: l.access }
  if (image) schema.image = abs(site, image)
  if (stock?.from != null) schema.priceRange = `From ${money(stock.from)} a month`
  // No aggregateRating: the ratings on the page are Google's, and Google's rules for
  // review markup do not allow a business to mark up ratings gathered on another site.
  return schema
}

// trail: [[name, path], ...] from the home page down to this page.
export function breadcrumbSchema({ site, trail }) {
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(site, path) })),
  }
}

// items: [{ question, answer }]
export function faqSchema({ items }) {
  return {
    '@context': CONTEXT,
    '@type': 'FAQPage',
    mainEntity: items.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  }
}
