import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useInView } from 'framer-motion'
import { ArrowRight, Check, MousePointerClick, Truck } from 'lucide-react'
import { sizes } from '../data/site.js'
import { parseSize } from '../lib/units.js'
import { ease } from './Motion.jsx'
import './size-picker.css'

const FT = 10 // px per foot before zoom
const UNIT_H = 8 // ft, wall height
const BOX = 1.8 // ft, cardboard box footprint
const GAP = 0.35
const MAX_ITEMS = 110

// Small sizes are zoomed in so a 5x5 still reads, but less than linearly so
// bigger units still look bigger: relative scale stays honest.
const zoomFor = (s) => Math.pow(30 / Math.max(s.w, s.d), 0.38)

// Deterministic pseudo-random so layouts don't jump between renders.
const rand = (i, salt) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

// Fills any footprint the way people actually pack a unit: back rows first and
// fullest, some stacks two high, a few gaps, and a clear walkway at the door.
function layoutBoxes(s) {
  const cols = Math.max(1, Math.floor((s.w - GAP) / (BOX + GAP)))
  const rows = Math.max(1, Math.floor((s.d - GAP) / (BOX + GAP)))
  const aisle = rows >= 4 ? Math.max(1, Math.round(rows * 0.12)) : 0
  const usable = rows - aisle
  const cell = (BOX + GAP) * FT
  const ox = -((cols - 1) * cell) / 2
  const oz = -((rows - 1) * cell) / 2
  const floorY = (UNIT_H * FT) / 2
  const out = []

  for (let r = 0; r < usable && out.length < MAX_ITEMS; r++) {
    for (let c = 0; c < cols && out.length < MAX_ITEMS; c++) {
      const seed = r * 31 + c * 7 + s.w * 3 + s.d
      if (r > 0 && rand(seed, 9) > 0.84) continue
      const tall = rand(seed, 3) > 0.88
      const stack = !tall && r < usable * 0.6 && rand(seed, 6) > 0.5 ? 2 : 1
      let base = floorY
      for (let level = 0; level < stack; level++) {
        const k = out.length
        const h = (tall ? 4.6 : 1.1 + rand(seed + level, 1) * 1.1) * FT
        out.push({
          key: k,
          x: ox + c * cell + (rand(seed, 11) - 0.5) * 0.25 * FT,
          z: oz + r * cell + (rand(seed, 12) - 0.5) * 0.25 * FT,
          y: base - h / 2,
          rot: tall ? 0 : (rand(seed + level, 13) - 0.5) * 9,
          w: (BOX - rand(seed + level, 2) * 0.35) * FT,
          d: (BOX - rand(seed + level, 4) * 0.35) * FT,
          h,
          tone: tall ? 'tall' : rand(seed + level, 5) > 0.82 ? 'brand' : 'kraft',
          delay: 0.25 + Math.min(r * 0.06 + c * 0.03, 1.4) + level * 0.18,
        })
        base -= h
      }
    }
  }
  return out
}

function Face({ w, h, transform, className }) {
  return <div className={`face ${className}`} style={{ width: w, height: h, left: -w / 2, top: -h / 2, transform }} />
}

// A cuboid with the three faces this camera can see.
function Block({ w, h, d, x = 0, y = 0, z = 0, className = '' }) {
  return (
    <div className={`block ${className}`} style={{ transform: `translate3d(${x}px, ${y}px, ${z}px)` }}>
      <Face className="b-top" w={w} h={d} transform={`rotateX(90deg) translateZ(${h / 2}px)`} />
      <Face className="b-front" w={w} h={h} transform={`translateZ(${d / 2}px)`} />
      <Face className="b-right" w={d} h={h} transform={`rotateY(90deg) translateZ(${w / 2}px)`} />
    </div>
  )
}

