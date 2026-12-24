import { SEARCH_PARAM } from '../lib/nearby.js'
import { cx, srOnly } from '../lib/ui.js'
import Button from './Button.jsx'
import Icon from './Icon.jsx'

// Location search. It works as a plain form (GET /locations/?near=…); src/scripts/search.js
// adds live results, "Near me" and jumping straight to a single match.
//
// With the script the text box is a combobox: the results under it are a list the
// arrow keys move through, Enter opens the chosen one and Escape puts the list away.
// The script finds its parts by data-search, search-field, search-results (the panel),
// data-search-heading, the listbox inside the panel, data-search-empty,
// data-search-status, search-msg and data-near-me, and adds "focus" to the field while
// the input has the cursor.
//   id  id of the input, when a page prints more than one search box

const FIELD =
  'search-field flex items-center gap-2 rounded-full border border-line bg-white py-[7px] pl-5 pr-[7px] text-ink ' +
  'shadow-[0_6px_20px_rgba(18,20,24,0.08)] [transition:box-shadow_0.15s,border-color_0.15s] ' +
  '[&.focus]:border-lime-deep [&.focus]:shadow-[0_0_0_4px_rgba(144,201,0,0.28)] ' +
  'max-[640px]:flex-wrap max-[640px]:rounded-[26px] max-[640px]:py-2 max-[640px]:pl-2 max-[640px]:pr-2'
// The placeholder is in the slate grey: anything lighter is too faint to read on white.
const INPUT = 'h-12 min-w-0 flex-1 border-0 bg-transparent text-[17px] outline-none placeholder:text-slate'
// The larger box: a taller field, bigger words and a bigger button.
const FIELD_LG = 'py-[9px] pl-7 pr-[9px] max-[640px]:py-2.5 max-[640px]:pl-2.5 max-[640px]:pr-2.5'
const INPUT_LG = 'h-[60px] text-[19px]'
const BUTTON_LG = 'h-[62px] px-8 text-[16.5px]'
const NEAR_ME =
  'near-me inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-slate [transition:background_0.15s] hover:bg-paper'
const PANEL =
  'search-results absolute inset-x-0 top-[calc(100%_+_10px)] rounded-card border border-line bg-white p-2 text-ink shadow-[0_18px_44px_rgba(18,20,24,0.16)]'
const HEADING = 'px-3.5 pb-1 pt-2.5 text-[13px] font-semibold text-slate'
const NO_MATCH = 'p-3.5 text-[15px] text-slate'
// What the location search has to say. Dark ink for a plain note; the script sets
// data-tone to "error" when something went wrong, which turns it dark red. It sits on a
// white label of its own, as wide as its words: the box is over a dark photo on the home
// page, where dark words alone could not be read (12/18/2026). Empty, it is not there.
const MESSAGE =
  'search-msg mt-2.5 w-fit rounded-[10px] bg-white px-3 py-1.5 text-[14px] font-medium text-ink empty:hidden data-[tone=error]:text-[#8a1f1f] [&_a]:font-bold [&_a]:underline'

// size  'md' (default) or 'lg', the larger box that fills its column on the home page
export default function SearchBox({ id = 'loc-q', size = 'md' }) {
  const lg = size === 'lg'
  const listId = `${id}-results`
  return (
    <form className={cx('search relative z-10 w-full', lg ? 'max-w-none' : 'max-w-[720px]')} role="search" action="/locations/" method="get" data-search="">
      <div className={cx(FIELD, lg && FIELD_LG)}>
        <Icon name="search" size={lg ? 24 : 20} className="flex-none text-slate max-[640px]:ml-2.5" />
        <label className={srOnly} htmlFor={id}>
          City or ZIP code
        </label>
        <input
          id={id}
          name={SEARCH_PARAM}
          placeholder="City or ZIP, e.g. Temecula or 92026"
          data-short-placeholder="City or ZIP code"
          autoComplete="off"
          enterKeyHint="search"
          role="combobox"
          aria-expanded="false"
          aria-controls={listId}
          aria-autocomplete="list"
          className={cx(INPUT, lg && INPUT_LG)}
        />
        {/* aria-label: on phones the "Near me" text is hidden and only the icon shows. */}
        <button type="button" className={NEAR_ME} data-near-me="" aria-label="Find storage near me">
          <Icon name="locate-fixed" size={18} />
          <span className="max-[640px]:hidden">Near me</span>
        </button>
        {/* data-bar-twin: the phone bar's own Find storage waits while this one is on screen. */}
        <Button type="submit" className={cx('max-[640px]:w-full max-[640px]:justify-center', lg && BUTTON_LG)} data-bar-twin="">
          Find storage <Icon name="arrow-right" size={18} />
        </Button>
      </div>
      {/* The panel under the box. The rows are built in src/scripts/search.js, with
          their classes; the line above them says what they are nearest to. */}
      <div className={PANEL} hidden>
        <p className={HEADING} data-search-heading="" hidden></p>
        <ul id={listId} role="listbox" aria-label="Locations"></ul>
        <p className={NO_MATCH} data-search-empty="" hidden></p>
      </div>
      {/* Read out by screen readers as the results change: "3 facilities found". */}
      <p className={srOnly} role="status" data-search-status=""></p>
      <p className={MESSAGE} role="status"></p>
    </form>
  )
}
