import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import publicWebsiteService from '../../services/publicWebsiteService'
import Hero from './Hero.jsx'
import { Solutions } from './solutions.jsx'
import Products from './products.jsx'
import { publishedProducts } from './products.js'
import Services from './services.jsx'
import WhyAsanLink from './why.jsx'
import Contact from './contact.jsx'
import Footer from './footer.jsx'
import { alignAnchor, bindEntrances } from './motion.js'
import styles from './landing.css?inline'

export default function PublicWebsite() {
  const page = useRef(null)
  const initialHash = useRef(window.location.hash)
  const [products, setProducts] = useState([])
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    if (status !== 'loading') return
    const controller = new AbortController()
    const { signal } = controller
    publicWebsiteService.getProjects(signal).then(records => {
      if (signal.aborted) return
      setProducts(publishedProducts(records))
      setStatus('ready')
    }).catch(() => {
      if (!signal.aborted) setStatus('error')
    })
    return () => controller.abort()
  }, [status])

  useLayoutEffect(() => bindEntrances(page.current), [])

  useLayoutEffect(() => {
    if (!initialHash.current || location.hash !== initialHash.current) return
    const events = new AbortController()
    const stop = () => { initialHash.current = '' }
    for (const type of ['pointerdown', 'wheel', 'keydown', 'hashchange']) {
      window.addEventListener(type, stop, { signal: events.signal, passive: true })
    }
    alignAnchor()
    const y = window.scrollY
    document.fonts?.ready.then(() => {
      if (!events.signal.aborted && initialHash.current && window.scrollY === y) alignAnchor()
    })
    return () => events.abort()
  }, [status])

  return <div ref={page}>
    <style>{styles}</style>
    <link rel="canonical" href="https://asanlink.com/" />
    <meta property="og:title" content="AsanLink — Software products and custom development" />
    <meta property="og:description" content="Software products and custom digital solutions built around your business." />
    <main>
      <Hero products={products} />
      <div id="solutions-root"><Solutions products={products} /></div>
      <div id="products-root">
        <Products products={products} status={status} retry={() => setStatus('loading')} />
      </div>
      <div id="services-root"><Services /></div>
      <div id="why-root"><WhyAsanLink /></div>
      <div id="contact-root"><Contact /></div>
    </main>
    <Footer products={products} />
  </div>
}
