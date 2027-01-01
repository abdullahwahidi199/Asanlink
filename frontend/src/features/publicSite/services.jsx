import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Pause, Play } from 'lucide-react'
import { bindServiceMotion } from './service-motion.js'

const services = [
  {
    id: 'custom-software',
    title: 'Custom software development',
    description: "We develop business management systems and specialized applications tailored to your organization's workflows, data and operational requirements.",
    asset: '/landing/services/software'
  },
  {
    id: 'web-mobile',
    title: 'Web & mobile applications',
    description: 'We develop responsive websites, web applications and mobile applications that deliver consistent experiences across devices.',
    asset: '/landing/services/devices'
  }
]

const motion = matchMedia('(prefers-reduced-motion: reduce)')
const linkedService = () => services.find(service => '#' + service.id === location.hash)

function ServicePagination({ active, select, cycle, running, reduced, paused, toggle }) {
  function move(event, index) {
    const next = {
      ArrowRight: (index + 1) % services.length,
      ArrowLeft: (index + services.length - 1) % services.length,
      Home: 0, End: services.length - 1
    }[event.key]
    if (next == null) return
    event.preventDefault()
    document.getElementById(services[next].id).focus({ preventScroll: true })
    select(services[next])
  }

  return <div className="service-pagination" data-reveal="rise" role="group" aria-label="Service controls">
    {services.map((service, i) => <button type="button" key={service.id} id={service.id}
      className="service-page" aria-label={service.title} aria-pressed={active === service}
      aria-controls={service.id + '-details'}
      onKeyDown={event => move(event, i)} onClick={() => select(service)}>
      <span className="service-track" aria-hidden="true">
        {active === service && !reduced && <span className="service-progress" key={cycle}
          style={{ animationPlayState: running ? 'running' : 'paused' }}
          onAnimationEnd={() => select(services[(i + 1) % services.length])} />}
      </span>
      <span className="service-tooltip" aria-hidden="true">{service.title}</span>
    </button>)}
    {!reduced && <button type="button" className="service-playback" onClick={toggle}
      aria-label={paused ? 'Resume automatic service changes' : 'Pause automatic service changes'}>
      {paused ? <Play /> : <Pause />}
    </button>}
  </div>
}

export default function Services() {
  const section = useRef(null)
  const touch = useRef(null)
  const [active, setActive] = useState(() => linkedService() ?? services[0])
  const [cycle, setCycle] = useState(0)
  const [visible, setVisible] = useState(false)
  const [reduced, setReduced] = useState(motion.matches || !window.IntersectionObserver)
  const [paused, setPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [touching, setTouching] = useState(false)
  const running = visible && !reduced && !paused && !hovered && !focused && !touching

  const select = useCallback(service => {
    setActive(service)
    // Remount only the fill, including when reselecting the current service.
    setCycle(value => value + 1)
  }, [])

  function toggle() {
    if (paused) {
      // An explicit resume takes effect even while the control has focus.
      setHovered(false)
      setFocused(false)
    }
    setPaused(!paused)
  }

  function startTouch(event) {
    setTouching(true)
    touch.current = event.touches.length === 1 ? event.touches[0] : null
  }

  function endTouch(event) {
    const start = touch.current
    touch.current = null
    setTouching(event.touches.length > 0)
    if (!start || event.type === 'touchcancel') return
    const end = event.changedTouches[0]
    const dx = end.clientX - start.clientX
    const dy = end.clientY - start.clientY
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return
    const next = services.indexOf(active) + (dx < 0 ? 1 : -1)
    select(services[(next + services.length) % services.length])
  }

  const playback = useRef(null)
  const initial = useRef(services.indexOf(active))
  useLayoutEffect(() => {
    playback.current = bindServiceMotion(section.current, initial.current, setVisible)
    const preference = () => setReduced(motion.matches || !window.IntersectionObserver)
    motion.addEventListener('change', preference)
    return () => {
      playback.current.dispose()
      motion.removeEventListener('change', preference)
    }
  }, [])
  useLayoutEffect(() => playback.current.select(services.indexOf(active)), [active])

  useEffect(() => {
    function followLink() {
      const service = linkedService()
      if (service) select(service)
    }
    window.addEventListener('hashchange', followLink)
    const links = document.querySelectorAll('#services a, #solution-services-details a')
    function revisit(event) {
      // A repeated hash skips hashchange and would scroll straight to the indicator.
      if (event.currentTarget.hash !== location.hash || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey) return
      event.preventDefault()
      document.getElementById(location.hash.slice(1)).focus({ preventScroll: true })
      followLink()
      section.current.scrollIntoView()
    }
    for (const link of links) link.addEventListener('click', revisit)
    return () => {
      window.removeEventListener('hashchange', followLink)
      for (const link of links) link.removeEventListener('click', revisit)
    }
  }, [select])

  return <section className="services container" id="our-services" ref={section}
    aria-labelledby="services-title"
    onPointerMove={event => {
      if (!hovered && event.pointerType === 'mouse' && !event.target.closest('.service-playback')) {
        setHovered(true)
      }
    }}
    onPointerLeave={() => setHovered(false)}
    onFocusCapture={event => setFocused(event.target.matches(':focus-visible'))}
    onBlurCapture={() => setFocused(false)}
    onTouchStart={startTouch} onTouchEnd={endTouch} onTouchCancel={endTouch}>
    <h2 id="services-title" data-reveal="rise">Our <span>services</span></h2>
    <div className="service-layout">
      <div className="service-visual" aria-hidden="true">
        <span className="entrance-cue" />
        {services.map(service => <div className="service-layer" key={service.id} data-active={active === service}>
          <img src={service.asset + '.webp'} width="1500" height="1050" loading="lazy" alt="" />
          <video muted playsInline preload="auto" data-src={service.asset + '.webm'}
            width="900" height="630" />
        </div>)}
      </div>
      <div className="service-copy">
        {services.map(service => <div key={service.id} className="service-layer"
          id={service.id + '-details'} data-active={service === active}
          aria-hidden={service !== active} inert={service !== active}>
          <div>
            <h3>{service.title}</h3>
            <p>{service.description}</p>
          </div>
          <a href="#contact">
            Discuss your project
            <ArrowRight />
          </a>
        </div>)}
      </div>
    </div>
    <ServicePagination active={active} select={select} cycle={cycle} running={running}
      reduced={reduced} paused={paused} toggle={toggle} />
  </section>
}
