// Reads every facility's live unit list from Cubby and runs it through the same price
// check the pages run (cubbyPriceFix in src/lib/cubby.js). Fails when any unit would show
// no price, which means Cubby sent a figure the check cannot prove (a different fee, a new
// kind of discount, a new shape): the site then hides that unit's price rather than show
// a wrong one, and this tells a person the same day. Run daily by
// .github/workflows/cubby-prices.yml, or from web/:
//   node tools/check-cubby-prices.mjs
// The storefront key is PUBLIC_CUBBY_KEY when set, else the one the live site prints in
// its own pages (it is public: every visitor's browser sends it).
import { ADMIN_FEE } from '../src/data/brand.js'
import { cleanCubbyKey, cubbyPriceFix } from '../src/lib/cubby.js'
import { locations } from '../src/lib/site.js'

const SITE = process.env.SITE_URL || 'https://dev.greensstorage.com'
const API = 'https://api.cubbystorage.com/sf'

async function storefrontKey() {
  const set = cleanCubbyKey(process.env.PUBLIC_CUBBY_KEY)
  if (set) return set
  const page = await fetch(`${SITE}${locations[0].url}`)
  const printed = /data-api-key="([^"]+)"/.exec(await page.text())
  return cleanCubbyKey(printed?.[1])
}

const key = await storefrontKey()
if (!key) {
  console.error(`No Cubby key: PUBLIC_CUBBY_KEY is not set and ${SITE} prints none.`)
  process.exit(1)
}

let problems = 0
for (const l of locations) {
  const response = await fetch(`${API}/facilities/${l.cubbyId}`, { headers: { Authorization: `Bearer ${key}` } })
  if (!response.ok) {
    console.error(`${l.city}: Cubby answered ${response.status}`)
    problems += 1
    continue
  }
  // A stand-in window with no fetch: the check only keeps its tally on it.
  const win = {}
  cubbyPriceFix(win, ADMIN_FEE * 100)(await response.json())
  // Words only, no counts: this repository and its run logs are public.
  const { hidden } = win.gsCubbyPrices
  if (hidden.length) {
    problems += hidden.length
    console.error(`${l.city}: NO price shown for ${[...new Set(hidden)].join('; ')}`)
  } else console.log(`${l.city}: every price proved`)
}

if (problems) {
  console.error(
    [
      '',
      'Some units show no price on the site.',
      '"has cents": Cubby\'s card prints whole dollars, so a rent or promotion with cents is withheld. Set whole-dollar rates in Cubby.',
      '"not provable": Cubby sent figures the check does not recognize (another fee, a new kind of discount, a new shape). Look at them and fix the setup in Cubby, or teach cubbyPriceFix the new case with a test.',
    ].join('\n'),
  )
  process.exit(1)
}
