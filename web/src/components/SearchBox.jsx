import { srOnly } from '../lib/ui.js'
import Button from './Button.jsx'
import Icon from './Icon.jsx'

// Location search. It works as a plain form (GET /locations/?q=…); src/scripts/search.js
// adds live results, "Near me" and jumping straight to a single match. The script finds
// its parts by data-search, search-field, search-results, search-msg and data-near-me,
// and adds "focus" to the field while the input has the cursor.
//   id  id of the input, when a page prints more than one search box
export default function SearchBox({ id = 'loc-q' }) {
  return (
    <form className="search relative z-10 w-full max-w-[720px]" role="search" action="/locations/" method="get" data-search="">
      <div
        className={
          'search-field flex items-center gap-2 rounded-full border border-line bg-white py-[7px] pl-5 pr-[7px] text-ink ' +
          'shadow-[0_16px_44px_rgba(18,20,24,0.12),0_0_0_0_rgba(141,198,63,0)] [transition:box-shadow_0.4s_var(--ease-brand)] ' +
          '[&.focus]:shadow-[0_16px_44px_rgba(18,20,24,0.12),0_0_0_4px_rgba(141,198,63,0.55)] ' +
          'max-[640px]:flex-wrap max-[640px]:rounded-3xl max-[640px]:py-2 max-[640px]:pl-2 max-[640px]:pr-2'
        }
      >
        <Icon name="search" size={20} className="flex-none text-slate max-[640px]:ml-2.5" />
        <label className={srOnly} htmlFor={id}>
          City or ZIP code
        </label>
        <input
          id={id}
          name="q"
          placeholder="City or ZIP, e.g. Temecula or 92026"
          data-short-placeholder="City or ZIP code"
          autoComplete="off"
          className="h-12 min-w-0 flex-1 border-0 bg-transparent text-[17px] outline-none placeholder:text-[#8f949d]"
        />
        {/* aria-label: on phones the "Near me" text is hidden and only the icon shows. */}
        <button
          type="button"
          className="near-me inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-slate [transition:background_0.3s] hover:bg-paper"
          data-near-me=""
          aria-label="Find storage near me"
        >
          <Icon name="locate-fixed" size={18} />
          <span className="max-[640px]:hidden">Near me</span>
        </button>
        <Button type="submit" className="max-[640px]:w-full max-[640px]:justify-center">
          Find storage <Icon name="arrow-right" size={18} />
        </Button>
      </div>
      {/* The rows are built in src/scripts/search.js, with their classes. */}
      <ul
        className="search-results absolute inset-x-0 top-[calc(100%_+_10px)] animate-[fade-up_0.3s_var(--ease-brand)_both] rounded-[20px] bg-white p-2 text-ink shadow-[0_24px_60px_rgba(0,0,0,0.25)]"
        hidden
      ></ul>
      <p className="search-msg mt-2.5 text-[14px] text-[#ffd27a]" hidden></p>
    </form>
  )
}
