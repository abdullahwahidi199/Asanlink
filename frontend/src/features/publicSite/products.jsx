import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, X, ZoomIn, ZoomOut } from 'lucide-react'
import { products } from './products.js'
import { useTheme } from '../../context/ThemeContext'
import { onEntrance, preloadNear, reducedMotion, settleWithin } from './visibility.js'

function capture({ src, darkSrc, widths, width, height }, dark, alt, { active, pending } = {}) {
  const base = dark && darkSrc ? darkSrc : src
  const srcSet = widths.map(w => base + '-' + w + '.webp ' + w + 'w').join(', ')
  // Auto sizes use the unscaled layout width, even when the layer is enlarged.
  const sizes = active ? '(max-width: 960px) 90vw, 50vw' : 'auto, 50vw'
  return <img key={base} width={width} height={height} data-pending={pending}
    sizes={sizes} loading="lazy" decoding="async" alt={alt}
    srcSet={srcSet} src={base + '-' + widths[0] + '.webp'} />
}

// A fast scroll can mount lazy images and start the entrance in the same
// frame. With sizes="auto", decode() can reject before layout selects a URL.
function decodeCaptures(images, signal) {
  return Promise.all([...images].map(async img => {
    if (!img.complete || !img.naturalWidth) {
      await new Promise((resolve, reject) => {
        img.addEventListener('load', resolve, { once: true, signal })
        img.addEventListener('error', reject, { once: true, signal })
      })
    }
    return img.decode()
  }))
}

function ScreenshotPreview({ image, dark, alt, onClose }) {
  const dialog = useRef(null)
  const [zoomed, setZoomed] = useState(false)
  const base = dark && image.darkSrc ? image.darkSrc : image.src
  const src = base + '-' + image.widths.at(-1) + '.webp'
  useLayoutEffect(() => { dialog.current.showModal() }, [])

  return <dialog className="product-preview" ref={dialog} aria-label="Enlarged screenshot"
    onClose={onClose} onClick={event => {
      if (event.target === event.currentTarget) event.currentTarget.close()
    }}>
    <div className="preview-tools">
      <button type="button" aria-label={zoomed ? 'Fit to screen' : 'Zoom in'} onClick={() => setZoomed(!zoomed)}>
        {zoomed ? <ZoomOut /> : <ZoomIn />}
      </button>
      <button type="button" aria-label="Close preview" onClick={() => dialog.current.close()}>
        <X />
      </button>
    </div>
    <div className="preview-scroll" data-zoomed={zoomed} tabIndex={zoomed ? 0 : undefined}>
      <img src={src} alt={alt} data-wide={image.width > image.height} />
    </div>
  </dialog>
}

