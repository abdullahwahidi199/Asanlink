import { ArrowUp, Mail } from 'lucide-react'
import { inbox, whatsapp } from './contactInfo.js'

function Brand() {
  return <div className="footer-brand">
    <div className="logo"><span className="mark" aria-hidden="true"><i /><i /><i /></span>Asan<span>Link</span></div>
    <p>Software products and custom digital solutions built around your business.</p>
    <div className="footer-social">
      <a href={whatsapp} aria-label="WhatsApp">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M12 1a11 11 0 1 1-5.3 20.64L1 23.15l1.54-5.55A11 11 0 0 1 12 1Zm0 1.9a9.1 9.1 0 0 0-7.7 13.96l.22.35-.81 3.27 3.29-.86.34.2A9.1 9.1 0 1 0 12 2.9Z" />
          <path d="M8.4 6.9c.3 0 .55.04.72.43l1.08 2.55c.12.32.05.51-.13.75l-.82 1c-.14.17-.14.32-.02.52a8.16 8.16 0 0 0 3.94 3.35c.27.12.46.1.64-.12l1.16-1.44c.18-.23.4-.28.68-.16l2.46 1.18c.25.13.35.22.33.55-.1 1.62-1.47 2.76-3.19 2.6-3.33-.47-6.49-3.1-8.17-5.88C5.8 9.99 6.34 8.25 7.36 7.27c.3-.29.56-.37 1.04-.37Z" />
        </svg>
      </a>
      <a href={'mailto:' + inbox} aria-label="Email AsanLink"><Mail /></a>
    </div>
  </div>
}

function scrollToTop() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })
}

// About is a disclosure inside the collapsible header navigation.
function openAbout() {
  const toggle = document.querySelector('header .toggle')
  const about = document.querySelector('#navigation [aria-controls="about"]')
  if (toggle.offsetWidth && toggle.getAttribute('aria-expanded') === 'false') toggle.click()
  if (about.getAttribute('aria-expanded') === 'false') about.click()
  about.focus({ preventScroll: true })
  scrollToTop()
}

function backToTop() {
  document.querySelector('header .logo').focus({ preventScroll: true })
  scrollToTop()
}

// Changing tabs doesn't update the URL. Repeat visits won't fire hashchange.
function revisitService(event) {
  if (event.currentTarget.hash !== location.hash || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey) return
  event.preventDefault()
  const tab = document.getElementById(location.hash.slice(1))
  tab.click()
  tab.focus({ preventScroll: true })
  document.getElementById('our-services').scrollIntoView()
}

export default function Footer({ products }) {
  return <footer className="site-footer">
    <div className="container" data-reveal="footer">
      <div className="footer-grid">
        <Brand />
        <nav aria-labelledby="footer-products">
          <h2 id="footer-products">Products</h2>
          {products.map(({ id, slug, name, url }) =>
            <a key={id} href={url || '#product-' + slug}>{name}</a>
          )}
          {!products.length && <a href="#our-products">Our products</a>}
        </nav>
        <nav aria-labelledby="footer-services">
          <h2 id="footer-services">Services</h2>
          <a href="#custom-software" onClick={revisitService}>Custom software development</a>
          <a href="#web-mobile" onClick={revisitService}>Web &amp; mobile applications</a>
        </nav>
        <nav aria-labelledby="footer-company">
          <h2 id="footer-company">Company</h2>
          <button type="button" aria-controls="about" onClick={openAbout}>About us</button>
          <a href="#why-asanlink">Why AsanLink</a>
          <a href="#contact">Contact</a>
          <a href="/login">Sign in</a>
        </nav>
      </div>
      <div className="footer-bar">
        <p>© {new Date().getFullYear()} AsanLink. All rights reserved.</p>
        <button type="button" onClick={backToTop}>
          <span>Back to top</span><ArrowUp />
        </button>
      </div>
    </div>
  </footer>
}
