import { parallels } from './grid.js'
import landUrl from './land.bin?url'

const rad = Math.PI / 180
const pitch = 17 * rad
const yaw = -49 * rad
const roll = -7 * rad
const distance = 5
const focal = Math.sqrt(distance ** 2 - 1)
const formation = 3.2

function samples(mask) {
  const positions = []
  let index = 0
  for (const { latitude, count } of parallels()) {
    const y = Math.sin(latitude * rad)
    const radius = Math.cos(latitude * rad)
    for (let i = 0; i < count; i++, index++) {
      if (!(mask[index >> 3] & (1 << (index % 8)))) continue
      const angle = ((i + .5) / count - .5) * Math.PI * 2
      positions.push(radius * Math.sin(angle), y, radius * Math.cos(angle))
    }
  }
  return new Float32Array(positions)
}

// The static fallback shares the mapped coordinates and camera with WebGL.
function flatGlobe(canvas, positions) {
  const ctx = canvas.getContext('2d')
  return ({ width, height, x, y, radius, dpr }, colors) => {
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.scale(dpr, dpr)
    ctx.translate(x, y)
    ctx.rotate(-roll)
    ctx.fillStyle = colors.land
    for (let i = 0; i < positions.length; i += 3) {
      const a = positions[i], b = positions[i + 1], c = positions[i + 2]
      const u = Math.cos(yaw) * a + Math.sin(yaw) * c
      const w = Math.cos(yaw) * c - Math.sin(yaw) * a
      const z = Math.sin(pitch) * b + Math.cos(pitch) * w
      if (z < 1 / distance) continue
      const v = Math.cos(pitch) * b - Math.sin(pitch) * w
      const k = radius * focal / (distance - z)
      ctx.globalAlpha = .05 + .82 * (z - .2)
      ctx.beginPath()
      ctx.arc(u * k, -v * k, k * .0034, 0, 2 * Math.PI)
      ctx.fill()
    }
  }
}

