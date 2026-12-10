import { reveal } from '../../lib/motion.js'
import { section, wrap } from '../../lib/ui.js'
import Button from '../Button.jsx'
import Icon from '../Icon.jsx'
import SectionHeading from './SectionHeading.jsx'

const VALUES = [
  {
    icon: 'heart-handshake',
    title: 'Customers first',
    body: 'Our team of storage experts is always ready to answer questions and help you choose.',
  },
  {
    icon: 'sparkles',
    title: 'Clean and well kept',
    body: 'Bright, professionally maintained properties with on-site management.',
  },
  {
    icon: 'shield-check',
    title: 'Secure by default',
    body: 'Gated entry, cameras, motion sensors and alarmed units where you need them.',
  },
  {
    icon: 'leaf',
    title: 'Local and flexible',
    body: 'As local business owners we know flexibility matters, so leases stay month to month.',
  },
]

const STAGGER = 0.08

// Where investors should write, and the way on to the locations.
function InvestNote({ email }) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-5 rounded-[22px] bg-paper-2 px-[22px] py-4" {...reveal()}>
      <p>
        For information related to investing, please reach out to our corporate office at{' '}
        <a href={`mailto:${email}`} className="font-bold text-ink underline decoration-lime-deep decoration-2 underline-offset-[3px]">
          {email}
        </a>
        .
      </p>
      <Button href="/locations/" variant="dark">
        Visit a location <Icon name="arrow-right" size={18} />
      </Button>
    </div>
  )
}

// What we stand for: four value cards, then the note for investors.
//   email  the corporate address
export default function AboutValues({ email }) {
  return (
    <section className={section}>
      <div className={wrap}>
        <SectionHeading eyebrow="What we stand for" title="Simple, fast, affordable." highlight={[2]} />
        <div className="grid grid-cols-4 gap-3.5 max-[960px]:grid-cols-2 max-[560px]:grid-cols-[1fr]">
          {VALUES.map((value, i) => (
            <div className="grid content-start gap-2 rounded-[20px] border border-line bg-white px-[22px] py-5" key={value.title} {...reveal(i * STAGGER)}>
              <Icon name={value.icon} size={28} className="text-lime-deep" />
              <h3 className="text-[17px]">{value.title}</h3>
              <p className="text-slate">{value.body}</p>
            </div>
          ))}
        </div>
        <InvestNote email={email} />
      </div>
    </section>
  )
}
