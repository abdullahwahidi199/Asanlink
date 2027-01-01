import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createAtmosphere } from './why-atmosphere.js'
import { playEntrance, preservesAlpha } from './entrance-video.js'

const features = [
  {
    icon: 'deployment',
    title: 'Flexible deployment',
    description: 'Cloud-hosted, on-premises or fully offline.'
  },
  {
    icon: 'licensing',
    title: 'Flexible licensing',
    description: 'Choose between subscription and lifetime licensing.'
  },
  {
    icon: 'customization',
    title: 'Customization',
    description: 'Product modifications based on your requirements, subject to evaluation.'
  },
  {
    icon: 'languages',
    title: 'Multilingual software',
    description: 'English, Dari and Pashto.'
  },
  {
    icon: 'hardware',
    title: 'Hardware integration',
    description: 'Connect biometric devices, printers and other compatible hardware.'
  },
  {
    icon: 'support',
    title: 'Implementation & support',
    description: 'Deployment, data migration, training and ongoing support for AsanLink software.'
  }
]

function FeatureIcon({ icon, index, active, source }) {
  const portrait = icon === 'deployment'
  const player = useRef(null)
  const entrance = useRef(null)
  const [arrived, setArrived] = useState(false)
  const atmosphere = useRef(null)
  const [inMotion, setInMotion] = useState(false)

  const stage = useRef(null)
  useLayoutEffect(() => {
    const columns = getComputedStyle(stage.current.closest('.why-grid')).gridTemplateColumns.split(' ').length
    return playEntrance(stage.current, entrance.current, icon, (index % columns) * 100,
      () => setArrived(true), stage.current.closest('.why-feature'))
  }, [icon, index])

  const illuminated = arrived && active && source === 'hover'
  useLayoutEffect(() => {
    if (!illuminated || !inMotion) return
    atmosphere.current ??= createAtmosphere(stage.current, portrait, index)
    const effect = atmosphere.current
    effect?.play(true)
    return () => effect?.play(false)
  }, [illuminated, source, inMotion, portrait, index])

  useLayoutEffect(() => {
    if (!active || !arrived || !window.IntersectionObserver) return
    const video = player.current
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    let started = false
    let failed = !video.canPlayType('video/webm; codecs="vp9"')
    let disposed = false

    function fallback() {
      failed = true
      video.pause()
      video.removeAttribute('data-ready')
    }
    function checkAlpha() {
      if (!preservesAlpha(video)) return fallback()
      video.setAttribute('data-ready', '')
    }
    function update() {
      if (disposed) return
      const running = visible && !document.hidden && !motion.matches
      setInMotion(running)
      if (!running || failed) {
        video.pause()
        return
      }
      if (!started) {
        // Skip the leading holds of the staggered loops on a new interaction.
        video.currentTime = icon === 'customization' ? 2 : icon === 'support' ? 2.5 : 0
        started = true
      }
      video.play().catch(error => {
        if (!disposed && error.name !== 'AbortError') fallback()
      })
    }
    const observer = new IntersectionObserver((entries) => {
      visible = entries.at(-1).isIntersecting
      update()
    })
    video.addEventListener('playing', checkAlpha, { once: true })
    video.addEventListener('error', fallback)
    observer.observe(stage.current)
    motion.addEventListener('change', update)
    document.addEventListener('visibilitychange', update)
    return () => {
      disposed = true
      observer.disconnect()
      setInMotion(false)
      video.pause()
      video.removeAttribute('data-ready')
      video.removeEventListener('playing', checkAlpha)
      video.removeEventListener('error', fallback)
      motion.removeEventListener('change', update)
      document.removeEventListener('visibilitychange', update)
    }
  }, [active, arrived, icon])

  return <span ref={stage} className="why-icon" data-icon-name={icon} data-vapor={illuminated ? source : undefined} aria-hidden="true">
    <canvas className="why-haze" />
    <span className="why-model">
      <video className="why-entrance" ref={entrance} tabIndex={-1} muted playsInline preload="auto" />
      <video ref={player} tabIndex={-1} src={'/landing/icons/' + icon + '.webm'} muted playsInline loop preload="none" />
      <img src={'/landing/icons/' + icon + '.webp'} width={portrait ? 360 : 320} height={portrait ? 600 : 320} loading="lazy" alt="" />
    </span>
    <canvas className="why-haze" />
  </span>
}

// Share one pending hover across cells. Keep the current selection during
// a direct handoff, even when the pointer crosses the gap between rows.
function useSpotlight() {
  const [{ active, source }, setSelection] = useState({ active: null })
  const timer = useRef()
  const pointer = useRef(null)
  const hovered = useRef(null)

  function select(icon, input) {
    clearTimeout(timer.current)
    setSelection({ active: icon, source: input })
  }

  function hover(event, icon) {
    if (event.pointerType !== 'mouse' || hovered.current === icon) return
    hovered.current = icon
    clearTimeout(timer.current)
    timer.current = setTimeout(() => select(icon, 'hover'), 135)
  }

  function leave(event) {
    if (event.pointerType !== 'mouse') return
    clearTimeout(timer.current)
    hovered.current = null
    if (source !== 'hover') return
    if (event.relatedTarget?.closest?.('.why-grid')) {
      timer.current = setTimeout(() => select(null), 135)
    } else {
      select(null)
    }
  }

  useEffect(() => {
    function dismiss(event) {
      if (event.key === 'Escape' || (event.type === 'pointerdown' && !event.target.closest('.why-feature'))) {
        select(null)
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', dismiss)
    return () => {
      clearTimeout(timer.current)
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', dismiss)
    }
  }, [])

  function controls(icon) {
    return {
      // A stationary mouse can receive pointerenter as a row scrolls under it.
      onPointerMove: event => hover(event, icon),
      onPointerLeave: leave,
      onPointerDown: event => { pointer.current = event.pointerType },
      onFocus: event => {
        if (event.currentTarget.matches(':focus-visible')) {
          select(icon, 'keyboard')
          event.currentTarget.closest('.why-feature').scrollIntoView({ block: 'nearest' })
        }
      },
      onBlur: () => {
        if (source === 'keyboard') select(null)
      },
      onClick: event => {
        if (event.detail && pointer.current === 'mouse') {
          select(icon, 'hover')
        } else {
          select(active === icon ? null : icon, event.detail ? 'tap' : 'keyboard')
        }
      }
    }
  }

  return { active, source, controls }
}

export default function WhyAsanLink() {
  const { active, source, controls } = useSpotlight()

  return <section className="why" id="why-asanlink" aria-labelledby="why-title">
    <div className="container">
      <h2 id="why-title" data-reveal="rise">Why <span>AsanLink?</span></h2>
      <ul className="why-grid" data-spotlight={active || undefined}>
        {features.map(({ icon, title, description }, index) => {
          const isActive = active === icon
          return <li className="why-feature" key={icon} data-active={isActive || undefined}>
            <FeatureIcon icon={icon} index={index} active={isActive} source={source} />
            <h3>
              <button type="button" aria-pressed={isActive}
                aria-describedby={icon + '-summary'} {...controls(icon)}>
                {title}
              </button>
            </h3>
            <p id={icon + '-summary'}>{description}</p>
          </li>
        })}
      </ul>
    </div>
  </section>
}
