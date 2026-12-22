// Runs a change to the page and keeps what the visitor is reading where it was. Chrome and
// Android do this by themselves (scroll anchoring); Safari does not, so on an iPhone the live
// prices pushed a section someone had just been sent to ("#reviews") off the screen.
const AT_TOP_PX = 50
// A section a link leads to stops this close to the top, or closer (scroll margins).
const READING_LINE_PX = 140

export function keepPlace(change) {
  const native = CSS.supports('overflow-anchor', 'auto')
  const sections = native || window.scrollY < AT_TOP_PX ? [] : [...document.querySelectorAll('main > section')]
  // The section being read: the first one that reaches below the top of the screen.
  const mark = sections.find((section) => section.getBoundingClientRect().bottom > READING_LINE_PX)
  const before = mark?.getBoundingClientRect().top
  change()
  const moved = mark ? mark.getBoundingClientRect().top - before : 0
  if (moved && before <= READING_LINE_PX) window.scrollBy(0, moved)
}