// Vehicle sized to the space: car, boat on a trailer, or RV.
function Vehicle({ s }) {
  const floorY = (UNIT_H * FT) / 2
  const wheel = (x, z, r = 1.2) => (
    <Block key={`${x}-${z}`} className="wheel" w={0.9 * FT} h={r * 2 * FT} d={r * 2 * FT} x={x} y={floorY - r * FT} z={z} />
  )

  if (s.vehicle === 'car') {
    const L = Math.min(s.d - 3, 15) * FT
    const W = 6 * FT
    return (
      <>
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => wheel((sx * W) / 2.4, (sz * L) / 3, 1)))}
        <Block className="car" w={W} h={2.8 * FT} d={L} y={floorY - 2.4 * FT} />
        <Block className="car-cab" w={W * 0.9} h={2.2 * FT} d={L * 0.48} y={floorY - 4.9 * FT} z={-L * 0.06} />
      </>
    )
  }
  if (s.vehicle === 'boat') {
    const L = Math.min(s.d - 5, 26) * FT
    const W = 7.5 * FT
    return (
      <>
        {[-1, 1].flatMap((sx) => [-L * 0.08, L * 0.12].map((z) => wheel((sx * W) / 2.6, z, 1)))}
        <Block className="trailer" w={W * 0.8} h={0.5 * FT} d={L + 4 * FT} y={floorY - 2.2 * FT} z={2 * FT} />
        <Block className="hull" w={W} h={3.6 * FT} d={L} y={floorY - 4.3 * FT} />
        <Block className="boat-cab" w={W * 0.7} h={2.6 * FT} d={L * 0.3} y={floorY - 7.4 * FT} z={-L * 0.05} />
      </>
    )
  }
  const L = Math.min(s.d - 4, 38) * FT
  const W = 8 * FT
  return (
    <>
      {[-1, 1].flatMap((sx) => [-L * 0.32, -L * 0.2, L * 0.3].map((z) => wheel((sx * W) / 2.3, z)))}
      <Block className="rv" w={W} h={10 * FT} d={L} y={floorY - 6.4 * FT} />
    </>
  )
}

function ParkingBay({ s, W, D, H }) {
  const floorY = H / 2
  return (
    <>
      <Face className="lot" w={W + 4 * FT} h={D + 4 * FT} transform={`rotateX(-90deg) translateZ(${floorY}px)`} />
      {/* painted stall lines and a wheel stop */}
      {[-1, 1].map((sx) => (
        <Face
          key={sx}
          className="stall-line"
          w={4}
          h={D}
          transform={`translate3d(${(sx * W) / 2}px, ${floorY - 0.5}px, 0) rotateX(90deg)`}
        />
      ))}
      <Block className="wheel-stop" w={W * 0.5} h={0.5 * FT} d={0.7 * FT} y={floorY - 0.25 * FT} z={-D / 2 + 1.5 * FT} />

      <div className="drive-in" key={s.id} style={{ '--from': `${D * 1.4}px` }}>
        <Vehicle s={s} />
      </div>

      {/* boom gate at the entrance: lifts, lets the vehicle in, drops */}
      <Block className="gate-post" w={1 * FT} h={4 * FT} d={1 * FT} x={W / 2 + 1.2 * FT} y={floorY - 2 * FT} z={D / 2 + 2 * FT} />
      <div
        className="gate-arm-pivot"
        style={{ transform: `translate3d(${W / 2 + 1.2 * FT}px, ${floorY - 3.6 * FT}px, ${D / 2 + 2 * FT}px)` }}
      >
        <div key={s.id} className="gate-arm" style={{ width: W + 2.4 * FT }} />
      </div>
    </>
  )
}