function smooth(from, to, value) {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

function globePose() {
  const pose = { seconds: formation, turn: 0, tilt: 0,
    wave: -2, strength: 0, hover: 0, x: 0, y: 0 }
  let idle = 0
  function update(seconds, dt, pointer, layout) {
    pose.seconds = seconds
    // Ease mouse input independently, including the return to neutral.
    const x = (pointer.x - layout.left - layout.x) / layout.radius
    const y = (layout.top + layout.y - pointer.y) / layout.radius
    const over = seconds >= formation && !layout.compact && x*x + y*y < 1
    const weight = 1 - Math.exp(-dt * 10)
    if (over) {
      pose.x += (x - pose.x) * (pose.hover ? weight : 1)
      pose.y += (y - pose.y) * (pose.hover ? weight : 1)
    }
    pose.hover += (Number(over) - pose.hover) * weight
    if (pose.hover < .001 && !over) pose.hover = 0
    pose.tilt = -.024 * pose.y * pose.hover
    pose.turn = .032 * pose.x * pose.hover

    const forming = seconds < formation
    if (!forming) idle = (idle + dt) % 18
    const sweep = forming ? (seconds - 2) / (formation - 2) : (idle - 15) / 2.4
    pose.wave = sweep * 2.6 - 1.4
    pose.strength = forming ? 1 : .42
  }
  return { pose, update }
}

export async function mountGlobe(sky, { signal, loadScene = () => import('./scene.js'), depth = false, opening } = {}) {
  let canvas = sky.querySelector('canvas')
  const ocean = sky.querySelector('.ocean')
  const actions = sky.parentElement.querySelector('.actions')
  const lastAction = actions?.lastElementChild
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const data = fetch(landUrl, { signal }).then(r => r.arrayBuffer())
  let context = canvas.getContext('webgl2', { alpha: true, antialias: depth, depth })
  const [mask, module] = await Promise.all([data, context && loadScene().catch(() => null)])
  if (signal?.aborted) return
  const positions = samples(new Uint8Array(mask))
  let scene
  if (context) {
    try {
      scene = module?.createScene(context, positions, { pitch, yaw, roll, distance, focal, formation })
    } catch (error) {
      console.warn('Using the static globe', error)
    }
    if (!scene) {
      // A canvas that already owns a WebGL context cannot become a 2D canvas.
      const replacement = canvas.cloneNode()
      canvas.replaceWith(replacement)
      canvas = replacement
      context = null
    }
  }
  const render = scene?.render ?? flatGlobe(canvas, positions)
  const { pose, update } = globePose()
  const pointer = { x: Infinity, y: Infinity }
  // On a top-of-page start render in the same frame as the type, before
  // IntersectionObserver's first asynchronous notification.
  let visible = !!opening && !location.hash
  let frame, last, layout, palette
  let speed = 0, angle = 0
  const active = () => visible && !document.hidden && !context?.isContextLost()

  function request() {
    if (!frame && scene && !motion.matches && active()) frame = requestAnimationFrame(draw)
  }
  function draw(now) {
    frame = null
    if (!active() || !layout) return
    if (scene && !motion.matches) {
      const seconds = opening ? opening.elapsed(now, formation * 1000) / 1000 : formation
      const moving = seconds < formation || pose.seconds < formation || pose.hover > 0
      if (speed !== 0 || moving) request()
      if (!moving && last && now - last < 1000 / 30 - 1) return
      const dt = last ? Math.max(0, Math.min((now - last) / 1000, .1)) : 0
      update(seconds, dt, pointer, layout)
      angle += speed * dt * smooth(2.85, formation, seconds)
      last = now
    } else if (scene) {
      update(formation, 0, pointer, layout)
      pose.hover = pose.turn = pose.tilt = pose.strength = 0
    }
    render(layout, palette, angle, pose)
  }

  // Read CSS placement and theme together, including edits while motion is off.
  function syncStyle() {
    const css = getComputedStyle(canvas)
    const value = name => css.getPropertyValue('--' + name).trim()
    const colors = { land: value('land'), shade: value('land-shade'), light: value('land-light') }
    const nextSpeed = Number(value('globe-speed')) || 0
    const rect = sky.getBoundingClientRect()
    const globe = ocean.getBoundingClientRect()
    const compact = rect.width <= 760
    const stacked = value('globe-mask-direction') === 'to bottom'
    // The button row temporarily becomes an offset parent during its reveal.
    // Use layout measurements so that transform never moves the streams.
    const copyRight = !stacked && lastAction
      ? lastAction.offsetLeft + lastAction.offsetWidth + (lastAction.offsetParent === actions ? actions.offsetLeft : 0)
      : 0
    const bounds = {
      viewportHeight: window.innerHeight, stacked, copyRight,
      copyBottom: stacked && actions ? actions.offsetTop + actions.offsetHeight : 0,
      width: rect.width, height: rect.height, radius: globe.width / 2,
      left: rect.left + window.scrollX, top: rect.top + window.scrollY, compact,
      x: globe.left - rect.left + globe.width / 2,
      y: globe.top - rect.top + globe.height / 2,
      dpr: Math.min(devicePixelRatio, compact ? 1.5 : 1.65, Math.sqrt(3200000 / (rect.width * rect.height)))
    }
    const resized = Object.keys(bounds).some(key => layout?.[key] !== bounds[key])
    const recolored = Object.keys(colors).some(key => palette?.[key] !== colors[key])
    if (resized) layout = bounds
    if (recolored) palette = colors
    speed = nextSpeed
  }

  function refresh() {
    cancelAnimationFrame(frame)
    frame = null
    last = null
    if (!active()) return
    syncStyle()
    draw(performance.now())
  }

  if (!window.IntersectionObserver) {
    syncStyle()
    render(layout, palette, angle, pose)
    return
  }
  if (opening && scene) {
    const hero = sky.parentElement
    hero.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || layout?.compact || motion.matches) return
      pointer.x = event.pageX
      pointer.y = event.pageY
      request()
    }, { passive: true, signal })
    function leave() {
      pointer.x = pointer.y = Infinity
      request()
    }
    hero.addEventListener('pointerleave', leave, { signal })
  }
  const observer = new IntersectionObserver(entries => {
    visible = entries.at(-1).isIntersecting
    refresh()
  })
  observer.observe(sky)
  const resize = new ResizeObserver(refresh)
  resize.observe(sky)
  resize.observe(ocean)
  const theme = new MutationObserver(refresh)
  theme.observe(document.documentElement, { attributeFilter: ['data-theme'] })
  document.addEventListener('visibilitychange', refresh, { signal })
  motion.addEventListener('change', refresh, { signal })
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    refresh()
  }, { signal })
  canvas.addEventListener('webglcontextrestored', refresh, { signal })
  signal?.addEventListener('abort', () => {
    visible = false
    observer.disconnect()
    resize.disconnect()
    theme.disconnect()
    cancelAnimationFrame(frame)
    scene?.dispose()
  }, { once: true })
  return { refresh }
}
