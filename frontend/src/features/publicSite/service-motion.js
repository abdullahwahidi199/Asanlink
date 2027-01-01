import { playClip, prepareClip } from './entrance-video.js'
import { onEntrance, preloadNear, reducedMotion, threshold } from './visibility.js'

export function bindServiceMotion(section, initial, onVisible) {
  const art = section.querySelector('.service-visual')
  const copy = section.querySelector('.service-copy')
  const layers = [...art.querySelectorAll('.service-layer')]
  const events = new AbortController()
  const { signal } = events
  let current = initial, inView = false, started = false
  let playing = false, cancelClip

  function prepare() {
    if (reducedMotion.matches) return
    for (const layer of layers) {
      const video = layer.querySelector('video')
      prepareClip(video, video.dataset.src)
    }
  }

  // Visibility gates only the eight-second reading interval. It never
  // changes the film's playback time or pauses an ongoing scene change.
  function updateTimer() {
    onVisible(started && inView && !playing && !document.hidden && !reducedMotion.matches)
  }
  function still() {
    cancelClip?.()
    cancelClip = null
    playing = false
    for (const layer of layers) layer.removeAttribute('data-preview')
    delete art.dataset.waiting
    section.dataset.copy = 'read'
    updateTimer()
  }
  function begin(animate) {
    const switching = started
    started = true
    if (!animate || reducedMotion.matches) return still()
    prepare()
    playing = true
    updateTimer()
    section.dataset.copy = 'playing'
    const layer = layers[current]
    const video = layer.querySelector('video')
    if (switching) art.dataset.switching = ''
    const link = copy.querySelector('[data-active=true] a')
    const text = link.getAnimations().find(a => a.animationName === 'reveal-line')
    const read = text?.finished.catch(() => {})
    if (video.currentTime > 0 && !video.ended) video.currentTime = 0
    const cancel = playClip(video, () => {
      delete art.dataset.waiting
      layer.setAttribute('data-preview', '')
    }, async () => {
      delete art.dataset.waiting
      layer.removeAttribute('data-preview')
      await read
      if (cancel === cancelClip && !signal.aborted) {
        section.dataset.copy = 'read'
        playing = false
        updateTimer()
      }
    }, { rate: 1.5 })
    cancelClip = cancel
  }

  art.dataset.waiting = ''
  section.dataset.copy = 'waiting'
  const preload = preloadNear(art, prepare)
  const stop = onEntrance(art, begin)
  const visibility = window.IntersectionObserver && new IntersectionObserver(entries => {
    inView = entries.at(-1).intersectionRatio >= threshold
    updateTimer()
  }, { threshold })
  visibility?.observe(art.querySelector('.entrance-cue'))
  document.addEventListener('visibilitychange', updateTimer, { signal })
  reducedMotion.addEventListener('change', still, { signal })
  copy.addEventListener('focusin', () => { section.dataset.copy = 'read' }, { signal })

  return {
    select(index) {
      if (index === current) return
      stop()
      cancelClip?.()
      layers[current].removeAttribute('data-preview')
      current = index
      begin(!document.hidden && inView)
    },
    dispose() {
      events.abort()
      cancelClip?.()
      visibility?.disconnect()
      preload()
      stop()
    }
  }
}
