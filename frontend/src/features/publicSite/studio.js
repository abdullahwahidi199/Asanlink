import { PCFShadowMap, PMREMGenerator, Scene, Vector3, WebGLRenderer } from 'three'
import * as compact from './compact-studio.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

import { reducedMotion } from './visibility.js'

const assemblyMs = 1500
const hoverMs = 480
const clamp = value => Math.min(1, Math.max(0, value))
const smooth = t => t * t * (3 - 2 * t)

// Arrival windows address named Blender parents. Hover always uses all
// original samples in lockstep, including the authored holds at either end.
function arrival(node, cube) {
  if (cube) {
    if (/^(Structural|Coupling)/.test(node.name)) return [0, .58]
    if (/^Optical_cartridge/.test(node.name)) return [.14, .74]
    if (/^Corner/.test(node.name)) return [.24, .88]
    return [.44, 1]
  }
  const order = parseInt(node.name, 10)
  if (order === 2) return [0, .3]
  if (order <= 5) return [.08 * (order - 3), .52 + .12 * (order - 3)]
  return [.26 + .045 * (order - 6), .86 + .046 * (order - 6)]
}

export async function mountStudio(canvas, base, signal, onReady, preset = compact) {
  const context = canvas.getContext('webgl2', { alpha:true, antialias:true })
  if (!context) return
  const response = await fetch(base + '.glb', { signal })
  if (!response.ok) throw Error('Model unavailable: ' + response.status)
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const { scene: assembly } = await loader.parseAsync(await response.arrayBuffer(), '')
  if (signal.aborted) return
  const scene = new Scene()
  scene.add(assembly)
  const cube = base.endsWith('/custom')
  const cells = []
  const occluders = []
  const surfaces = new Map()
  const tracks = []
  const charts = []
  let camera
  assembly.traverse(node => {
    if (node.isCamera) camera = node
    if (cube && preset.isCell?.(node)) {
      cells.push(node)
      occluders.push(new Vector3())
    }
    if (node.userData.poses) {
      const [start, finish] = arrival(node, cube)
      tracks.push({ node, values: node.userData.poses, start, finish })
    }
    if (!cube && /^(Histogram|Distribution|Inlay)/.test(node.name)) {
      charts.push({ node, scale: node.scale.clone(), delay: .48 + .025 * (charts.length % 9) })
    }
    if (!node.isMesh) return
    const key = node.userData.surface
    if (!surfaces.has(key)) surfaces.set(key, preset.surface(JSON.parse(key), cube, occluders))
    node.material = surfaces.get(key)
    node.castShadow = node.material.opacity > .56
    node.receiveShadow = true
  })
  const { span, aspect } = JSON.parse(camera.userData.studio)
  const renderer = new WebGLRenderer({canvas, context, alpha:true, antialias:true})
  const generator = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const reflections = generator.fromScene(room, .035, .1, 100, { size: 128 })
  scene.environment = reflections.texture
  room.dispose()
  generator.dispose()
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const key = preset.lights(renderer, scene, cube, canvas)

  const end = tracks[0].values.length / 3 - 1
  const next = new Vector3()
  let drawn = false, assembled = false, starting = false, startedAt
  let goal = 0, hover = 0, animation = 0, last = null

  function draw(now) {
    animation = 0
    if (document.hidden || context.isContextLost()) return
    if (starting && startedAt == null) startedAt = now
    const progress = assembled ? 1 : starting ? clamp((now - startedAt) / assemblyMs) : 0
    if (progress === 1) assembled = true

    // Play the original eased tracks on a single clock. Even a hover that
    // began during assembly starts at the joined pose after the last frame.
    if (assembled) {
      const step = Math.max(0, now - (last ?? now)) * end / hoverMs
      hover = reducedMotion.matches ? goal
        : hover + Math.sign(goal - hover) * Math.min(step, Math.abs(goal - hover))
    }
    canvas.parentElement.style.setProperty('--pose', assembled ? hover / end : 1 - smooth(progress))
    for (const { node, values, start, finish } of tracks) {
      const frame = !assembled ? end * (1 - clamp((progress - start) / (finish - start))) : hover
      const index = Math.floor(frame)
      node.position.fromArray(values, 3*index)
      if (frame !== index) node.position.lerp(next.fromArray(values, 3*(index+1)), frame-index)
    }
    for (const { node, scale, delay } of charts) {
      const amount = smooth(clamp((progress - delay) / .31))
      node.visible = amount > 0
      node.scale.copy(scale).multiplyScalar(amount)
    }
    if (cells.length) {
      camera.updateMatrixWorld()
      cells.forEach((cell,i) => cell.getWorldPosition(occluders[i]).applyMatrix4(camera.matrixWorldInverse))
    }
    renderer.render(scene,camera)
    if (!drawn) onReady(true)
    drawn = true
    last = assembled && hover !== goal ? now : null
    if ((!assembled && starting) || last !== null) invalidate()
  }

  function invalidate() {
    if (!animation && !document.hidden && !signal.aborted) animation = requestAnimationFrame(draw)
  }
  function resize() {
    const { clientWidth:w, clientHeight:h } = canvas
    if (!w || !h) return
    const dpr = Math.min(2, Math.max(devicePixelRatio, 1.25), Math.sqrt(1400000 / (w * h)))
    renderer.setDrawingBufferSize(w, h, dpr)
    const right = span * Math.max(1,w/h/aspect) / 2
    Object.assign(camera, {left:-right,right,top:right*h/w,bottom:-right*h/w})
    camera.updateProjectionMatrix()
    invalidate()
  }
  const sizing = new ResizeObserver(resize)
  sizing.observe(canvas)
  let theme
  if (preset.syncTheme) {
    const recolor = () => {
      preset.syncTheme(canvas, surfaces, scene, cube)
      invalidate()
    }
    recolor()
    theme = new MutationObserver(recolor)
    theme.observe(document.documentElement, { attributes:true, attributeFilter:['class', 'style', 'data-theme'] })
  }
  document.addEventListener('visibilitychange',resize,{signal})
  reducedMotion.addEventListener('change', () => {
    assembled = true
    hover = goal
    invalidate()
  }, { signal })
  canvas.addEventListener('webglcontextlost',e => { e.preventDefault(); drawn = false; onReady(false) },{signal})
  canvas.addEventListener('webglcontextrestored',resize,{signal})
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(animation)
    sizing.disconnect()
    theme?.disconnect()
    assembly.traverse(n => n.geometry?.dispose())
    for (const m of surfaces.values()) m.dispose()
    reflections.dispose()
    key.shadow.dispose()
    renderer.dispose()
  }, {once:true})
  resize()
  return {
    enter(animate) {
      if (animate && !reducedMotion.matches) starting = true
      else assembled = true
      invalidate()
    },
    expand(expanded) {
      goal = expanded ? end : 0
      if (assembled && goal !== hover) invalidate()
    }
  }
}
