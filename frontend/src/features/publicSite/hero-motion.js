const ease = 'cubic-bezier(.16, 1, .3, 1)'

// Measure words in the typeset heading once. This also catches natural wraps
// within the three authored lines at high zoom. Only whole lines move.
function headlineLines(heading) {
  const range = document.createRange()
  const lines = []
  for (const child of heading.childNodes) {
    if (child.nodeName === 'BR') continue
    const text = child.firstChild ?? child
    for (const match of text.textContent.matchAll(/\S+/g)) {
      range.setStart(text, match.index)
      range.setEnd(text, match.index + match[0].length)
      const top = range.getBoundingClientRect().top
      if (lines.at(-1)?.top !== top) lines.push({ top, accent: child.nodeName === 'SPAN', words: [] })
      lines.at(-1).words.push(match[0])
    }
  }
  return lines.map(({ words, accent }) => {
    const mask = document.createElement('span')
    mask.className = accent ? 'line-mask accent' : 'line-mask'
    const line = document.createElement('span')
    line.textContent = words.join(' ')
    mask.append(line)
    return mask
  })
}

function playCopy(hero, start) {
  const heading = hero.querySelector('h1')
  const original = [...heading.childNodes]
  const masks = headlineLines(heading)
  const animations = []
  function play(element, frames, delay, duration, easing = ease) {
    const animation = element.animate(frames, { delay, duration, easing, fill: 'backwards' })
    animation.startTime = start
    animations.push(animation)
    return animation
  }

  const events = new AbortController()
  function restore() {
    if (events.signal.aborted) return
    events.abort()
    heading.replaceChildren(...original)
    for (const animation of animations) animation.cancel()
  }

  heading.replaceChildren(...masks)
  try {
    play(hero.querySelector('header'), { transform: ['translateY(-15px)', 'translateY(0)'] }, 0, 900)
    masks.forEach((mask, i) => {
      const line = mask.firstChild
      const delay = 250 + i * 160
      const accent = mask.classList.contains('accent')
      play(line, { transform: ['translateY(102%)', 'translateY(0)'] }, delay, accent ? 1050 : 950)
      if (accent) {
        line.className = 'reflect'
        play(line, { backgroundPositionX: ['100%', '0%'] }, delay + 1050, 800, 'ease-in-out')
      }
    })
    play(hero.querySelector('.intro p span'), {
      transform: ['translateY(72%)', 'translateY(0)'], opacity: [0, 1]
    }, 850, 800)
    const actions = hero.querySelector('.actions')
    const buttons = play(actions, [
      { transform: 'perspective(850px) translate3d(0,22px,-32px) rotateX(-7deg)', opacity: 0 },
      { transform: 'perspective(850px) translate3d(0,0,0) rotateX(0)', opacity: 1 }
    ], 1100, 750)
    const arrow = play(actions.querySelector('.primary svg'), { transform: ['translateX(-9px)', 'translateX(0)'] }, 1220, 630)
    for (const type of ['focusin', 'pointerdown']) {
      actions.addEventListener(type, () => {
        buttons.finish()
        arrow.finish()
      }, { signal: events.signal })
    }
    window.addEventListener('resize', restore, { signal: events.signal })
    Promise.all(animations.map(animation => animation.finished)).then(restore, () => {})
  } catch (error) {
    restore()
    throw error
  }
  return restore
}

// The type and particles share one time origin, even if the hero leaves view.
export function heroMotion(hero, signal) {
  const root = document.documentElement
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let startTime, restore

  function start() {
    if (!root.dataset.intro) return
    if (root.dataset.intro === 'loading') {
      const symbol = document.querySelector('.startup-symbol')
      symbol.addEventListener('animationend', function finish(event) {
        if (event.target !== symbol) return
        symbol.removeEventListener('animationend', finish)
        delete root.dataset.intro
      }, { signal })
    }
    document.dispatchEvent(new Event('hero-ready'))
    if (reduced.matches || !hero.animate) return
    startTime = performance.now()
    restore = playCopy(hero, startTime)
  }

  function elapsed(now, limit) {
    if (startTime == null) return root.dataset.intro ? 0 : limit
    return Math.min(limit, Math.max(0, now - startTime))
  }

  reduced.addEventListener('change', () => {
    startTime = null
    restore?.()
  }, { signal })
  signal.addEventListener('abort', () => restore?.(), { once: true })
  return { start, elapsed }
}