function Crate({ size, open, onToggle }) {
  const s = size || sizes[2]
  const parking = s.kind === 'parking'
  const boxes = useMemo(() => (parking ? [] : layoutBoxes(s)), [s, parking])
  const W = s.w * FT
  const D = s.d * FT
  const H = UNIT_H * FT
  const zoom = zoomFor(s)
  const person = 6 * FT

  return (
    <div className={`crate-stage ${open ? 'is-open' : ''} ${parking ? 'is-parking' : ''}`}>
      <div className="crate-beam" aria-hidden="true" />
      <div className="crate-shadow" style={{ width: (W + D) * 0.9 * zoom }} aria-hidden="true" />
      {!parking && (
        <button className="crate-hit" onClick={onToggle} aria-label={open ? 'Close the container' : 'Open the container'} />
      )}
      <div className="world-wrap">
        <div className="world" style={{ transform: `rotateX(-26deg) rotateY(-38deg) scale3d(${zoom},${zoom},${zoom})` }}>
          {parking ? (
            <ParkingBay s={s} W={W} D={D} H={H} />
          ) : (
            <>
              {/* floor + far walls */}
              <Face className="floor" w={W} h={D} transform={`rotateX(-90deg) translateZ(${H / 2}px)`} />
              <Face className="wall far back" w={W} h={H} transform={`rotateY(180deg) translateZ(${D / 2}px)`} />
              <Face className="wall far left" w={D} h={H} transform={`rotateY(-90deg) translateZ(${W / 2}px)`} />

              {/* cargo */}
              {size &&
                boxes.map((b) => (
                  <div
                    key={`${s.id}-${b.key}`}
                    className="cargo"
                    style={{ transform: `translate3d(${b.x}px, ${b.y}px, ${b.z}px) rotateY(${b.rot}deg)` }}
                  >
                    <div className={`cargo-drop ${b.tone}`} style={{ animationDelay: `${b.delay}s` }}>
                      <Face className="c-top" w={b.w} h={b.d} transform={`rotateX(90deg) translateZ(${b.h / 2}px)`} />
                      <Face className="c-front" w={b.w} h={b.h} transform={`translateZ(${b.d / 2}px)`} />
                      <Face className="c-right" w={b.d} h={b.h} transform={`rotateY(90deg) translateZ(${b.w / 2}px)`} />
                    </div>
                  </div>
                ))}

              {/* near walls go glassy once the lid is up */}
              <Face className="wall near front" w={W} h={H} transform={`translateZ(${D / 2}px)`} />
              <Face className="wall near right" w={D} h={H} transform={`rotateY(90deg) translateZ(${W / 2}px)`} />

              {/* the lid, hinged along the left top edge so it stays short on long units */}
              <div
                className="lid"
                style={{
                  width: W,
                  height: D,
                  left: 0,
                  top: 0,
                  transform: `translate3d(${-W / 2}px, ${-H / 2}px, ${-D / 2}px) rotateZ(${open ? -118 : 0}deg) rotateX(90deg)`,
                }}
              >
                <span className="lid-label">GREENS</span>
              </div>
            </>
          )}

          {/* dimension labels painted on the ground */}
          <div className="dim" style={{ transform: `translate3d(0, ${H / 2}px, ${D / 2 + 16}px) rotateX(90deg)` }}>
            {s.w} ft
          </div>
          <div
            className="dim"
            style={{ transform: `translate3d(${W / 2 + 16}px, ${H / 2}px, 0) rotateX(90deg) rotateZ(-90deg)` }}
          >
            {s.d} ft
          </div>

          {/* 6 ft person for scale */}
          <div
            className="person"
            style={{
              height: person,
              width: person * 0.34,
              transform: `translate3d(${-W / 2 - 22}px, ${H / 2 - person / 2}px, ${D / 2 + 8}px) rotateY(38deg)`,
            }}
            aria-hidden="true"
          >
            <svg viewBox="0 0 20 60" preserveAspectRatio="none">
              <circle cx="10" cy="5" r="4.6" />
              <path d="M4 12h12l2 22h-3l-1 26h-4l-1-18-1 18H5L4 34H2z" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function SizePicker({ initial = null, compact = false }) {
  const ref = useRef(null)
  const inView = useInView(ref, { amount: 0.45, once: true })
  const [open, setOpen] = useState(false)

  // Any "WxD" (or "WxD-parking") works, even if it isn't in the standard list.
  const options = useMemo(() => {
    const custom = initial && !sizes.some((s) => s.id === initial) ? parseSize(initial) : null
    return custom ? [...sizes, custom] : sizes
  }, [initial])
  const [selected, setSelected] = useState(options.some((s) => s.id === initial) ? initial : null)

  useEffect(() => {
    if (!inView) return
    const t = setTimeout(() => setOpen(true), 450)
    return () => clearTimeout(t)
  }, [inView])

  const size = options.find((s) => s.id === selected) || null

  return (
    <div ref={ref} className={`size-picker ${compact ? 'compact' : ''}`}>
      <div className="sp-stage-col">
        <Crate size={size} open={open} onToggle={() => setOpen((o) => !o)} />

        <motion.div
          className="sp-chips"
          role="radiogroup"
          aria-label="Unit size"
          initial="shut"
          animate={open ? 'out' : 'shut'}
          transition={{ staggerChildren: 0.07, delayChildren: 0.35 }}
        >
          {options.map((s) => (
            <motion.button
              key={s.id}
              role="radio"
              aria-checked={selected === s.id}
              className={`sp-chip ${selected === s.id ? 'on' : ''} ${s.kind === 'parking' ? 'parking' : ''}`}
              onClick={() => {
                setOpen(true)
                setSelected(s.id)
              }}
              variants={{
                shut: { y: -150, scale: 0.3, opacity: 0 },
                out: { y: 0, scale: 1, opacity: 1 },
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.94 }}
            >
              <span className="sp-chip-size">{s.label}</span>
              <span className="sp-chip-tier">{s.tier}</span>
            </motion.button>
          ))}
        </motion.div>
      </div>

      <div className="sp-panel">
        <AnimatePresence mode="wait">
          {!size ? (
            <motion.div
              key="prompt"
              className="sp-prompt"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5, ease }}
            >
              <span className="chip">
                <MousePointerClick size={16} /> {open ? 'The lid is open' : 'Opening…'}
              </span>
              <h3 className="h-md">Pick a size. Watch it fill.</h3>
              <p className="lede">
                Every size pops out of the container. Choose one and we'll scale the unit to real proportions, load
                it up, and tell you exactly what fits.
              </p>
              <div className="sp-mini-legend">
                <span><i className="swatch kraft" /> Moving boxes</span>
                <span><i className="swatch tall" /> Furniture & appliances</span>
                <span><i className="swatch person" /> 6 ft person for scale</span>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={size.id}
              className="sp-detail"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.55, ease }}
            >
              <div className="sp-detail-head">
                <span className="chip">{size.kind === 'parking' ? 'Vehicle parking' : `${size.tier} unit`}</span>
                <h3 className="sp-big">
                  {size.w}
                  <span>×</span>
                  {size.d}
                </h3>
                <p className="sp-compare">{size.compare}</p>
              </div>
              <dl className="sp-stats">
                {size.stats.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>
                      {k === 'Move with' && <Truck size={15} />} {v}
                    </dd>
                  </div>
                ))}
              </dl>
              {!compact && <p className="sp-copy">{size.copy}</p>}
              <ul className="sp-fits">
                {size.fits.map((f, i) => (
                  <motion.li
                    key={f}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.25 + i * 0.07, duration: 0.5, ease }}
                  >
                    <Check size={16} /> {f}
                  </motion.li>
                ))}
              </ul>
              <div className="sp-cta">
                <Link to={`/locations?size=${size.id}`} className="btn">
                  Find a {size.label} near you <ArrowRight size={18} />
                </Link>
                {compact && (
                  <Link to="/size-guide" className="btn ghost">
                    Full size guide
                  </Link>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
