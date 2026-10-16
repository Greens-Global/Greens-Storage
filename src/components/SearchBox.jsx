import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, LocateFixed, MapPin, Search } from 'lucide-react'
import { findLocations, locations } from '../data/site.js'
import { ease } from './Motion.jsx'
import './search.css'

const miles = ([a, b], [c, d]) => {
  const r = (x) => (x * Math.PI) / 180
  const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2
  return 3958.8 * 2 * Math.asin(Math.sqrt(h))
}

export default function SearchBox({ size = 'lg' }) {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [focus, setFocus] = useState(false)
  const [locating, setLocating] = useState(false)
  const [msg, setMsg] = useState('')
  const results = q ? findLocations(q) : []

  const nearMe = () => {
    if (!navigator.geolocation) return setMsg('Location is not available in this browser.')
    setLocating(true)
    setMsg('')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const here = [coords.latitude, coords.longitude]
        const nearest = [...locations].sort((a, b) => miles(here, a.coords) - miles(here, b.coords))[0]
        setLocating(false)
        nav(`/locations/${nearest.slug}`)
      },
      () => {
        setLocating(false)
        setMsg('We could not get your location. Try a city or ZIP instead.')
      },
      { timeout: 8000 },
    )
  }

  return (
    <form
      className={`search ${size}`}
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        if (results.length === 1) nav(`/locations/${results[0].slug}`)
        else nav(`/locations${q ? `?q=${encodeURIComponent(q)}` : ''}`)
      }}
    >
      <div className={`search-field ${focus ? 'focus' : ''}`}>
        <Search size={20} className="search-ico" />
        <label className="sr-only" htmlFor="loc-q">
          City or ZIP code
        </label>
        <input
          id="loc-q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setFocus(true)}
          onBlur={() => setTimeout(() => setFocus(false), 150)}
          placeholder="City or ZIP, e.g. Temecula or 92026"
          autoComplete="off"
        />
        <button type="button" className="near-me" onClick={nearMe} disabled={locating}>
          <LocateFixed size={18} className={locating ? 'spin' : ''} />
          <span>{locating ? 'Locating…' : 'Near me'}</span>
        </button>
        <button type="submit" className="btn">
          Find storage <ArrowRight size={18} />
        </button>
      </div>

      <AnimatePresence>
        {focus && q && (
          <motion.ul
            className="search-results"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease }}
          >
            {results.length ? (
              results.map((l) => (
                <li key={l.slug}>
                  <button type="button" onMouseDown={() => nav(`/locations/${l.slug}`)}>
                    <MapPin size={16} />
                    <span>
                      <strong>Greens Storage {l.city}</strong>
                      <small>
                        {l.address}, {l.cityLine}
                      </small>
                    </span>
                    <ArrowRight size={16} className="go" />
                  </button>
                </li>
              ))
            ) : (
              <li className="none">No location matches “{q}”. Press Enter to see all five.</li>
            )}
          </motion.ul>
        )}
      </AnimatePresence>
      {msg && <p className="search-msg">{msg}</p>}
    </form>
  )
}
