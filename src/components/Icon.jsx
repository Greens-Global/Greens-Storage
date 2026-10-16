import {
  BellRing, Box, Briefcase, Building2, CalendarDays, Caravan, Cctv, Clock, KeyRound,
  MousePointerClick, Ruler, ShieldCheck, Thermometer, Truck,
} from 'lucide-react'

// Explicit map keeps the bundle to the icons the content actually names.
const map = {
  BellRing, Box, Briefcase, Building2, CalendarDays, Caravan, Cctv, Clock, KeyRound,
  MousePointerClick, Ruler, ShieldCheck, Thermometer, Truck,
}

export default function Icon({ name, ...props }) {
  const C = map[name] || Box
  return <C aria-hidden="true" {...props} />
}
