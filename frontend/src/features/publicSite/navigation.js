export function bindNavigation(root, signal) {
  const toggle = root.querySelector('.toggle')
  const explore = root.querySelector('.secondary')
  const controls = [...root.querySelectorAll('.nav-item > button')]
  const mobile = matchMedia('(max-width: 760px)')
  let lastTrigger

  function showPanel(id) {
    for (const control of controls) {
      const open = control.getAttribute('aria-controls') === id
      root.querySelector('#' + control.getAttribute('aria-controls')).hidden = !open
      control.setAttribute('aria-expanded', open)
    }
    explore.setAttribute('aria-expanded', id === 'products')
  }

  function closeMenu() {
    showPanel(null)
    toggle.setAttribute('aria-expanded', false)
  }

  root.querySelector('nav').addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu()
  }, { signal })

  toggle.addEventListener('click', () => {
    if (toggle.getAttribute('aria-expanded') === 'true') closeMenu()
    else toggle.setAttribute('aria-expanded', true)
  }, { signal })

  for (const control of [...controls, explore]) {
    control.addEventListener('click', () => {
      const opening = control.getAttribute('aria-expanded') !== 'true'
      if (!opening && control === explore) return closeMenu()
      lastTrigger = control
      showPanel(opening ? control.getAttribute('aria-controls') : null)
      if (control === explore) {
        if (mobile.matches) toggle.setAttribute('aria-expanded', true)
        controls[0].focus()
      }
    }, { signal })
  }

  function dismissOutside(event) {
    if (!event.target.closest('nav, .toggle, .secondary')) closeMenu()
  }

  document.addEventListener('click', dismissOutside, { signal })
  document.addEventListener('focusin', dismissOutside, { signal })
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return
    if (root.querySelector('.nav-item button[aria-expanded="true"]')) {
      showPanel(null)
      if (lastTrigger === explore) closeMenu()
      lastTrigger.focus()
    } else if (toggle.getAttribute('aria-expanded') === 'true') {
      closeMenu()
      toggle.focus()
    }
  }, { signal })
  mobile.addEventListener('change', closeMenu, { signal })
}
