import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { products } from './products.js'

test('the homepage always includes AsanSchool and Pakhlai in display order', () => {
  assert.deepEqual(products.map(product => product.name), ['AsanSchool', 'Pakhlai'])
  assert.deepEqual(products.map(product => product.slug), ['school-management-system', 'pakhlai'])
  assert.equal(products[1].url, 'https://pakhlai.com/')
})

test('all desktop and mobile school screenshots are bundled for both themes', () => {
  const { layers } = products[0]
  assert.deepEqual(layers.map(layer => layer.placement), ['dashboard', 'invoice', 'schedule', 'phone'])
  for (const layer of layers) {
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
