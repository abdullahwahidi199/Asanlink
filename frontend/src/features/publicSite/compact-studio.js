import {
  Color, DoubleSide, FrontSide, DirectionalLight, HemisphereLight, MeshPhysicalMaterial, PointLight, NeutralToneMapping
} from 'three'

// Each primary cube cell casts a soft contact shadow on nearby surfaces.
// Integrate its approximate solid angle without a screen-space AO pass.
export function isCell(node) {
  return /^(Backplane|Corner_housing|Optical_cartridge|Structural_key)/.test(node.name)
}

function studioShader(shader, occluders, rimColor) {
  shader.uniforms.rimColor = { value: rimColor }
  shader.fragmentShader = 'uniform vec3 rimColor;\n' + shader.fragmentShader
  if (occluders?.length) {
    shader.uniforms.cells = { value: occluders }
    shader.fragmentShader = 'uniform vec3 cells[' + occluders.length + '];\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      float occ = 0.0;
      for (int i = 0; i < ${occluders.length}; i++) {
        vec3 ray = cells[i] + vViewPosition;
        float invDistance = inversesqrt(max(dot(ray, ray), .25));
        occ += max(dot(normal, ray) * invDistance, 0.0) * invDistance * invDistance;
      }
      float visibility = exp(-.22 * occ);
      reflectedLight.indirectDiffuse *= visibility;
      reflectedLight.indirectSpecular *= visibility;
      reflectedLight.directDiffuse *= mix(1., visibility, .45);
    `)
  }
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
    #ifndef OPAQUE
      float rim = pow(1.0 - clamp(normal.z, 0.0, 1.0), 3.0);
      outgoingLight += rimColor * rim;
      diffuseColor.a = mix(diffuseColor.a, 1.0, rim);
    #endif
    #include <opaque_fragment>
  `)
}

// Blend the theme into the original linear Cycles colors. Preserve the
// differences between the satin, tinted glass and enamel finishes.
const roles = {
  Cobalt: ['primary', 1],
  Ultramarine: ['primary', .7],
  Sky: ['accent', .3],
  Cornflower: ['inlay', .6],
  Midnight: ['primary', .2],
  Crystal: ['accent', .4],
  'Blue glass': ['accent', .35],
  'Sapphire glass': ['primary', .35],
  Porcelain: ['porcelain', .5],
  Frost: ['porcelain', .7]
}

export function syncTheme(canvas, surfaces, scene, cube) {
  const css = getComputedStyle(canvas)
  const palette = {}
  const color = role => palette[role] ??= new Color(css.getPropertyValue('--asset-' + role).trim())
  scene.environmentIntensity = (cube ? .34 : .43) * Number(css.getPropertyValue('--asset-reflection'))
  const fill = color('white').clone().lerp(color('ice'), .55)
  scene.getObjectByName('studio-fill').color.copy(fill)
  scene.getObjectByName('studio-bounce').groundColor.copy(fill)
  scene.getObjectByName('studio-rim').color.copy(color('rim'))
  for (const material of surfaces.values()) {
    const { base, role, gain, rim } = material.userData
    material.color.fromArray(base)
    if (role) material.color.lerp(color(role[0]), role[1])
    material.color.multiplyScalar(gain)
    rim.copy(color('ice')).multiplyScalar(.68)
  }
}

function transmission({ name, glass }, cube) {
  // Tint transmitted rays to compensate for omitting multi-bounce refraction.
  if (cube && glass > .6) return name.includes('Crystal') ? .144 : .20
  if (name.startsWith('Interlayer')) return .73
  if (name === 'Frost | silk face') return .93
  if (name.endsWith('optical resin')) return .66
  if (cube && name.includes('Midnight')) return .64
  return 1
}

export function surface(data, cube, occluders) {
  const { name, color, metalness, roughness, glass, clear, coat } = data
  const opacity = (1 - clear * .67) * (1 - glass * .36)
  const material = new MeshPhysicalMaterial({
    name, metalness, roughness,
    clearcoat: coat, clearcoatRoughness: .14, transparent: opacity < 1,
    side: glass > .6 ? DoubleSide : FrontSide,
    opacity: glass > .6 ? .72 * opacity : opacity, depthWrite: opacity >= .86
  })
  material.forceSinglePass = true
  // Approximate Cycles' angle-dependent reflections on the exposed glass edges.
  material.userData = {
    base: color, role: roles[name.split(' | ')[0]], gain: transmission(data, cube), rim: new Color()
  }
  material.onBeforeCompile = shader => studioShader(shader, occluders, material.userData.rim)
  return material
}

export function lights(renderer, scene, cube, canvas) {
  const css = getComputedStyle(canvas)
  const white = new Color(css.getPropertyValue('--asset-white').trim())
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1.15
  const key = new DirectionalLight(white, 2.8)
  key.position.set(...(cube ? [-3.6,7.5,3.3] : [-3.3,6.9,4.8]))
  key.castShadow = true
  key.shadow.mapSize.set(768,768)
  Object.assign(key.shadow.camera, { left:-3.9, right:3.9, top:3.9, bottom:-3.9, near: .5, far: 18 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = .001
  key.shadow.intensity = .88
  key.shadow.radius = 2.7
  const fill = new PointLight(white, cube ? 30 : 40)
  fill.name = 'studio-fill'
  fill.position.set(5,6,2)
  const back = new PointLight(white, 46)
  back.name = 'studio-rim'
  back.position.set(-1,7,-4)
  const bounce = new HemisphereLight(white, white, 1.14)
  bounce.name = 'studio-bounce'
  scene.add(key, fill, back, bounce)
  return key
}
