import { products } from './products.js'

export function ProductLinks() {
  return <ul>
    {products.map(product => (
      <li key={product.slug}><a href={'#product-' + product.slug}>{product.name}</a></li>
    ))}
  </ul>
}

export function ServiceLinks() {
  return <ul>
    <li><a href="#custom-software">Custom Software Development</a></li>
    <li><a href="#web-mobile">Web &amp; Mobile Applications</a></li>
  </ul>
}
