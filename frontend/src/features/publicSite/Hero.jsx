import { useLayoutEffect, useRef } from 'react'
import { ArrowRight, ArrowUpRight, ChevronDown, LayoutGrid, Menu, Moon, Sun, X } from 'lucide-react'

import { useTheme } from '../../context/ThemeContext'
import { mountGlobe } from './globe.js'
import { heroMotion } from './hero-motion.js'
import { bindNavigation } from './navigation.js'
import { ProductLinks, ServiceLinks } from './OfferingLinks.jsx'

function Startup() {
  return (
    <div className="startup" aria-hidden="true" hidden>
      <div className="startup-symbol">
        <div className="startup-mark"></div>
        <svg viewBox="0 0 1200 1200" fill="currentColor">
          <g transform="scale(12.69706937565685) translate(-2.7455007765028228 -2.744500372144911)">
            <g fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round">
              <path pathLength="1" d="M17 74 Q17 47 49 26 Q61 18 72 13"/>
              <path pathLength="1" d="M26 16 Q67 31 89 62"/>
              <path pathLength="1" d="M83 25 Q60 72 27 85"/>
              <path pathLength="1" d="M85 71 Q38 64 12 35"/>
            </g>
            <circle cx="25.884" cy="47.311" r="4.675"/>
            <circle cx="48.984" cy="26.41" r="4.675"/>
            <circle cx="56.547" cy="63.673" r="4.675"/>
          </g>
        </svg>
      </div>
    </div>
  )
}

// Skip the opening sequence on deep links and on the first interaction.
// A slow model or font request must never keep the page covered.
function startIntro(signal) {
  const root = document.documentElement
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  if (location.hash || reduced.matches || document.hidden) return
  const events = new AbortController()
  const options = { signal: events.signal, passive: true }
  root.dataset.intro = 'pending'
  const show = setTimeout(() => { root.dataset.intro = 'loading' }, 220)
  const limit = setTimeout(skip, 2500)
  function finish(animate) {
    events.abort()
    clearTimeout(show)
    clearTimeout(limit)
    if (animate && root.dataset.intro === 'loading') root.dataset.intro = 'handoff'
    else delete root.dataset.intro
  }
  function skip() { finish(false) }
  for (const type of ['scroll', 'pointerdown', 'keydown', 'focusin', 'hashchange', 'pagehide']) {
    window.addEventListener(type, skip, options)
  }
  reduced.addEventListener('change', skip, options)
  document.addEventListener('hero-ready', () => finish(true), options)
  signal.addEventListener('abort', skip, { once: true })
}

export default function Hero({ products }) {
  const heroRef = useRef(null)
  const { theme, toggleTheme } = useTheme()

  useLayoutEffect(() => {
    const hero = heroRef.current
    const controller = new AbortController()
    const { signal } = controller
    bindNavigation(hero, signal)
    startIntro(signal)
    const opening = heroMotion(hero, signal)
    const globe = mountGlobe(hero.querySelector('.sky'), { signal, opening })
      .catch(error => {
        if (!signal.aborted) console.warn('Globe unavailable', error)
      })
    const fonts = [400, 500, 700].map(weight => document.fonts?.load(weight + ' 1em Ubuntu'))
    Promise.all([globe, Promise.allSettled(fonts)]).then(([renderer]) => {
      if (signal.aborted) return
      opening.start()
      renderer?.refresh()
    })
    return () => controller.abort()
  }, [])

  return <>
    <Startup />
    <div className="hero" data-variant="refined" ref={heroRef}>
      <div className="sky" aria-hidden="true">
        <div className="ocean" />
        <canvas />
      </div>
      <header className="container">
        <a className="logo" href="/" aria-label="AsanLink home">
          <span className="mark" />Asan<span>Link</span>
        </a>
        <button className="theme-switch" type="button" aria-label="Dark mode"
          aria-pressed={theme === 'dark'} onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
          <Moon /><Sun />
        </button>
        <button className="toggle" aria-controls="navigation" aria-expanded="false" aria-label="Toggle navigation">
          <Menu /><X />
        </button>
        <nav id="navigation" aria-label="Main">
          <div className="nav-item">
            <button aria-expanded="false" aria-controls="products">Products <ChevronDown /></button>
            <div id="products" className="panel" hidden>
              <ProductLinks products={products} />
            </div>
          </div>
          <div className="nav-item">
            <button aria-expanded="false" aria-controls="services">Services <ChevronDown /></button>
            <div id="services" className="panel" hidden><ServiceLinks /></div>
          </div>
          <div className="nav-item">
            <button aria-expanded="false" aria-controls="about">About</button>
            <div id="about" className="panel" hidden>
              <strong>AsanLink</strong>
              <p>We’re an Afghan software company building our own SaaS products and custom software for businesses.</p>
            </div>
          </div>
          <a className="sign-in" href="/login">Sign in</a>
          <a className="button primary" href="#contact">Contact us <ArrowUpRight /></a>
        </nav>
      </header>
      <div className="intro container">
        <div className="headline-mask">
          <h1>Technology that<br /> moves your<br /> <span>business forward.</span></h1>
        </div>
        <p><span>We build software products and custom digital solutions that simplify operations and help businesses grow.</span></p>
        <div className="actions">
          <a className="button primary" href="#contact">Contact us <ArrowRight /></a>
          <button className="button secondary" aria-controls="products" aria-expanded="false">
            <LayoutGrid /> Explore products
          </button>
        </div>
      </div>
    </div>
  </>
}
