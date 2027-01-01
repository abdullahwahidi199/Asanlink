import { useLayoutEffect, useRef } from 'react'
import { createAtmosphere } from './why-atmosphere.js'
import { playEntrance } from './entrance-video.js'

export default function ContactIllustration() {
  const stage = useRef(null)
  useLayoutEffect(() => {
    const art = stage.current
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const events = new AbortController()
    const { signal } = events
    let effect, pointer = false

    function updateHover() {
      const active = pointer && !art.dataset.entrance && !document.hidden && !reduced.matches
      art.toggleAttribute('data-hover', active)
      if (active) effect ??= createAtmosphere(art, false, 0)
      effect?.play(active)
    }

    const stop = playEntrance(art, art.querySelector('video'), 'inquiry', 0, updateHover)
    art.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || pointer) return
      pointer = true
      updateHover()
    }, { signal })
    art.addEventListener('pointerleave', () => {
      pointer = false
      updateHover()
    }, { signal })
    reduced.addEventListener('change', updateHover, { signal })
    document.addEventListener('visibilitychange', updateHover, { signal })
    return () => {
      events.abort()
      pointer = false
      stop?.()
      effect?.play(false)
    }
  }, [])

  return <div className="contact-art" aria-hidden="true" ref={stage}>
    <span className="entrance-cue" />
    <canvas />
    <div className="contact-model">
      <img src="/landing/contact/inquiry.webp" width="1200" height="900" loading="lazy" alt="" />
      <video muted playsInline preload="auto" width="800" height="600" />
    </div>
    <canvas />
  </div>
}
