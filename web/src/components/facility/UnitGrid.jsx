import { reveal } from '../../lib/motion.js'
import UnitCtas from './UnitCtas.jsx'

// Cards fade in one after another, three to a wave.
const CARDS_PER_WAVE = 3
const WAVE_STEP_S = 0.08
const VEHICLE_DELAY_S = 0.1

// One size: its drawing, name and floor area, a line about what it holds, and the two
// ways to ask about it. On a phone the card turns into a row, the drawing small on the
// left, so all seven sizes take about a screen and a half instead of four. The fade-in
// is on a wrapper because the card itself lifts on hover, and a revealed element can no
// longer move.
function UnitCard({ delay, img, alt, title, area, children }) {
  return (
    <div {...reveal(delay)}>
      <div className="group h-full overflow-hidden rounded-[22px] border border-line bg-paper [transition:translate_0.5s_var(--ease-brand),border-color_0.4s] hover:-translate-y-1.5 hover:border-lime-deep max-[600px]:grid max-[600px]:grid-cols-[92px_minmax(0,1fr)] max-[600px]:rounded-[18px]">
        <div className="h-[200px] overflow-hidden bg-white p-4 max-[600px]:h-auto max-[600px]:min-h-[92px] max-[600px]:p-2">
          {/* Fill the box and letterbox the drawing, so its dimension badges stay inside it. */}
          <img
            src={img}
            alt={alt}
            loading="lazy"
            className="h-full w-full object-contain transition-transform duration-[800ms] ease-brand group-hover:-rotate-1 group-hover:scale-[1.06]"
          />
        </div>
        <div className="grid gap-2 px-[22px] pb-[22px] pt-5 max-[600px]:gap-1 max-[600px]:px-3.5 max-[600px]:py-3">
          <div className="flex items-baseline justify-between">
            <h3 className="text-[30px] max-[600px]:text-[22px]">{title}</h3>
            {area && <span className="text-[14px] font-bold text-lime-deep">{area}</span>}
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}

const TEXT = 'text-[15px] text-slate max-[600px]:text-[14px] max-[600px]:leading-snug'

// Size cards for a yard without live prices: every enclosed size, then vehicle parking.
//   sizes       enclosed units from src/lib/units.js
//   vehicleImg  address of the parking illustration
export default function UnitGrid({ sizes, vehicleImg, city, phone }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 max-[600px]:gap-2.5">
      {sizes.map((unit, i) => (
        <UnitCard
          delay={(i % CARDS_PER_WAVE) * WAVE_STEP_S}
          img={unit.img}
          alt={`${unit.id} storage unit illustration`}
          title={unit.label}
          area={`${unit.sqft} sq ft`}
          key={unit.id}
        >
          <p className={TEXT}>
            {unit.compare}. Holds {unit.holds.toLowerCase()}.
          </p>
          <UnitCtas city={city} phone={phone} size={unit.id} />
        </UnitCard>
      ))}
      <UnitCard delay={VEHICLE_DELAY_S} img={vehicleImg} alt="Vehicle parking illustration" title="RV, car & boat">
        <p className={TEXT}>Free up the driveway. Parking for cars, boats, trailers and RVs.</p>
        <UnitCtas city={city} phone={phone} size="vehicle" />
      </UnitCard>
    </div>
  )
}
