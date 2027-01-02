import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { products } from './products.js'

test('the homepage always includes AsanSchool and Pakhlai in display order', () => {
  assert.deepEqual(products.map(product => product.name), ['AsanSchool', 'Pakhlai'])
  assert.deepEqual(products.map(product => product.slug), ['school-management-system', 'pakhlai'])
  assert.equal(products[1].url, 'https://pakhlai.com/')
})

test('both showcases include their screenshot layers in display order', () => {
  const [school, pakhlai] = products
  assert.deepEqual(school.layers.map(layer => layer.placement), ['dashboard', 'invoice', 'schedule', 'phone'])
  const placements = ['live-floor', 'mobile-dashboard', 'qr-menu', 'menu-management']
  assert.deepEqual(pakhlai.layers.map(layer => layer.placement), placements)
  assert.ok(pakhlai.layers.every(layer => layer.mobile !== false))
})

test('all desktop, mobile and theme screenshot variants are bundled', () => {
  for (const layer of products.flatMap(product => product.layers)) {
    for (const image of [layer, layer.mobile].filter(Boolean)) {
      for (const base of [image.src, image.darkSrc].filter(Boolean)) {
        for (const width of image.widths) {
          const asset = base + '-' + width + '.webp'
          assert.ok(existsSync(new URL('../../../public' + asset, import.meta.url)), asset)
        }
      }
    }
  }
})
