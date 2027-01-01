import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'

// DOM focus stays on the non-editable trigger. Previewing a choice never
// changes the value used in the email draft until the visitor commits it.
export function CategoryPicker({ id, name, options, onEdit, required, ...validation }) {
  const control = useRef(null)
  const list = useRef(null)
  const value = useRef(null)
  const search = useRef({ text: '', at: 0 })
  const [selected, setSelected] = useState(-1)
  const [active, setActive] = useState(-1)
  const open = active >= 0
  const listId = id + '-options'

  function close() {
    setActive(-1)
    search.current.text = ''
  }

  function choose(index) {
    setSelected(index)
    value.current.value = options[index]
    onEdit(control.current.form)
    close()
    control.current.focus({ preventScroll: true })
  }

  useLayoutEffect(() => {
    if (!open) return
    const trigger = control.current
    const panel = list.current
    const events = new AbortController()
    const { signal } = events
    const viewport = window.visualViewport

    // Rapid Tab navigation can outrun the browser's smooth focus scroll.
    // Bring the field into view once on opening, then let scrolling dismiss it.
    trigger.focus({ preventScroll: true })
    const initial = trigger.getBoundingClientRect()
    if (initial.top < 0 || initial.bottom > innerHeight) {
      trigger.scrollIntoView({ block: 'center', behavior: 'instant' })
    }

    function position() {
      const box = trigger.getBoundingClientRect()
      const top = viewport?.offsetTop ?? 0
      const bottom = top + (viewport?.height ?? innerHeight)
      if (box.bottom <= top || box.top >= bottom) return close()
      panel.style.width = box.width + 'px'
      const below = bottom - box.bottom - 14
      const above = box.top - top - 14
      const up = below < panel.scrollHeight + 2 && above > below
      panel.dataset.side = up ? 'above' : 'below'
      panel.style.left = box.left + 'px'
      panel.style.maxHeight = Math.max(0, up ? above : below) + 'px'
      panel.style.top = (up ? box.top - panel.offsetHeight - 6 : box.bottom + 6) + 'px'
    }
    function outside(event) {
      if (!panel.contains(event.target) && !trigger.contains(event.target)) close()
    }
    position()
    document.addEventListener('pointerdown', outside, { signal, capture: true })
    document.addEventListener('focusin', outside, { signal })
    window.addEventListener('scroll', position, { signal, passive: true })
    window.addEventListener('resize', position, { signal })
    viewport?.addEventListener('resize', position, { signal })
    viewport?.addEventListener('scroll', position, { signal })
    const size = new ResizeObserver(position)
    size.observe(trigger.form)
    return () => {
      size.disconnect()
      events.abort()
    }
  }, [open])

  useLayoutEffect(() => {
    if (!open) return
    const panel = list.current
    const option = panel.children[active]
    if (option.offsetTop < panel.scrollTop) panel.scrollTop = option.offsetTop
    else if (option.offsetTop + option.offsetHeight > panel.scrollTop + panel.clientHeight) {
      panel.scrollTop = option.offsetTop + option.offsetHeight - panel.clientHeight
    }
  }, [active, open])

  function keydown(event) {
    const { key } = event
    if (key === 'Tab') return close()
    if (event.metaKey || event.ctrlKey || event.isComposing) return
    const last = options.length - 1
    const current = Math.max(selected, 0)
    if (key === 'ArrowDown') setActive(open ? Math.min(last, active + 1) : current)
    else if (key === 'ArrowUp') setActive(open ? Math.max(0, active - 1) : selected < 0 ? last : selected)
    else if (key === 'Home') setActive(0)
    else if (key === 'End') setActive(last)
    else if (key === 'Escape' && open) close()
    else if (key === 'Enter' || key === ' ') {
      if (!event.repeat) {
        if (open) choose(active)
        else setActive(current)
      }
    } else if (key.length === 1 && !event.altKey) {
      const now = performance.now()
      const query = search.current
      const char = key.toLowerCase()
      const repeat = query.text === char
      query.text = now - query.at > 700 || repeat ? char : query.text + char
      query.at = now
      const start = (open ? active : selected) + (query.text.length === 1 ? 1 : 0)
      for (let i = 0; i <= last; i++) {
        const index = (start + i + options.length) % options.length
        if (options[index].toLowerCase().startsWith(query.text)) {
          setActive(index)
          break
        }
      }
    } else return
    event.preventDefault()
    event.stopPropagation()
  }

  return <>
    <input ref={value} type="hidden" name={name} />
    <button ref={control} type="button" id={id} className="category-trigger" role="combobox"
      {...validation} aria-required={required} aria-expanded={open} aria-haspopup="listbox"
      aria-controls={open ? listId : undefined} aria-labelledby={id + '-label'}
      aria-activedescendant={open ? listId + '-' + active : undefined}
      data-placeholder={selected < 0} onKeyDown={keydown}
      onClick={() => open ? close() : setActive(Math.max(selected, 0))}>
      <span>{options[selected] ?? 'Select an option'}</span>
      <ChevronDown />
    </button>
    {open && createPortal(
      <div id={listId} className="category-options" ref={list} role="listbox"
        aria-labelledby={id + '-label'} onMouseDown={event => event.preventDefault()}>
        {options.map((option, i) =>
          <div key={option} role="option" id={listId + '-' + i} aria-selected={selected === i}
            data-active={active === i} onClick={() => choose(i)}>
            {option}
            {selected === i && <Check />}
          </div>)}
      </div>, document.body)}
  </>
}
