import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, GraduationCap } from 'lucide-react'
import { observeReveals } from './motion.js'
import { schoolShowcase } from './products.js'
import { resolveMediaUrl } from '../../services/publicWebsiteService'
import { useTheme } from '../../context/ThemeContext'
import { onEntrance, preloadNear, reducedMotion } from './visibility.js'

function capture({ src, darkSrc, widths, width, height }, dark, alt, pending = false) {
  const base = dark && darkSrc ? darkSrc : src
  const srcSet = widths.map(w => base + '-' + w + '.webp ' + w + 'w').join(', ')
  return <img key={base} width={width} height={height} data-pending={pending || undefined}
    sizes="auto, 50vw" loading="lazy" decoding="async" alt={alt}
    srcSet={srcSet} src={base + '-' + widths[0] + '.webp'} />
}

function ProductVisual({ layers }) {
  const visual = useRef(null)
  const [compact, setCompact] = useState(() => matchMedia('(max-width: 600px)').matches)
  const [load, setLoad] = useState(!window.IntersectionObserver)
  const { theme } = useTheme()
  const dark = theme === 'dark'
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
    let done = false
    function finish() {
      done = true
      clearTimeout(timeout)
      reducedMotion.removeEventListener('change', finish)
      delete stage.dataset.assembly
    }
    // Do not hold a waiting pose if a capture stalls or cannot be decoded.
    const timeout = setTimeout(finish, 1800)
    reducedMotion.addEventListener('change', finish)
    const images = stage.querySelectorAll('img:not([data-pending])')
    Promise.all([...images].map(img => img.decode())).then(() => {
      if (done) return
      if (reducedMotion.matches) return finish()
      clearTimeout(timeout)
      stage.dataset.assembly = 'playing'
      const moves = stage.getAnimations({ subtree: true }).filter(a => a.animationName === 'school-arrive')
      Promise.allSettled(moves.map(move => move.finished)).then(finish)
    }, finish)
    return finish
  }, [play])

  // Keep the animated layers mounted. Decode replacements at their actual
  // rendered widths, then swap the entire set in one commit.
  useEffect(() => {
    if (!switching) return
    let cancelled = false
    const replacements = [...visual.current.querySelectorAll('img[data-pending]')]
    function swapWhenReady() {
      // Lazy images with sizes="auto" may not have a selected source until
      // layout. Calling decode() earlier can reject even on a successful load.
      if (!replacements.every(img => img.complete && img.naturalWidth)) return
      Promise.all(replacements.map(img => img.decode())).then(() => {
        if (!cancelled) setDisplayed(dark)
      }).catch(() => { /* Keep the last complete set if a replacement fails. */ })
    }
    replacements.forEach(img => img.addEventListener('load', swapWhenReady))
    swapWhenReady()
    return () => {
      cancelled = true
      replacements.forEach(img => img.removeEventListener('load', swapWhenReady))
    }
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
      return <span key={layer.placement} className={'product-layer ' + layer.placement}>
        {capture(image, switching ? displayed : dark, layer.alt)}
        {switching && image.darkSrc && capture(image, dark, '', true)}
      </span>
    })}
  </div>
}


function ProductAction({ product }) {
  const label = product.url ? product.cta_label || 'Explore ' + product.name : 'Contact us'
  return <a className="button primary" href={product.url || '#contact'}>
    {label} <ArrowRight />
  </a>
}

function SchoolShowcase({ product }) {
  const { headline, description, capabilities, layers } = schoolShowcase
  return <article className="product-showcase" data-product="asanschool" id={'product-' + product.slug}
    aria-labelledby={product.slug + '-name'}>
    <div className="product-copy" data-reveal="school">
      <h3 id={product.slug + '-name'}><GraduationCap />{product.name}</h3>
      <p className="product-headline">{product.short_description || headline}</p>
      <p className="product-description">{product.full_description || description}</p>
      <ul>{capabilities.map(([SymbolIcon, label]) =>
        <li key={label}><SymbolIcon />{label}</li>
      )}</ul>
      <ProductAction product={product} />
    </div>
    <ProductVisual layers={layers} />
  </article>
}

function ProductCard({ product }) {
  const image = product.cover_image?.url ? product.cover_image :
    product.media_items?.find(item => item.asset?.url && item.asset.kind === 'image')?.asset
  const description = product.short_description || product.full_description
  return <article className="catalog-card" id={'product-' + product.slug}
    aria-labelledby={product.slug + '-name'} data-reveal="rise">
    {image && <img className="catalog-cover" src={resolveMediaUrl(image.url)}
      alt={image.alt_text || ''} loading="lazy" />}
    <div>
      <h3 id={product.slug + '-name'}>
        {product.logo?.url && <img src={resolveMediaUrl(product.logo.url)} alt="" loading="lazy" />}
        {product.name}
      </h3>
      {description && <p>{description}</p>}
    </div>
    <ProductAction product={product} />
  </article>
}

export default function Products({ products, status, retry }) {
  const catalog = useRef(null)
  useLayoutEffect(() => observeReveals(catalog.current), [products])

  return <section className="products" id="our-products" aria-labelledby="products-title">
    <div className="container" id="projects">
      <div data-reveal="rise">
        <h2 id="products-title">Our <span>products</span></h2>
        <p>Purpose-built software for real-world operations.</p>
      </div>
      <div className="catalog" ref={catalog} aria-busy={status === 'loading'}>
        {products.map(product => product.school
          ? <SchoolShowcase key={product.id} product={product} />
          : <ProductCard key={product.id} product={product} />
        )}
        {!products.length && <div className="catalog-status" role="status">
          {status === 'loading' && 'Loading products…'}
          {status === 'error' && <>Products are temporarily unavailable. <button onClick={retry}>Retry</button></>}
          {status === 'ready' && <a href="#contact">Contact us about your software needs</a>}
        </div>}
      </div>
    </div>
  </section>
}
