import { useLayoutEffect, useRef } from 'react'

import Hero from './Hero.jsx'
import { Solutions } from './solutions.jsx'
import Products from './products.jsx'
import Services from './services.jsx'
import WhyAsanLink from './why.jsx'
import Contact from './contact.jsx'
import Footer from './footer.jsx'
import { alignAnchor, bindEntrances } from './motion.js'
import styles from './landing.css?inline'

export default function PublicWebsite() {
  const page = useRef(null)

  useLayoutEffect(() => bindEntrances(page.current), [])

  useLayoutEffect(() => {
    const hash = window.location.hash
    if (!hash) return
    alignAnchor()
    const y = window.scrollY
    let active = true
    document.fonts?.ready.then(() => {
      if (active && window.location.hash === hash && window.scrollY === y) alignAnchor()
    })
    return () => { active = false }
  }, [])

  return <div ref={page}>
    <style>{styles}</style>
    <link rel="canonical" href="https://asanlink.com/" />
    <meta property="og:title" content="AsanLink — Software products and custom development" />
    <meta property="og:description" content="Software products and custom digital solutions built around your business." />
    <main>
      <Hero />
      <div id="solutions-root"><Solutions /></div>
      <div id="products-root"><Products /></div>
      <div id="services-root"><Services /></div>
      <div id="why-root"><WhyAsanLink /></div>
      <div id="contact-root"><Contact /></div>
    </main>
    <Footer />
  </div>
}
