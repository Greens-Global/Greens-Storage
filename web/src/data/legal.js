// The legal and policy pages, carried over word for word from the current site, except
// the Privacy Policy, rewritten 12/15/2026 for California and Texas privacy law.
// The wording of each lives in src/data/legal/<slug>.html; src/pages/[legal].astro
// prints one page per entry at /<slug>/. The order here is the order of the footer.
//
//   title        the page's own title on the current site
//   description  one sentence for search results (ours, not legal wording)
//   updated      "MM/DD/YYYY", shown under the title; change it with every change to the wording
//   blurb        the line the current /legal-pages/ index prints under the page's name
//   brochure     the current page is only an embedded document: link to it instead
//   intro        our own sentences above a brochure link, so the page says what it is
//   index        the page that lists the others
export const legalPages = [
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    description: 'How Greens Storage collects, uses and shares your information, and your privacy rights in California and Texas.',
    updated: '12/15/2026',
  },
  {
    slug: 'terms-of-use',
    title: 'Terms of Use',
    description: 'The terms for using the Greens Storage website, online reservations, rentals and payments.',
    blurb: 'Greens Storage provides online services to you subject to the following terms and conditions.',
  },
  {
    slug: 'terms-and-conditions',
    title: 'Terms and Conditions',
    description: 'How Greens Storage collects, protects, uses and shares information when you use our website and services.',
  },
  {
    slug: 'rules-regulations',
    title: 'Rules & Regulations',
    description: 'The rules every Greens Storage tenant agrees to: locks, coverage, access hours, vehicles and conduct.',
    blurb:
      'You may have certain rights under the California Consumer Privacy Act (“CCPA”). You can make a request by submitting this form below or contacting us.',
  },
  {
    slug: 'sms-terms',
    title: 'SMS Terms',
    description: 'When Greens Storage sends text messages, how to stop them or get help, and the terms that apply.',
    blurb: 'If you want us to text you, we’ll text you. If you don’t want us to text you, we won’t!',
  },
  {
    slug: 'tenant-protection-plan',
    title: 'Tenant Protection Plan',
    description: 'The Tenant Protection Plan brochure for belongings stored at Greens Storage.',
    intro: [
      'We offer protection plans for self-storage units through SafeLease. Every customer must keep active coverage for what they store, including vehicle storage: one of these plans, or proof of your own insurance.',
      'For what a plan covers and how a claim works, please see the SafeLease brochure.',
    ],
    brochure: {
      href: 'https://www.safelease.com/partner-brochure',
      label: 'View the Tenant Protection Plan brochure',
      host: 'safelease.com',
    },
  },
  {
    slug: 'accessibility-statement',
    title: 'Accessibility Statement',
    description: 'The Greens Storage commitment to an accessible website, and how to reach us if you run into a barrier.',
    blurb: 'Our customers are people – not just data!',
  },
  {
    slug: 'information-security-policy',
    title: 'Information Security Policy',
    description: 'Information security at Greens Storage, and how to reach us with questions.',
  },
  {
    slug: 'legal-pages',
    title: 'Privacy Policy & Terms of Use',
    description: 'The Greens Storage privacy policy, terms of use, rules and other policy pages in one place.',
    index: true,
  },
]
