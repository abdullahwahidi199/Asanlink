import { useEffect, useRef, useState } from 'react'
import { ProductLinks, ServiceLinks } from './OfferingLinks.jsx'
import { ArrowRight } from 'lucide-react'
import { Assembly } from './assembly.jsx'

const solutions = [
  {
    model: 'software-products',
    title: 'Software products',
    description: 'Ready-to-use applications for managing your daily operations.',
    action: 'Explore products',
    menu: 'products'
  },
  {
    model: 'custom-software',
    title: 'Custom development',
    description: "Purpose-built applications tailored to your organization's unique requirements.",
    action: 'Explore services',
    menu: 'services'
  }
]

function SolutionPanel({ solution, products }) {
  const { title, description, menu, action } = solution
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  const [manual, setManual] = useState(null)
  const [details, setDetails] = useState(false)
  const expanded = manual ?? (hover || focus)
  const id = 'solution-' + menu
  const summary = useRef(null)
  const touch = useRef(false)
  useEffect(() => {
    if (details) summary.current.scrollIntoView({ block: 'nearest' })
  }, [details])

  // Scrolling beneath a stationary pointer should never trigger an expansion.
  function hoverModel(event) {
    if (event.pointerType === 'mouse') setHover(true)
  }

  return (
    <article className="solution" data-expanded={expanded} aria-labelledby={id}
      onPointerDown={event => { touch.current = event.pointerType === 'touch' }}
      onPointerMove={hoverModel}
      onPointerLeave={event => {
        setHover(false)
        if (event.pointerType === 'mouse') setManual(null)
      }}
      onFocus={event => setFocus(event.target.matches(':focus-visible'))}
      onBlur={() => {
        setFocus(false)
        if (!touch.current) setManual(null)
      }}
      onKeyDown={event => {
        touch.current = false
        if (event.key === 'Escape') {
          setManual(false)
          setFocus(false)
          setDetails(false)
        }
      }}>
      <Assembly model={solution.model} expanded={expanded} animate
        onToggle={() => setManual(!expanded)} />
      <h3 id={id} data-reveal="rise" className="solution-mask"><span>{title}</span></h3>
      <p data-reveal="rise" className="solution-mask"><span>{description}</span></p>
      <div data-reveal="rise" className="solution-mask solution-link">
        <button className="solution-action" aria-expanded={details} aria-controls={id + '-details'}
          onClick={() => setDetails(value => !value)}>
          {action}
          <ArrowRight />
        </button>
      </div>
      <div ref={summary} className="solution-details" id={id + '-details'} hidden={!details}>
        {menu === 'services' ? <ServiceLinks /> : <ProductLinks products={products} />}
      </div>
    </article>
  )
}

export function Solutions({ products }) {
  return (
    <section data-variant="v3" id="solutions" className="solutions container" aria-labelledby="solutions-title">
      <div className="solutions-intro" data-reveal="rise">
        <h2 id="solutions-title">Software that works <span>for you.</span></h2>
        <p>Ready-to-use products and solutions built around your business.</p>
      </div>
      <div className="solution-list">
        {solutions.map(solution => <SolutionPanel key={solution.model} solution={solution} products={products} />)}
      </div>
    </section>
  )
}
