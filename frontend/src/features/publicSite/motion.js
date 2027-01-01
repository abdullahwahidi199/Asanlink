import { onEntrance, reducedMotion, settleWithin } from './visibility.js'

function show(group) {
  group.classList.remove('waiting', 'entering')
}

export function observeReveals(root) {
  const stops = Array.from(root.querySelectorAll('[data-reveal]'), group => {
    const cue = group.querySelector('.footer-brand, .product-copy > h3, .contact-methods > a') ?? group
    group.classList.add('waiting')
    const stop = onEntrance(cue, animate => {
      show(group)
      if (!animate) return
      group.classList.add('entering')
      const animations = group.getAnimations({ subtree: true })
        .filter(animation => animation.animationName && animation.animationName !== 'service-progress')
      Promise.allSettled(animations.map(animation => animation.finished)).then(() => show(group))
    })
    return () => {
      stop()
      show(group)
    }
  })
  return () => stops.forEach(stop => stop())
}

export function bindEntrances(root) {
  const controller = new AbortController()
  const { signal } = controller
  function interrupt(event) {
    const group = event.target.closest('[data-reveal]')
    if (!group) return
    settleWithin(group)
    show(group)
  }
  root.addEventListener('focusin', interrupt, { signal })
  root.addEventListener('pointerdown', interrupt, { signal, passive: true })
  reducedMotion.addEventListener('change', () => {
    root.querySelectorAll('.entering').forEach(show)
    delete document.documentElement.dataset.intro
  }, { signal })

  function followLink() {
    const target = document.getElementById(location.hash.slice(1))
    const section = target?.closest('section, footer')
    if (!section) return
    section.dataset.instant = ''
    settleWithin(section)
    if (target.matches('.service-page')) section.scrollIntoView()
  }
  window.addEventListener('hashchange', followLink, { signal })
  followLink()
  document.documentElement.dataset.navigation = ''
  const stop = observeReveals(root)
  return () => {
    controller.abort()
    stop()
    delete document.documentElement.dataset.navigation
  }
}

// The catalog can change the height above the requested section after mount.
export function alignAnchor() {
  const target = document.getElementById(location.hash.slice(1))
  if (!target) return
  const anchor = target.matches('.service-page') ? target.closest('section') : target
  anchor.scrollIntoView({ behavior: 'instant' })
}
