// Questions and answers for the FAQ page, grouped under four headings in display order.
// Keep every answer true of every facility, or say which facility it is about: hours and fees
// here must match src/data/locations.js and src/data/brand.js.
export const faqGroups = [
  {
    title: 'Renting',
    items: [
      {
        question: 'How do I rent a space?',
        answer: 'Pick a facility and look at its sizes and prices. Send a request from the facility’s page or call the facility: our team confirms what is open and the price for your move-in date.',
      },
      {
        question: 'When can I move in?',
        answer: 'Monday through Saturday, if a space that fits is free. Locations that have an office are open 8:30 AM to 5:30 PM; the Murrieta office closes at 4:00 PM on Saturdays.',
      },
      {
        question: 'What documents do I need to rent?',
        answer:
          'A government-issued ID such as a driver’s license, state ID or passport. For vehicle storage, also bring the vehicle’s current registration and proof of insurance.',
      },
      {
        question: 'Do I need to sign a long-term lease?',
        answer: 'No. Leases are month-to-month. We also offer 6-month and one-year terms.',
      },
      {
        question: 'How much notice do I need to give before moving out?',
        answer: 'We require a 10-day written notice before you move out.',
      },
      {
        question: 'Can I stop by to see the facility?',
        answer: 'Yes. Locations that have an office welcome visits whenever it is open. Call ahead to check that the size you want is free, or to arrange a visit at a location without an office.',
      },
    ],
  },
  {
    title: 'Access and hours',
    items: [
      {
        question: 'When can I get to my unit or vehicle?',
        answer: 'Your own gate code works from 6 AM to 10 PM, every day of the year, at every facility. In Escondido, 24-Hour Access is available, subject to background check and additional fee.',
      },
      {
        question: 'Does someone need to be on site to let me through the gate?',
        answer: 'No. When you sign, you get your own access code, and the gate opens with it during gate hours, whether or not anyone is on site.',
      },
      {
        question: 'Do I need to bring my own lock?',
        answer: 'Storage units need a lock that meets our specifications. If you don’t have one, locks are available for purchase at locations that have an office.',
      },
    ],
  },
  {
    title: 'Costs',
    items: [
      {
        question: 'Where are the prices?',
        answer: 'On each facility’s page: every size the facility has, with its standard monthly rate. Our team confirms the price for your move-in date.',
      },
      {
        question: 'Are there one-time fees?',
        answer: 'Yes, a One-Time $25.00 Administrative Fee at move-in.',
      },
      {
        question: 'Are there other costs?',
        answer: 'What you store must be covered, vehicles included. You can enroll in one of our protection plans, $14 or $25 per month depending on coverage, or show proof of your own insurance that covers stored property. Storage units also need a compatible lock.',
      },
      {
        question: 'What forms of payment do you accept?',
        answer: 'Checks, money orders, Visa, American Express, Discover and Mastercard. Cash is accepted in person only. You can also pay your bill online.',
      },
    ],
  },
  {
    title: 'What you can store',
    items: [
      {
        question: 'How do I know what size I need?',
        answer: 'Use our interactive size guide, or call any facility and our team will help you pick.',
      },
      {
        question: 'Can I store an RV, boat or trailer?',
        answer: 'Yes. Between them our facilities have open parking, covered spaces, pull-through spaces and enclosed garages, for vehicles up to about 50 feet. The RV and boat storage page shows what each facility has and what it costs.',
      },
      {
        question: 'Is there anything I can’t store?',
        answer: 'Food and perishables, live animals and plants, weapons and explosives, illegal substances, gasoline, diesel and propane, paint, batteries and corrosive materials. The full list is in our Rules & Regulations. Contact us about any specific item.',
      },
      {
        question: 'Do you sell boxes and storage supplies?',
        answer: 'Yes. Locations that have an office sell moving supplies.',
      },
    ],
  },
]

// Every question in one list, for search engines' structured data.
export const faqs = faqGroups.flatMap((group) => group.items)
