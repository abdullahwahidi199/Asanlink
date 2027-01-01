// One observation per untransformed composition. The only input from the
// viewport is a start signal. Playback owns its clock from that point on.
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
export const threshold = .6
const pending = new Map()
const observer = window.IntersectionObserver && new IntersectionObserver(entries => {
  const visible = new Set()
  for (const entry of entries) {
    if (entry.isIntersecting && entry.intersectionRatio >= threshold) visible.add(entry.target)
  }

  // A fast jump can skip every threshold of an intervening group. Check
  // once per observer batch. This includes a clipped tail at the top of the
  // viewport that can no longer reach 60% by going forward.
  const passed = []
  for (const node of pending.keys()) {
    if (!visible.has(node) && node.getBoundingClientRect().top < 0) passed.push(node)
  }
  for (const node of passed) trigger(node, false)
  for (const node of visible) trigger(node, true)
}, { threshold })

function trigger(node, animate) {
  const actions = pending.get(node)
  if (!actions) return
  pending.delete(node)
  observer.unobserve(node)
  for (const run of actions) run(animate)
}

export function settleWithin(root) {
  for (const node of pending.keys()) {
    if (root.contains(node)) trigger(node, false)
  }
}

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) settleWithin(document)
})

export function onEntrance(group, run) {
  if (!observer || reducedMotion.matches || group.closest('[data-instant]')) {
    run(false)
    return () => {}
  }
  const node = group.querySelector(':scope > .entrance-cue') ?? group
  // One cue can start both halves of a two-column composition.
  if (!pending.has(node)) {
    pending.set(node, new Set())
    observer.observe(node)
  }
  const actions = pending.get(node)
  actions.add(run)
  return () => {
    actions.delete(run)
    if (!actions.size && pending.delete(node)) observer.unobserve(node)
  }
}

// Fetching media is independent of the one-shot playback threshold.
export function preloadNear(node, prepare, margin = 420) {
  if (!window.IntersectionObserver) {
    prepare()
    return () => {}
  }
  const preload = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      preload.disconnect()
      prepare()
    }
  }, { rootMargin: margin + 'px 0px' })
  preload.observe(node)
  return () => preload.disconnect()
}
