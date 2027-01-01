import {
  BufferAttribute, BufferGeometry, Color, Matrix3, PerspectiveCamera, Points, Scene, ShaderMaterial, Vector3, WebGLRenderer
} from 'three'

const rad = Math.PI / 180

const landVertex = `
  uniform vec3 land, shade, light;
  uniform float size, seconds, focal, eye, wave, strength;
  uniform vec3 pointer;
  uniform vec2 edges, clearance;
  uniform mat3 orientation;
  uniform bool compact;
  varying vec2 trail;
  varying vec4 ink;

  // Stable per-point variation in object space. All offsets go to zero at
  // rest, so the source position buffer always remains the geographic map.
  vec3 seed(vec3 point) {
    vec3 h = fract(point * vec3(143.16, 79.32, 97.37));
    h += dot(h, h.yzx + 19.19);
    return fract((h.xxy + h.yzz) * h.zyx);
  }

  // In sphere radii, +Y is up and +Z points toward the camera. Project
  // from beyond the hero edges, including the near-lens stream.
  vec3 outside(vec2 screen, float z) {
    return vec3(screen * (eye - z) / focal, z);
  }

  vec3 sphere(vec2 angles) {
    return vec3(sin(angles.x) * cos(angles.y), sin(angles.y), cos(angles.x) * cos(angles.y));
  }

  // The last Bezier handle uses the orbital velocity at contact. Both
  // position and velocity match when flight changes to spherical motion.
  vec3 flight(vec3 a, vec3 b, vec3 c, vec3 d, float t, bool bright) {
    float u = t*t*(2. - t);
    vec3 ab = mix(a, b, u);
    vec3 bc = mix(b, c, u);
    vec3 cd = mix(c, d, u);
    vec3 left = mix(ab, bc, u);
    vec3 right = mix(bc, cd, u);
    vec3 point = mix(left, right, u);
    if (bright && !compact) {
      vec3 v = 3. * (right - left) * t * (4. - 3.*t);
      vec2 projected = v.xy + point.xy * v.z / (eye - point.z);
      trail = projected * vec2(-1., 1.) * (.68 / max(1., length(projected)*.55))
        * (1. - smoothstep(.65, 1., t));
    }
    return point;
  }

  vec3 assemble(vec3 target, inout float diameter, inout float opacity, inout vec3 color) {
    vec3 h = seed(position);
    vec3 home = orientation * position;
    float lane = h.y - .5;
    float spread = fract(h.x * 73.1) - .5;
    // Assign neighboring destinations to the same stream. A few brighter
    // dots carry the ribbon while the rest stay faint until they separate.
    bool eastern = home.x > .22 + .13*lane || (home.z < 0. && home.x > 0.);
    bool north = home.y > .13 + .12*lane;
    float density = eastern ? .075 : (north ? .05 : .095);
    bool bright = h.z < density * (compact ? .55 : 1.);
    vec3 a, b;
    vec2 entry, velocity;
    float delay;
    // A portrait crop can put the right edge inside the projected globe.
    float reach = min(1., edges.x);
    if (eastern) {
      // From below, curling up around the left limb and across to Asia.
      float bend = clamp(-clearance.x / .71, .52, 1.);
      a = outside(vec2(-.015 + .21*lane, -edges.y - .035), .26 + .6*spread);
      b = vec3((-.53 + .13*lane)*bend, -.35, .73 + .32*spread);
      entry = vec2(-.32*bend, -.075);
      velocity = vec2(1.64*bend, .43);
      delay = .01;
    } else if (north) {
      // Upper right, curving west over the northern hemisphere.
      float rise = clamp((clearance.y - .12) / .66, .23, 1.);
      a = outside(vec2(edges.x + .04, (.29 + .19*lane)*rise), .3 + .6*spread);
      b = vec3(.84*reach, (.71 + .16*lane)*rise, .52 + .32*spread);
      entry = vec2(.42*reach, .44*rise);
      velocity = vec2(-1.97*reach, -.38*rise);
      delay = 0.;
    } else {
      // Close to the lens, banking down and away toward Africa.
      a = outside(vec2(edges.x + .16, .01 + .17*lane), eye - 1.45 - .34*spread);
      b = vec3(.55*reach, -.40 + .13*lane, 2.17 + .38*spread);
      entry = vec2(.13, -.39);
      velocity = vec2(-1.72, .27);
      delay = .095;
    }

    entry += vec2(lane * .135, .05*spread + .092*lane);
    velocity *= 1. + .16*spread;
    float start = .30 + delay + .53*h.x;
    if (seconds <= start) return a;
    float travel = .60 + .10*h.y;
    float contact = start + travel;
    // A west-to-east arrival front makes adjacent parts of the map resolve together.
    float front = smoothstep(-.72, .82, home.x + .2*home.y);
    float finish = 1.74 + .56*front + .10*(1. - home.z) + .15*h.x + .06*h.y + .48*pow(h.x, 6.);
    float t = clamp((seconds - contact) / (finish - contact), 0., 1.);
    if (t >= 1.) return target;

    vec3 point;
    if (seconds < contact) {
      vec3 gate = sphere(entry);
      vec3 east = vec3(cos(entry.x), 0., -sin(entry.x));
      vec3 tangent = east * (cos(entry.y) * velocity.x) + cross(gate, east) * velocity.y;
      point = flight(a, b, gate - tangent * (travel / 3.), gate,
        (seconds - start) / travel, bright);
    } else {
      // Keep the strands together around the sphere before easing each
      // longitude and latitude to its own rotating geographical coordinate.
      vec2 destination = vec2(atan(target.x, target.z), asin(clamp(target.y, -1., 1.)));
      vec2 arc = entry + velocity * (seconds - contact) * (1. - .92*t);
      point = sphere(mix(arc, destination, smoothstep(.12, 1., t)));
    }

    float settle = smoothstep(.55, .98, t);
    float depth = smoothstep(-.2, 1.5, point.z);
    float sizeFactor = (bright ? 1.04 : .55) * (.78 + .28*depth + .24*spread);
    diameter = mix(size * sizeFactor * min(1., (eye - point.z) / 3.), diameter, settle);
    float glint = bright ? .74 + .25*depth : (compact ? .008 : .019);
    float visible = mix(1., smoothstep(.18, .38, point.z), smoothstep(.0, .42, t));
    float release = 1. - .72 * smoothstep(.22, .61, t);
    vec2 screen = point.xy * focal / (eye - point.z);
    // Keep the flying strands clear of the copy. Only the settled map
    // extends into the hero's existing CSS edge fades.
    float clear = smoothstep(0., .13, min(screen.x - clearance.x, clearance.y - screen.y));
    opacity = mix(glint * visible * release, opacity, settle) * mix(clear, 1., smoothstep(.88, 1., t));
    color = mix(mix(land, light, .17 + .61*h.y), color, settle);
    return point;
  }

  void main() {
    trail = vec2(0.);
    vec3 p = mat3(modelViewMatrix) * position;
    vec3 point = p;
    float noise = fract(52.982 * fract(dot(position, vec3(41.23, 81.64, 35.12))));
    float depth = smoothstep(.2, .83, p.z);
    float tint = smoothstep(-.6, .5, p.x - p.y);
    vec3 color = mix(land, shade, .4 * tint);
    color = mix(color, light, .48 + .23 * noise + .16 * p.y);
    color = mix(color, vec3(dot(color, vec3(.213, .715, .072))), .23);
    float alpha = (.13 + .87 * depth) * (.84 + .16 * noise);
    float diameter = size * (.92 + .16 * noise) * (1. - .25 * (1. - depth));

    // A narrow moving band follows the curvature of the lit hemisphere.
    float band = 1. - smoothstep(.0, .18, abs(p.x + .26*p.y - .21*p.z - wave));
    float glow = band * strength;
    color = mix(color, light, .78 * glow);
    alpha = min(1., alpha + glow * .18) * smoothstep(.18, .29, p.z);
    diameter *= 1. + .15 * glow;

    if (seconds < FORMATION_SECONDS) point = assemble(p, diameter, alpha, color);
    if (pointer.z > 0.) {
      vec2 delta = p.xy * focal / (eye - p.z) - pointer.xy;
      float nearPointer = (1. - smoothstep(.02, .23, length(delta))) * pointer.z;
      point.xy += .2 * delta * nearPointer;
      point.z += .036 * nearPointer;
      diameter *= 1. + .12 * nearPointer;
    }

    ink = vec4(color, alpha);
    gl_Position = projectionMatrix * vec4(point.xy, point.z - eye, 1.);
    gl_PointSize = diameter * (1. + length(trail)) / (eye - point.z);
    if (ink.a <= 0.) gl_Position.w = -1.;
  }
`