function ProductVisual({ layers }) {
  const visual = useRef(null)
  const [active, setActive] = useState(null)
  const [preview, setPreview] = useState(null)
  const [compact, setCompact] = useState(() => matchMedia('(max-width: 600px)').matches)
  const [load, setLoad] = useState(!window.IntersectionObserver)
  const { theme } = useTheme()
  const dark = theme === 'dark' && layers.some(layer => layer.darkSrc || layer.mobile?.darkSrc)
  // Until the screenshots first enter range, follow theme changes without
  // downloading the previous palette.
  const [displayed, setDisplayed] = useState(dark)
  const switching = load && displayed !== dark
  if (!load && displayed !== dark) setDisplayed(dark)

  const [play, setPlay] = useState(false)
  useLayoutEffect(() => {
    const stage = visual.current
    stage.dataset.assembly = 'waiting'
    const preload = preloadNear(stage, () => setLoad(true))
    const stop = onEntrance(stage, animate => {
      preload()
      setLoad(true)
      if (animate) setPlay(true)
      else delete stage.dataset.assembly
    })
    return () => {
      preload()
      stop()
    }
  }, [])

  useLayoutEffect(() => {
    if (!play) return
    const stage = visual.current
    const controller = new AbortController()
    const { signal } = controller
    function finish() {
      controller.abort()
      clearTimeout(timeout)
      delete stage.dataset.assembly
    }
    // Do not hold a waiting pose if a capture stalls or cannot be decoded.
    const timeout = setTimeout(finish, 1800)
    reducedMotion.addEventListener('change', finish, { signal })
    const images = stage.querySelectorAll('img:not([data-pending])')
    decodeCaptures(images, signal).then(() => {
      if (signal.aborted) return
      if (reducedMotion.matches) return finish()
      clearTimeout(timeout)
      stage.dataset.assembly = 'playing'
      const moves = stage.getAnimations({ subtree: true }).filter(a => a.animationName === 'product-arrive')
      Promise.allSettled(moves.map(move => move.finished)).then(finish)
    }, finish)
    return finish
  }, [play])

  // Keep the animated layers mounted. Decode replacements at their actual
  // rendered widths, then swap the entire set in one commit.
  useEffect(() => {
    if (!switching) return
    const controller = new AbortController()
    const replacements = visual.current.querySelectorAll('img[data-pending]')
    decodeCaptures(replacements, controller.signal).then(() => {
      if (!controller.signal.aborted) setDisplayed(dark)
    }).catch(() => { /* Keep the last complete set if a replacement fails. */ })
    return () => controller.abort()
  }, [switching, dark, compact])

  // Choose the composition before assigning URLs. Dynamically inserting
  // picture sources can fetch the desktop fallback as well as the mobile image.
  useEffect(() => {
    const media = matchMedia('(max-width: 600px)')
    const update = () => setCompact(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  const visible = compact ? layers.filter(layer => layer.mobile !== false) : layers
  return <div className="product-visual" ref={visual}>
    <span className="entrance-cue" aria-hidden="true" />
    {load && visible.map((layer) => {
      const image = compact && layer.mobile || layer
      return <button type="button" key={layer.placement} className={'product-layer ' + layer.placement}
        aria-label={'Enlarge ' + layer.alt} aria-haspopup="dialog" data-active={active === layer || undefined}
        onPointerMove={event => {
          // Scrolling past a stationary mouse should still play the entrance.
          if (event.pointerType === 'mouse' && active !== layer) setActive(layer)
        }}
        onPointerLeave={() => setActive(null)}
        onFocus={event => {
          if (!event.currentTarget.matches(':focus-visible')) return
          settleWithin(visual.current)
          setPlay(false)
          setActive(layer)
        }}
        onBlur={() => setActive(null)}
        onClick={() => setPreview({ image, dark: displayed, alt: layer.alt })}>
        {capture(image, displayed, layer.alt, { active: active === layer })}
        {switching && image.darkSrc && capture(image, dark, '', { pending: true })}
      </button>
    })}
    {preview && <ScreenshotPreview {...preview} onClose={() => setPreview(null)} />}
  </div>
}

function ProductAction({ product }) {
  return <a className="button primary" href={product.url || '#contact'}>
    {product.url ? 'Explore ' + product.name : 'Contact us'} <ArrowRight />
  </a>
}

function ProductShowcase({ product }) {
  const { slug, name, icon: Icon, reverse, headline, description, capabilities, layers } = product
  return <article className="product-showcase" data-product={name.toLowerCase()} data-reverse={reverse}
    id={'product-' + slug} aria-labelledby={slug + '-name'}>
    <div className="product-copy" data-reveal="product">
      <h3 id={slug + '-name'}><Icon />{name}</h3>
      <p className="product-headline">{headline}</p>
      <p className="product-description">{description}</p>
      <ul>{capabilities.map(([SymbolIcon, label]) =>
        <li key={label}><SymbolIcon />{label}</li>
      )}</ul>
      <ProductAction product={product} />
    </div>
    <ProductVisual layers={layers} />
  </article>
}

function ProductCard({ product }) {
  return <article className="catalog-card" id={'product-' + product.slug}
    aria-labelledby={product.slug + '-name'} data-reveal="rise">
    <div>
      <h3 id={product.slug + '-name'}>{product.name}</h3>
      <p>{product.description}</p>
    </div>
    <ProductAction product={product} />
  </article>
}

export default function Products() {
  return <section className="products" id="our-products" aria-labelledby="products-title">
    <div className="container" id="projects">
      <div data-reveal="rise">
        <h2 id="products-title">Our <span>products</span></h2>
        <p>Purpose-built software for real-world operations.</p>
      </div>
      <div className="catalog">
        {products.map(product => product.layers
          ? <ProductShowcase key={product.slug} product={product} />
          : <ProductCard key={product.slug} product={product} />
        )}
      </div>
    </div>
  </section>
}
