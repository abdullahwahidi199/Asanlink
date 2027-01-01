import { onEntrance, preloadNear, reducedMotion } from './visibility.js'

const transparent = new WeakMap()

export function preservesAlpha(video) {
  if (transparent.has(video)) return transparent.get(video)
  // A few decoders accept VP9 but drop its alpha channel.
  try {
    const pixel = document.createElement('canvas')
    pixel.width = pixel.height = 1
    const ctx = pixel.getContext('2d')
    ctx.drawImage(video, 0, 0, 1, 1, 0, 0, 1, 1)
    const alpha = ctx.getImageData(0, 0, 1, 1).data[3] < 5
    transparent.set(video, alpha)
    return alpha
  } catch {
    return false
  }
}

// Test alpha while preloading so playback doesn't wait for a GPU readback.
export function prepareClip(video, url) {
  if (video.hasAttribute('src')) return
  video.addEventListener('loadeddata', () => preservesAlpha(video), { once: true })
  video.src = url
}

// Let the browser's media clock present the authored frames. Never pause
// an entrance on viewport exit. A stalled decoder falls back to the still.
export function playClip(video, show, finish, { delay = 0, rate = 1 } = {}) {
  const events = new AbortController()
  const { signal } = events
  let timer, deadline
  function cancel() {
    events.abort()
    clearTimeout(timer)
    clearTimeout(deadline)
    video.pause()
  }
  function done() {
    if (signal.aborted) return
    cancel()
    finish()
  }
  function start() {
    if (!preservesAlpha(video)) return done()
    video.playbackRate = rate
    video.play().catch(done)
  }
  video.addEventListener('playing', () => {
    clearTimeout(deadline)
    deadline = setTimeout(done, video.duration * 1000 / rate + 700)
    show()
  }, { signal, once: true })
  video.addEventListener('ended', done, { signal })
  video.addEventListener('error', done, { signal })
  reducedMotion.addEventListener('change', done, { signal })
  deadline = setTimeout(done, 2400 + delay)
  timer = setTimeout(() => {
    if (reducedMotion.matches || video.error || !video.canPlayType('video/webm; codecs="vp9"')) done()
    else if (video.readyState >= 2 && !video.seeking) start()
    // Reselecting an interrupted service can require another decode.
    else video.addEventListener('canplay', start, { signal, once: true })
  }, delay)
  return cancel
}

export function playEntrance(stage, video, name, delay, onFinish, group = stage) {
  let cancel
  function prepare() {
    prepareClip(video, '/landing/entrances/' + name + '.webm')
  }
  function finish() {
    delete stage.dataset.entrance
    onFinish()
  }
  if (reducedMotion.matches || !video.canPlayType('video/webm; codecs="vp9"')) {
    finish()
    return
  }
  stage.dataset.entrance = 'waiting'
  const preload = preloadNear(group, prepare)
  const stop = onEntrance(group, animate => {
    preload()
    if (!animate) return finish()
    prepare()
    cancel = playClip(video, () => { stage.dataset.entrance = 'playing' }, finish, { delay, rate: 1.2 })
  })
  return () => {
    stop()
    preload()
    cancel?.()
    delete stage.dataset.entrance
  }
}