const landFragment = `
  varying vec4 ink;
  varying vec2 trail;
  void main() {
    vec2 coord = gl_PointCoord - .5;
    float fade = 1.;
    if (dot(trail, trail) > .0001) {
      coord = coord * (1. + length(trail)) + .5 * trail;
      float t = clamp(dot(coord, trail) / dot(trail, trail), 0., 1.);
      coord -= t * trail;
      fade -= .86 * t;
    }
    float r = length(coord);
    float aa = .5 * fwidth(r);
    gl_FragColor = vec4(ink.rgb, ink.a * fade * (1. - smoothstep(.42-aa, .42+aa, r)));
  }
`

export function createScene(context, positions, cameraSetup) {
  const { pitch, yaw, roll, distance, focal, formation } = cameraSetup
  const renderer = new WebGLRenderer({ canvas: context.canvas, context, alpha: true })
  const scene = new Scene()
  const camera = new PerspectiveCamera()
  camera.position.z = distance

  const uniforms = {
    size: { value: 1 },
    orientation: { value: new Matrix3() },
    focal: { value: focal },
    eye: { value: distance },
    seconds: { value: formation },
    compact: { value: false },
    edges: { value: [0, 0] },
    clearance: { value: [0, 0] },
    pointer: { value: new Vector3() },
    wave: { value: -2 },
    strength: { value: 0 },
    land: { value: new Color() },
    shade: { value: new Color() },
    light: { value: new Color() }
  }
  const material = new ShaderMaterial({
    defines: { FORMATION_SECONDS: formation },
    uniforms, vertexShader: landVertex, fragmentShader: landFragment,
    transparent: true, depthTest: false, depthWrite: false
  })
  const land = new BufferGeometry()
  land.setAttribute('position', new BufferAttribute(positions, 3))
  const world = new Points(land, material)
  // Stream membership uses the original geographic orientation.
  world.rotation.set(pitch, yaw, roll, 'ZXY')
  world.updateMatrix()
  uniforms.orientation.value.setFromMatrix4(world.matrix)
  scene.add(world)

  let previousLayout, previousPalette
  function render(layout, palette, angle, pose) {
    const { width, height, radius, dpr, x, y } = layout
    if (layout !== previousLayout) {
      renderer.setDrawingBufferSize(width, height, dpr)
      camera.fov = 2 * Math.atan(height / (2 * radius * focal)) / rad
      uniforms.compact.value = layout.compact
      uniforms.edges.value[0] = (width - x) / radius
      uniforms.edges.value[1] = (Math.max(height, layout.viewportHeight) - y) / radius
      const copyEdge = Math.max(.485 * width, layout.copyRight + 10)
      uniforms.clearance.value[0] = layout.stacked ? -2 : (copyEdge - x) / radius
      uniforms.clearance.value[1] = layout.stacked ? (y - layout.copyBottom) / radius : 2
      uniforms.size.value = radius * dpr * focal * .0081
      camera.setViewOffset(width, height, width / 2 - x, height / 2 - y, width, height)
      previousLayout = layout
    }
    if (palette !== previousPalette) {
      for (const name in palette) {
        uniforms[name].value.setStyle(palette[name]).convertLinearToSRGB()
      }
      previousPalette = palette
    }
    uniforms.seconds.value = pose.seconds
    uniforms.wave.value = pose.wave
    uniforms.strength.value = pose.strength
    uniforms.pointer.value.set(pose.x, pose.y, pose.hover)
    world.rotation.set(pitch + pose.tilt, yaw - angle + pose.turn, roll, 'ZXY')
    renderer.render(scene, camera)
  }
  return { render, dispose() {
    land.dispose()
    material.dispose()
    renderer.dispose()
  } }
}
