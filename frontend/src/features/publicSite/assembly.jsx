import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { onEntrance, preloadNear, reducedMotion } from './visibility.js'

export function Assembly({ model, expanded, animate, onToggle, directory = '/landing/models/v3', stills = false, preset }) {
  const dashboard = model === 'software-products'
  const asset = dashboard ? 'products' : 'custom'
  const alt = dashboard ? 'Layered dashboard with glass instruments' : 'Modular porcelain and glass cube'
  const base = directory + '/' + asset
  const canvas = useRef(null)
  const reveal = useRef(null)
  const pose = useRef(expanded)
  const [ready, setReady] = useState(false)
  const [separated, setSeparated] = useState(Boolean(animate && !stills && window.IntersectionObserver && !reducedMotion.matches))

  useLayoutEffect(() => {
    if (stills || !window.IntersectionObserver) return
    const controller = new AbortController()
    const { signal } = controller
    const node = canvas.current
    const stage = node.parentElement
    let entrance = animate ? null : false
    let fallback = false, deadline

    function begin(play) {
      entrance = play
      if (!play || fallback) setSeparated(false)
      else if (!reveal.current) {
        // A slow model fetch must not strand the expanded placeholder.
        deadline = setTimeout(() => {
          entrance = false
          setSeparated(false)
        }, 1800)
      }
      reveal.current?.enter(play)
    }
    const stop = animate ? onEntrance(stage, begin) : null
    const cancelLoad = preloadNear(stage, async () => {
      try {
        const { mountStudio } = await import('./studio.js')
        if (signal.aborted) return
        const studio = await mountStudio(node, base, signal, ready => {
          setReady(ready)
          if (ready) setSeparated(false)
        }, preset)
        if (signal.aborted) return
        clearTimeout(deadline)
        if (studio) {
          reveal.current = studio
          studio.expand(pose.current)
          if (entrance != null) studio.enter(entrance)
          return
        }
      } catch (error) {
        if (signal.aborted) return
        console.warn('Using the Blender views', error)
      }
      clearTimeout(deadline)
      fallback = true
      setSeparated(false)
    }, 140)
    return () => {
      clearTimeout(deadline)
      stop?.()
      cancelLoad()
      controller.abort()
      reveal.current = null
    }
  }, [base, stills, preset, animate])

  useEffect(() => {
    pose.current = expanded
    reveal.current?.expand(expanded)
  }, [expanded])

  return (
    <button className={'illustration assembly ' + asset} type="button"
      aria-pressed={expanded} aria-label={'Separate parts. ' + alt} onClick={onToggle} data-ready={ready}>
      <span className="entrance-cue" aria-hidden="true" />
      {!ready && <img src={base + (expanded || separated ? '-expanded.webp' : '-rest.webp')}
        width="900" height="765" loading="lazy" decoding="async" alt={alt} />}
      <canvas ref={canvas} aria-hidden="true" />
    </button>
  )
}
