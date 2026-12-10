// Google ratings and a selection of Google reviews for each facility, read from the
// company's Google Business Profile on the date below. To refresh them, read the
// profile again, replace the figures and quotes, and change the date.
//
// Two rules, and tests hold both:
//   - value and count are the facility's real Google figures: the average of every
//     review, whatever its stars, to one decimal, and how many there are. Never work a
//     rating out from the quoted reviews alone.
//   - a quoted review has 4 or 5 stars (MIN_STARS). The page says the quotes are a
//     selection and links to all of them on Google.
//
// A quote is the customer's own words; only stray spacing is tidied. The name is the
// first name and last initial of the name on the review.
//   url     the facility's listing on Google Maps, where every review can be read
//   quotes  [{ name, stars, date: 'YYYY-MM', text }], newest first
export const REVIEWS_READ = '2026-12-10'
export const MIN_STARS = 4

export const googleReviews = {
  escondido: {
    value: 4.8,
    count: 131,
    url: 'https://maps.google.com/maps?cid=7643161421909935710',
    quotes: [
      {
        name: 'Joyce N.',
        stars: 5,
        date: '2026-10',
        text: 'A warm welcome as soon as I walked in! Beth took such good care of me and was very informative. Beth was amazing! Storage rooms are very nice and clean. Easy access. I feel very safe storing my belongings there! Would definitely recommend.',
      },
      {
        name: 'Christine T.',
        stars: 5,
        date: '2026-07',
        text: 'Great storage facility. Clean, climate controlled, convenient and great staff. Beth was fantastic in handling our move out details. Highly recommend. Support this great local business!',
      },
      {
        name: 'Carissa R.',
        stars: 5,
        date: '2026-06',
        text: 'Amy was so helpful with getting us into a storage unit. The space was so clean and comfortable. Really loved the candy dish and the refreshments. It’s great that it has a bathroom that’s open late. Highly recommend. We toured another facility before this and couldn’t believe these were the same price as nice as they were.',
      },
      {
        name: 'Kara S.',
        stars: 5,
        date: '2026-06',
        text: 'Fast, easy set up, clean unit and facility and affordable. Thank you to Beth for showing me unit sizes and making the process seamless and painless.',
      },
    ],
  },
  'valley-center': {
    value: 4.7,
    count: 102,
    url: 'https://maps.google.com/maps?cid=10584985665756093311',
    quotes: [
      {
        name: 'Vickie S.',
        stars: 5,
        date: '2026-09',
        text: 'Vicki at Valley Center was amazing. Very informative. Took me on a tour and made sure my unit was clean before renting it to me!!',
      },
      {
        name: 'Peter S.',
        stars: 5,
        date: '2026-09',
        text: 'The manager Vicky is great to deal with great customer service. Glad I joined Green’s storage.',
      },
      {
        name: 'Luis R.',
        stars: 5,
        date: '2026-07',
        text: 'First time getting a storage unit, the lady there was awesome, she gave me a tour of the available spots to rent. I can start moving boxes tomorrow.👍😸',
      },
      {
        name: 'Catherine L.',
        stars: 5,
        date: '2026-07',
        text: 'Vicky is nothing but a delightful energy when you walk into Green Storage Valley Center. She is always so very helpful with all of my questions and so professional with guests. Thank you for years of taking good care of my belongings and many Amazon deliveries.',
      },
    ],
  },
  temecula: {
    value: 4.7,
    count: 112,
    url: 'https://maps.google.com/maps?cid=221720678655286405',
    quotes: [
      {
        name: 'Dan D.',
        stars: 5,
        date: '2026-10',
        text: 'I’ve had my boat here for six years and can’t say a single negative thing about the facilities or staff. Everyone is amazing but Ashley’s always gone above and beyond to be accommodating to our changing needs. Thank you! I highly recommend this facility for your boats, RVs, and any other vehicles your HOA does not approve of!',
      },
      {
        name: 'Keegan K.',
        stars: 5,
        date: '2026-09',
        text: 'Ashley was exceptional in her communication and allowing us to store our RV for a short time while we visited family in the fallbrook area. I cant recommend this facility enough and recommend working with Ashley if you can!',
      },
      {
        name: 'Justin U.',
        stars: 5,
        date: '2026-07',
        text: 'I can’t say enough about how great the staff and facility are for not just ease of storing my RV and trailer but genuinely caring about their patrons. Ashley and Beth followed up with me making every experience positive. Thank you!',
      },
      {
        name: 'Jenn L.',
        stars: 5,
        date: '2026-04',
        text: 'We have been storing our trailer at Greens storage for 4 years now during the summer. The staff is super friendly and helpful and make everything so easy! There’s been a lot of construction over the years, but the lot still stays tidy. We feel very comfortable storing our trailer there.',
      },
    ],
  },
  murrieta: {
    value: 4.8,
    count: 45,
    url: 'https://maps.google.com/maps?cid=4210147385311651170',
    quotes: [
      {
        name: 'Kimberly L.',
        stars: 5,
        date: '2026-10',
        text: 'Beth was very helpful, organized, professional. Definitely appreciate all the info she provided.',
      },
      {
        name: 'John',
        stars: 5,
        date: '2026-06',
        text: 'Great storage facility with propane and dump facilities on site. Secure area with friendly, helpful staff!',
      },
      {
        name: 'Pete K.',
        stars: 5,
        date: '2025-08',
        text: 'Nice staff, good customer services, and good place to store your boat or RV.',
      },
      {
        name: 'Skylar C.',
        stars: 5,
        date: '2025-05',
        text: 'I’ve had such a great experience with Miranda! Shes always friendly, professional, and super helpful. The facility is clean, well-maintained. She made the whole process easy and stress-free from the start, which I really appreciated. Highly recommend!',
      },
    ],
  },
  fairfield: {
    value: 4.6,
    count: 85,
    url: 'https://maps.google.com/maps?cid=7656803168389824173',
    quotes: [
      {
        name: 'Ingrid W.',
        stars: 5,
        date: '2026-03',
        text: 'Great rates and easy entry/exit. New ownership has added improvements which is nice, also. We recommend!',
      },
      {
        name: 'James M.',
        stars: 5,
        date: '2025-07',
        text: 'Good Place to store your boat or trailer. Gets a bit windy, make sure to strap down your covers well.',
      },
      {
        name: 'Garett S.',
        stars: 5,
        date: '2025-05',
        text: 'Easy and quick access to the facility for being a new customer. All of the spots are properly marked which made it easier for me to find the right spot for parking my toy hauler.',
      },
      {
        name: 'Marcia R.',
        stars: 5,
        date: '2025-05',
        text: 'Super responsive and easy to deal with! We needed a place to store our travel trailer asap and they were super accommodating. The location is optimal for us and security seems good.',
      },
    ],
  },
}
