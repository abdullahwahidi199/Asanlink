// Two transparent planes let the model occlude the more distant wisps.
// Coordinates use a 200-unit stage. Each current carries its own glints and dust.
// Side, horizontal position, base, rise, curl radius, phase, depth.
const currents = [
  [-1, 48, 184, 103, 12, .13, .18],
  [ 1, 49, 146,  95, 13, .66, .08],
  [-1, 42, 100,  91, 16, .49, -.48],
  [ 1, 30,  58,  76, 17, .81, -.75],
  [-1, 11,  44,  58, 14, .26, -.88]
]

const tau = Math.PI * 2
const { sin, cos } = Math
const clamp = value => Math.min(1, Math.max(0, value))

// Reuse a soft brush for vapor and the light behind each glint.
function brush(color) {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 32
  const ctx = sprite.getContext('2d')
  const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
  // Fade alpha only. A transparent black stop leaves grey rims in Canvas 2D.
  gradient.addColorStop(0, '#fff')
  gradient.addColorStop(.5, 'rgba(255,255,255,.32)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 32, 32)
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 32, 32)
  return sprite
}

function dab(ctx, sprite, x, y, radius, strength) {
  if (strength < .01 || !radius) return
  ctx.globalAlpha = clamp(strength)
  ctx.drawImage(sprite, x - radius, y - radius, 2 * radius, 2 * radius)
}

function sparkle(ctx, x, y, r, alpha, color, star) {
  if (alpha < .01 || !r) return
  ctx.globalAlpha = clamp(alpha)
  ctx.fillStyle = color
  ctx.beginPath()
  if (star) {
    ctx.moveTo(x, y - r)
    ctx.quadraticCurveTo(x + .14 * r, y - .15 * r, x + .86 * r, y)
    ctx.quadraticCurveTo(x + .14 * r, y + .15 * r, x, y + r)
    ctx.quadraticCurveTo(x - .14 * r, y + .15 * r, x - .86 * r, y)
    ctx.quadraticCurveTo(x - .14 * r, y - .15 * r, x, y - r)
  } else {
    ctx.arc(x, y, r, 0, tau)
  }
  ctx.fill()
}

export function createAtmosphere(icon, portrait, index) {
  const width = portrait ? 168 : 268
  const edgeX = portrait ? 37 : 78
  const offset = index * .381966 % 1
  const [back, front] = Array.from(icon.querySelectorAll('canvas'), canvas => {
    canvas.width = width * 2
    canvas.height = 464
    const ctx = canvas.getContext('2d')
    ctx?.setTransform(2, 0, 0, 2, width, 56)
    return ctx
  })
  if (!back || !front) return

  const css = getComputedStyle(icon)
  const property = key => css.getPropertyValue('--vapor-' + key).trim()
  const amount = key => Math.max(0, Number(property(key)))
  let density, spread, speed, count, size, softness, glint, vapor, starColor
  function readTheme() {
    cancelAnimationFrame(request)
    if (icon.dataset.vapor === 'keyboard' && !amount('focus-opacity')) return
    density = amount('density')
    spread = amount('spread')
    speed = amount('speed') * (1 + .12 * sin(index * 4))
    count = Math.min(80, Math.round(amount('particles')))
    size = amount('star-size')
    softness = amount('softness')
    glint = amount('glint')
    vapor = brush(property('color'))
    starColor = property('star')
    draw(time)
    last = 0
    if (speed) request = requestAnimationFrame(tick)
  }

  function draw(phase) {
    back.clearRect(-width / 2, -28, width, 232)
    front.clearRect(-width / 2, -28, width, 232)
    for (const [j, current] of currents.entries()) {
      const [side, start, base, rise, radius, delay, depth] = current
      const axis = portrait ? start : start >= 40 ? start + 44 : start * 2.5
      const turn = tau * (phase + delay)

      // Follow the same twisting path at different heights for vapor and particles.
      function sample(u) {
        const bend = u * (5 + 3 * delay) - turn
        const curl = u * 13 - 2 * turn + j
        const drift = radius * spread * (.4 + .7 * u)
        const x = side * (axis + drift * (.72 + sin(bend) + .4 * sin(curl)))
        const y = base - rise * u + drift * .42 * cos(curl)
        const near = clamp(depth + .82 * cos(bend)) * clamp((Math.abs(x) - edgeX) / 12)
        const fade = sin(Math.PI * u) ** 2 * clamp((width / 2 - Math.abs(x)) / 14)
        return { x, y, near, fade, curl }
      }

      for (let i = 1; density && spread && i < 64; i++) {
        const u = i / 64
        const { x, y, near, fade, curl } = sample(u)
        // Carry a crest of denser vapor upward with each curl.
        const lift = .5 + .5 * cos(tau * (u - phase - delay))
        const strength = density * fade ** .8 * (.52 + .48 * lift)
        const r = (2.8 + 3.7 * u + sin(curl) + softness * (2 + u)) * spread
        const strand = x + side * r * 1.12 * sin(curl + 3 * u)
        // Let a fine white filament peel away from the translucent body.
        const far = strength * (1 - near)
        const close = strength * near
        // A loose fold trails each crest, drifting out of phase with the filament.
        if (softness) {
          const drift = x + side * r * cos(curl + 4 * u + j + turn)
          dab(back, vapor, drift, y + r, r * 2.5, far * softness * .18)
          dab(front, vapor, drift, y + r, r * 1.75, close * softness * .12)
        }
        dab(back, vapor, x, y, r, far * .83)
        dab(back, vapor, strand, y, r * .46, far * .98)
        dab(front, vapor, x, y, r * .83, close * .85)
        dab(front, vapor, strand, y, r * .4, close * .98)
      }

      // Stagger lifetimes so only a few stars peak together. Respawn at zero opacity.
      for (let i = j; i < count; i += currents.length) {
        const seed = (i * .618034 + offset) % 1
        const star = i < currents.length
        // Dust travels twice as fast as the larger glints along the same current.
        const travel = star ? phase : phase * 2
        const age = (travel + j * .413 + Math.floor(i / currents.length) * .236 + .37) % 1
        const { x, y, near, fade } = sample(age)
        const twinkle = .74 + .26 * cos(tau * (3 * age + seed))
        const alpha = clamp(fade ** .6 * twinkle * (star ? 1.8 : 1.45))
        const r = star ? size * (5 + seed * 2) * (.7 + .3 * twinkle) : .95 + seed * .68
        // Ease the outward offset back before a star tip reaches the canvas.
        const room = clamp((width / 2 - Math.abs(x) - r) / 14)
        const scatter = star ? side * (7 + seed * 5) : (seed - .5) * 22
        const px = x + scatter * spread * room
        if (glint && star) {
          dab(back, vapor, px, y, r * 1.8, glint * alpha * (1 - near))
          dab(front, vapor, px, y, r * 1.8, glint * alpha * near)
        }
        sparkle(back, px, y, r, alpha * (1 - near), starColor, star)
        sparkle(front, px, y, r, alpha * near, starColor, star)
      }
    }
  }

  let time = offset
  let last = 0
  let request
  function tick(now) {
    if (!last) last = now
    if (now - last >= 1000 / 24 - 1) {
      time = (time + Math.min(100, now - last) * speed / 9600) % 1
      last = now
      draw(time)
    }
    request = requestAnimationFrame(tick)
  }
  const theme = new MutationObserver(readTheme)
  return {
    play(active) {
      theme.disconnect()
      if (!active) return cancelAnimationFrame(request)
      readTheme()
      theme.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    }
  }
}
