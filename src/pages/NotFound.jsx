import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Page } from '../components/Motion.jsx'
import PageHero from '../components/PageHero.jsx'
import './pages.css'

export default function NotFound() {
  return (
    <Page>
      <PageHero
        eyebrow="404"
        title="This unit is empty."
        highlight={[3]}
        lede="The page you were looking for isn't here. Let's get you back to somewhere useful."
      >
        <Link to="/" className="btn">
          Back home <ArrowRight size={18} />
        </Link>
      </PageHero>
    </Page>
  )
}
