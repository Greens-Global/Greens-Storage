import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, MotionConfig } from 'framer-motion'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import { ScrollTrigger, scrollToTop, startSmoothScroll } from './lib/smooth.js'
import Home from './pages/Home.jsx'
import Locations from './pages/Locations.jsx'
import Facility from './pages/Facility.jsx'
import StorageTypes from './pages/StorageTypes.jsx'
import SizeGuide from './pages/SizeGuide.jsx'
import Faq from './pages/Faq.jsx'
import About from './pages/About.jsx'
import Contact from './pages/Contact.jsx'
import NotFound from './pages/NotFound.jsx'

export default function App() {
  const location = useLocation()

  useEffect(() => startSmoothScroll(), [])

  return (
    <MotionConfig reducedMotion="user">
      <Header />
      <AnimatePresence
        mode="wait"
        onExitComplete={() => {
          scrollToTop()
          requestAnimationFrame(() => ScrollTrigger.refresh())
        }}
      >
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<Home />} />
          <Route path="/locations" element={<Locations />} />
          <Route path="/locations/:slug" element={<Facility />} />
          <Route path="/storage-types" element={<StorageTypes />} />
          <Route path="/storage-types/:slug" element={<StorageTypes />} />
          <Route path="/size-guide" element={<SizeGuide />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AnimatePresence>
      <Footer />
    </MotionConfig>
  )
}
