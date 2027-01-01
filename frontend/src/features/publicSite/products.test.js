import assert from 'node:assert/strict'
import test from 'node:test'
import { publishedProducts } from './products.js'

test('the catalog stays empty when nothing is published', () => {
  assert.deepEqual(publishedProducts([]), [])
  assert.deepEqual(publishedProducts([null, {}, { name: 'Incomplete' }]), [])
})

test('featured products come first, followed by the school showcase and remaining products in display order', () => {
  const items = [
    { name: 'Pakhlai', slug: 'pakhlai' },
    { name: 'Another product', slug: 'another' },
    { name: 'School Management System', slug: 'school-management-system' },
    { name: 'Featured', slug: 'featured', is_featured: true },
  ]
  const products = publishedProducts(items)
  assert.deepEqual(products.map(item => item.name), ['Featured', 'AsanSchool', 'Pakhlai', 'Another product'])
  assert.equal(products[1].school, true)
  assert.equal(items[2].name, 'School Management System')
})

test('product links use the published product or CTA URL and leave missing destinations to the contact link', () => {
  const item = { name: 'Product', slug: 'product', cta_url: '/details' }
  const [external, relative, missing, unsafe] = publishedProducts([
    { ...item, product_url: 'https://example.org/product' },
    item,
    { ...item, cta_url: '' },
    { ...item, cta_url: 'javascript:void(0)' },
  ])
  assert.equal(external.url, 'https://example.org/product')
  assert.equal(relative.url, '/details')
  assert.equal(missing.url, '')
  assert.equal(unsafe.url, '')
})
