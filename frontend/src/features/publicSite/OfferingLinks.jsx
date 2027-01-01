export function ProductLinks({ products }) {
  return <ul>
    {products.map(product => (
      <li key={product.id}><a href={'#product-' + product.slug}>{product.name}</a></li>
    ))}
    {!products.length && <li><a href="#our-products">Our products</a></li>}
  </ul>
}

export function ServiceLinks() {
  return <ul>
    <li><a href="#custom-software">Custom Software Development</a></li>
    <li><a href="#web-mobile">Web &amp; Mobile Applications</a></li>
  </ul>
}
