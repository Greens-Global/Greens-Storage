// Reads every facility's live unit list from Cubby and runs it through the same rule the
// pages use (liveRows in src/lib/cubbyUnits.js). Fails when any unit would show no price,
// which means Cubby sent a figure the check cannot prove (a different fee, a new kind of
// discount, a new shape): the site then lists that unit with no price rather than a wrong
// one, and this tells a person the same day. Run daily by
// .github/workflows/cubby-prices.yml, or from web/:
//   node tools/check-cubby-prices.mjs
// The storefront key is PUBLIC_CUBBY_KEY when set, else the one the live site prints on
// its checkout page (it is public: every visitor's browser sends it).
import { ADMIN_FEE } from '../src/data/brand.js'
import { cleanCubbyKey } from '../src/lib/cubby.js'
import { liveRows } from '../src/lib/cubbyUnits.js'
import { locations } from '../src/lib/site.js'

const SITE = process.env.SITE_URL || 'https://dev.greensstorage.com'
const API = 'https://api.cubbystorage.com/sf'

async function storefrontKey() {
  const set = cleanCubbyKey(process.env.PUBLIC_CUBBY_KEY)
  if (set) return set
  const page = await fetch(`${SITE}/checkout/`)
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
  // Words only, no counts: this repository and its run logs are public.
  const { withheld } = liveRows(await response.json(), ADMIN_FEE * 100)
  if (withheld.length) {
    problems += withheld.length
    console.error(`${l.city}: NO price shown for ${withheld.map((r) => `${r.size} ${r.detail}`).join('; ')}`)
  } else console.log(`${l.city}: every price proved`)
}

if (problems) {
  console.error(
    [
      '',
      'Some units show no price on the site.',
      'Cubby sent figures the check does not recognize (another fee, a new kind of discount, a new shape). Look at them and fix the setup in Cubby, or teach provePrice (src/lib/cubbyUnits.js) the new case with a test.',
    ].join('\n'),
  )
  process.exit(1)
}
