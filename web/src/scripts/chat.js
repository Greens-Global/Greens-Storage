// Swivl's chat, the one the old site had ("Chat with Greens Storage"). Every page loads this
// except the checkout and Pay Bill (`chat={false}` in src/layouts/Base.astro), so that nothing
// covers a payment. Swivl draws the chat in its own shadow root, #swivlRoot; what people are
// told and asked there is set in Swivl, not here. This file:
//   - starts it once the page is ready: its script is about 1.6 MB and must not hold a page up
//   - gives it our colors, font and buttons (src/styles/chat.css)
//   - on a phone, lifts its button above our bar with Call and Sizes and prices (PhoneBar.jsx)
//   - keeps its "How can we help?" card closed for the visit once somebody closes it; Swivl
//     itself shows the card again on every page
// If Swivl does not answer, the page is simply without a chat. The phone menu and the list of
// facilities to call hide the chat while they are open (src/styles/global.css).
import look from '../styles/chat.css?inline'

const LOADER = 'https://embed.swivl.chat'
const CHAT = { phone: '824', computer: '823' }
// Where our bar at the bottom of the screen shows. Swivl's own limit for a phone is 550px; in
// between, its wide chat bar would cover ours.
const HAS_PHONE_BAR = '(max-width: 760px)'
const CLOSED_KEY = 'gs-chat-card-closed'
const LATEST_START_MS = 3000

// Up from wherever Swivl puts them: on a real phone it places the button from the top of a box
// that moves, elsewhere from the bottom of the screen. Only while the chat is closed; open, the
// button waits behind it.
const ABOVE_PHONE_BAR = `@media ${HAS_PHONE_BAR} {
  .sce-isClosed .sce-Dot, .sce-isClosed .sce-CTAView { translate: 0 calc(-68px - env(safe-area-inset-bottom)); }
}`
const NO_CARD = '.sce-CTAView { display: none !important; }'

// Storage can be blocked: the card then comes back on the next page, as Swivl made it.
function cardWasClosed() {
  try {
    return sessionStorage.getItem(CLOSED_KEY) !== null
  } catch {
    return false
  }
}
function rememberClosed() {
  try {
    sessionStorage.setItem(CLOSED_KEY, '1')
  } catch {
    // Nothing to do: it is closed on this page all the same.
  }
}

function fitToPage(root) {
  const style = document.createElement('style')
  const write = () => (style.textContent = [look, ABOVE_PHONE_BAR, cardWasClosed() ? NO_CARD : ''].join('\n'))
  write()
  root.shadowRoot.append(style)
  // The Back button can bring back a page as it was left, from before the card was closed.
  window.addEventListener('pageshow', write)
  root.shadowRoot.addEventListener('click', (event) => event.target.closest?.('.sce-ctaClose') && rememberClosed(), true)
}

// Swivl adds #swivlRoot to the page a moment after it is started.
function whenDrawn(run) {
  const find = () => {
    const root = document.getElementById('swivlRoot')
    if (root?.shadowRoot) run(root)
    return Boolean(root?.shadowRoot)
  }
  if (find()) return
  const watch = new MutationObserver(() => find() && watch.disconnect())
  watch.observe(document.body, { childList: true })
}

function start() {
  const script = document.createElement('script')
  script.src = LOADER
  script.addEventListener('load', () => {
    if (!window.Swivl) return
    whenDrawn(fitToPage)
    window.Swivl.embed(window.matchMedia(HAS_PHONE_BAR).matches ? CHAT.phone : CHAT.computer)
  })
  document.head.append(script)
}

// Safari has no requestIdleCallback.
const whenIdle = () => (window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: LATEST_START_MS }) : setTimeout(start, 500))
if (document.readyState === 'complete') whenIdle()
else window.addEventListener('load', whenIdle, { once: true })
