// Noor courtyard mosque. Y up, front faces +Z. All dimensions in metres.
import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { NodeIO } from '@gltf-transform/core'
import { KHRMeshQuantization } from '@gltf-transform/extensions'
import { dedup, quantize, prune } from '@gltf-transform/functions'
import fs from 'node:fs'
import validator from 'gltf-validator'

const scene = new T.Scene(),
  pi = Math.PI,
  tau = pi * 2,
  both = [-1, 1]
let root = scene
function surface(name, color, metalness = 0, roughness = 0.6, emissive = 0) {
  return new T.MeshStandardMaterial({ name, color, metalness, roughness, emissive })
}
const marble = surface('Makrana marble', 0xffffff, 0, 0.4),
  chalk = surface('Ivory carving', 0xfff5e1),
  limestone = surface('Dove limestone', 0xc1b9b2),
  recess = surface('Stone soffits', 0x867978),
  gold = surface('Gold leaf', 0xf0b860, 0.65, 0.28, 0x422204),
  brass = surface('Pierced bronze', 0x915122, 0.42, 0.43),
  tile = surface('Blue zellige', 0x1f4659, 0.12, 0.34),
  oak = surface('Carved teak', 0x492819),
  glass = surface('Amber glass', 0xe9974b, 0.05, 0.32, 0xff8825),
  lamp = surface('Lantern', 0xffebbe, 0.04, 0.3, 0xffcc77)
function push(g, x, y, z, s = 1, a = 0) {
  const node = g.clone()
  node.position.set(x, y, z)
  node.rotation.y = a
  node.scale.setScalar(s)
  root.add(node)
  return node
}
function group(name, draw) {
  const parent = root
  root = new T.Group()
  root.name = name
  draw()
  const g = root
  root = parent
  return g
}
// Combine components by finish inside a reusable piece. Shared pieces stay linked in the GLB.
function piece(name, draw) {
  const set = group(name, draw),
    part = new T.Group(),
    batch = new Map()
  part.name = name
  set.updateMatrixWorld()
  set.traverse((o) => {
    if (!o.isMesh) return
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.applyMatrix4(o.matrixWorld)
    g.deleteAttribute('uv')
    if (o.material === marble) {
      const { position: p, normal: n } = g.attributes,
        uv = []
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i)
        if (Math.abs(n.getY(i)) > 0.88) uv.push(x / 3, z / 3)
        else uv.push((x + z * 0.89) / 3, (y - z * 0.21) / 3)
      }
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    }
    if (!batch.has(o.material)) batch.set(o.material, [])
    batch.get(o.material).push(g)
  })
  for (const [m, gs] of batch) part.add(new T.Mesh(mergeVertices(mergeGeometries(gs), 0.00001), m))
  return part
}
function draw(g, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(g, m)
  o.position.set(x, y, z)
  root.add(o)
  return o
}
function box(x, y, z, w, h, d, m = marble) {
  return draw(new T.BoxGeometry(w, h, d), m, x, y + h / 2, z)
}
function drum(y, r, h, m = marble, top = r, n = 32, x = 0, z = 0) {
  return draw(new T.CylinderGeometry(top, r, h, n), m, x, y + h / 2, z)
}
function orb(x, y, z, r, m = gold) {
  return draw(new T.SphereGeometry(r, 12, 8), m, x, y, z)
}
function ring(n, r, fn) {
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n
    fn(Math.sin(a) * r, Math.cos(a) * r, a, i)
  }
}
function profile(points, m = marble, n = 40) {
  draw(
    new T.LatheGeometry(
      points.map((p) => new T.Vector2(...p)),
      n,
    ),
    m,
  )
}
function extrude(shape, z, d, m, bevel = 0) {
  return draw(
    new T.ExtrudeGeometry(shape, {
      depth: d,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 1,
      curveSegments: 7,
    }),
    m,
    0,
    0,
    z,
  )
}
// Persian pointed arches, with a continuous reveal through the wall.
function curve(w, h) {
  const r = w / 2,
    b = h - r * 1.26,
    q = new T.Shape()
  q.moveTo(-r, 0)
  q.lineTo(-r, b)
  q.bezierCurveTo(-r, b + 0.62 * r, -0.58 * r, h - 0.43 * r, 0, h)
  q.bezierCurveTo(0.58 * r, h - 0.43 * r, r, b + 0.62 * r, r, b)
  q.lineTo(r, 0)
  return q
}
function reveal(w, h, t, z, d, m) {
  const a = curve(w, h).getPoints(9),
    b = curve(w + t * 2, h + t).getPoints(9)
  const shape = new T.Shape([...a, ...b.reverse()])
  shape.closePath()
  extrude(shape, z, d, m)
}
function spandrel(w, h, W, H, z, depth, m) {
  const q = curve(w, h)
  for (const [x, y] of [
    [W / 2, 0],
    [W / 2, H],
    [-W / 2, H],
    [-W / 2, 0],
  ])
    q.lineTo(x, y)
  q.closePath()
  extrude(q, z, depth, m)
}
function star(x, y, z, r, m, n = 8) {
  const q = new T.Shape()
  for (let i = 0; i < 2 * n; i++) {
    const t = (i * pi) / n,
      R = i % 2 ? r * 0.72 : r
    q[i ? 'lineTo' : 'moveTo'](Math.sin(t) * R, Math.cos(t) * R)
  }
  q.closePath()
  const shape = extrude(q, z, 0.016, m)
  shape.position.set(x, y, z)
  return shape
}
const finial = piece('Gilded crescent', () => {
  profile(
    [
      [0.21, 0],
      [0.21, 0.065],
      [0.086, 0.14],
      [0.032, 0.94],
    ],
    gold,
    14,
  )
  for (const [y, r] of [
    [0.23, 0.142],
    [0.49, 0.093],
    [0.68, 0.063],
  ])
    orb(0, y, 0, r)
  const q = new T.Shape()
  q.moveTo(0.236, 0.19)
  q.bezierCurveTo(-0.058, 0.63, -0.545, 0.095, -0.195, -0.207)
  q.bezierCurveTo(-0.05, -0.34, 0.144, -0.3, 0.236, -0.15)
  q.bezierCurveTo(-0.228, -0.406, -0.213, 0.418, 0.236, 0.19)
  extrude(q, -0.032, 0.064, gold, 0.005).position.y = 1.12
})
const lance = piece('Clerestory', () => {
  extrude(curve(0.49, 1.1), 0, 0.03, recess)
  extrude(curve(0.39, 1.01), 0.032, 0.014, glass)
  reveal(0.49, 1.1, 0.044, 0, 0.072, chalk)
  box(0, 0, 0.064, 0.032, 1, 0.026, brass)
  box(0, 0.61, 0.064, 0.43, 0.039, 0.026, brass)
})
function cupola(name, n, flutes, slits) {
  const shell = piece('Fluted marble vault', () => {
    const spline = new T.SplineCurve(
      [
        [2.83, 1.69],
        [3, 2.13],
        [3.04, 2.65],
        [2.93, 3.19],
        [2.61, 3.85],
        [2.13, 4.42],
        [1.4, 4.94],
        [0.66, 5.36],
        [0.25, 5.71],
        [0.025, 5.83],
      ].map((p) => new T.Vector2(...p)),
    )
    const samples = spline.getPoints(n > 100 ? 32 : 21)
    let g = new T.LatheGeometry(samples, n),
      p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const t = (Math.floor(i / samples.length) / n) * tau
      const r = 1 - 0.011 * Math.pow(0.5 + 0.5 * Math.cos(t * flutes), 2)
      p.setXYZ(i, p.getX(i) * r, p.getY(i), p.getZ(i) * r)
    }
    g.computeVertexNormals()
    const normals = g.attributes.normal
    for (let j = 0; j < samples.length; j++) {
      const k = j + samples.length * n
      const v = new T.Vector3().fromBufferAttribute(normals, j)
      v.add(new T.Vector3().fromBufferAttribute(normals, k)).normalize()
      normals.setXYZ(j, v.x, v.y, v.z)
      normals.setXYZ(k, v.x, v.y, v.z)
    }
    draw(g, marble)
    drum(0, 2.78, 1.73, marble, 2.78, 48)
    profile(
      [
        [2.96, 0],
        [2.91, 0.13],
        [2.86, 0.18],
        [2.86, 0.25],
        [2.76, 0.27],
      ],
      limestone,
    )
    profile(
      [
        [2.77, 1.39],
        [2.88, 1.46],
        [2.88, 1.53],
        [3, 1.59],
        [3, 1.68],
        [2.79, 1.73],
      ],
      chalk,
    )
    for (let [y, r] of [
      [0.28, 2.83],
      [1.52, 2.93],
      [1.72, 2.86],
    ])
      drum(y, r, 0.042, gold, r, 48)
    profile(
      [
        [0.82, 5.28],
        [0.59, 5.43],
        [0.28, 5.73],
        [0.28, 5.8],
        [0.1, 5.86],
      ],
      gold,
      32,
    )
    if (flutes >= 24)
      ring(flutes, 0.67, (x, z, a) => {
        const o = orb(x, 5.32, z, 0.127)
        o.scale.set(0.61, 2, 0.42)
        o.rotation.order = 'YXZ'
        o.rotation.set(-0.86, a, 0)
      })
  })
  return group(name, () => {
    push(shell, 0, 0, 0)
    push(finial, 0, 5.77, 0, 1.21)
    if (slits) ring(slits, 2.771, (x, z, a) => push(lance, x, 0.327, z, 0.91, a))
  })
}
const great = cupola('Central dome', 160, 32, 24),
  side = cupola('Side dome', 80, 20, 18),
  small = cupola('Pavilion', 40, 10, 0)
const minaret = group('Minaret', () => {
  const shaft = piece('Octagonal tower', () => {
    drum(0, 1.01, 4.92, marble, 0.86, 8).rotation.y = pi / 8
    drum(4.86, 0.88, 0.68, chalk, 0.74, 8).rotation.y = pi / 8
    drum(5.54, 0.72, 5.28, marble, 0.575, 16)
    drum(10.82, 0.518, 3.44, marble, 0.435, 16)
    drum(14.26, 0.365, 1.84, marble, 0.344, 16)
    for (const [y, r] of [
      [0.02, 1.045],
      [0.38, 1.02],
      [4.81, 0.91],
      [5.45, 0.776],
      [9.97, 0.62],
      [13.39, 0.49],
      [15.7, 0.39],
    ]) {
      drum(y, r, 0.11, limestone, r, 16)
      drum(y + 0.11, r + 0.01, 0.055, gold, r + 0.01, 16)
    }
    for (let [h, r] of [
      [10.6, 1.04],
      [14.01, 0.86],
      [16.23, 0.64],
    ]) {
      profile(
        [
          [r * 0.55, h - 0.46],
          [r * 0.69, h - 0.35],
          [r * 0.69, h - 0.25],
          [r * 0.84, h - 0.21],
          [r * 0.84, h - 0.1],
          [r, h],
          [r, h + 0.11],
          [r * 0.4, h + 0.11],
        ],
        chalk,
        24,
      )
      ring(20, 0.94 * r, (x, z, a) => {
        box(x, h + 0.1, z, r * 0.125, 0.44 * r, 0.075, chalk).rotation.y = a
      })
      for (let y of [h + 0.105, h + 0.09 + 0.43 * r]) drum(y, r, 0.054, gold, r, 24)
      drum(h + 0.16, r * 0.92, 0.32 * r, brass, r * 0.92, 24)
    }
    ring(8, 0.32, (x, z) => drum(16.62, 0.058, 1.02, chalk, 0.052, 8, x, z))
    drum(16.66, 0.223, 0.93, glass, 0.223, 12)
    profile(
      [
        [0.3, 17.48],
        [0.5, 17.57],
        [0.51, 17.64],
        [0.386, 17.69],
        [0.5, 18],
        [0.451, 18.22],
        [0.219, 18.48],
        [0.04, 18.69],
      ],
      marble,
      24,
    )
    drum(17.64, 0.52, 0.055, gold, 0.52, 24)
    drum(18.43, 0.275, 0.31, gold, 0.045, 20)
  })
  push(shaft, 0, 0, 0)
  for (const [y, r, s] of [
    [6.35, 0.682, 1.14],
    [8.48, 0.618, 0.98],
    [11.71, 0.48, 0.91],
    [14.65, 0.35, 0.76],
  ])
    ring(6, r, (x, z, a) => push(lance, x, y, z, s, a))
  push(finial, 0, 18.65, 0, 0.74)
})
const merlon = piece('Lotus parapet', () => {
  const s = curve(0.24, 0.42)
  s.closePath()
  extrude(s, -0.082, 0.164, chalk)
})
function cornice(w, h, d) {
  for (let [y, offset, t, m] of [
    [-0.63, 0.06, 0.1, limestone],
    [-0.53, 0.08, 0.055, gold],
    [-0.22, 0.14, 0.09, limestone],
    [-0.13, 0.34, 0.13, chalk],
    [0, 0.21, 0.065, gold],
    [0.065, 0.155, 0.1, chalk],
  ])
    box(0, h + y, 0, w + offset, t, d + offset, m)
}
const column = piece('Double arcade column', () => {
  box(0, 0, 0, 0.31, 0.23, 0.42, limestone)
  for (const z of [-0.136, 0.136]) {
    drum(0.2, 0.127, 2.13, marble, 0.096, 12, 0, z)
    for (const [y, r, r2, ht, m] of [
      [0.22, 0.154, 0.154, 0.09, chalk],
      [0.31, 0.151, 0.125, 0.11, gold],
      [2.17, 0.128, 0.128, 0.064, gold],
      [2.23, 0.111, 0.185, 0.21, gold],
      [2.44, 0.199, 0.2, 0.062, chalk],
    ])
      drum(y, r, ht, m, r2, 12, 0, z)
  }
})
const bay = piece('Gallery bay', () => {
  spandrel(1.78, 3.55, 2, 4.08, -0.44, 0.44, marble)
  reveal(1.71, 3.51, 0.085, -0.405, 0.465, chalk)
  reveal(1.81, 3.56, 0.026, 0.064, 0.026, gold)
  for (const s of both) {
    star(s * 0.728, 3.29, 0.01, 0.135, gold)
    star(s * 0.728, 3.29, 0.03, 0.1, tile)
  }
  // narrow sash, set behind the colonnade
  extrude(curve(1.33, 3.11), -1.71, 0.14, recess)
  reveal(1.27, 3.09, 0.092, -1.622, 0.12, limestone)
  extrude(curve(1.053, 2.91), -1.55, 0.043, glass)
  for (let k = -2; k <= 2; k++) box(k * 0.21, 0, -1.485, 0.048, 2.83 - Math.abs(k) * 0.18, 0.07, brass)
  for (let i = 1; i <= 5; i++) box(0, i * 0.438, -1.48, 1.12, 0.05, 0.085, brass)
  // hanging hexagonal light
  drum(2.53, 0.016, 1.21, brass, 0.016, 6, 0, -0.59)
  drum(2.19, 0.123, 0.31, lamp, 0.123, 6, 0, -0.59)
  drum(2.5, 0.157, 0.126, gold, 0.019, 6, 0, -0.59)
  drum(2.04, 0.016, 0.15, gold, 0.157, 6, 0, -0.59)
  box(0, 0.12, -1.437, 1.24, 0.31, 0.14, tile)
  // a delicate stone balustrade
  for (let k = -4; k <= 4; k++) {
    box(k * 0.178, 0.114, -0.113, 0.055, 0.4, 0.086, chalk)
    box(k * 0.178, 0.345, -0.113, 0.102, 0.08, 0.105, limestone)
  }
  box(0, 0.501, -0.113, 1.75, 0.068, 0.132, chalk)
  box(0, 0.566, -0.113, 1.75, 0.023, 0.15, gold)
})
const gallery = group('Arcaded wing', () => {
  push(
    piece('Courtyard hall', () => {
      box(0, 0, 0, 11.88, 4.01, 3.72, limestone)
      box(0, 3.95, 0, 12, 0.45, 7.12)
      cornice(12, 4.57, 7.12)
      box(0, 4.109, 0, 12, 0.459, 7.13)
      for (const s of both) {
        box(0, 4.129, 3.569 * s, 12, 0.163, 0.034, tile)
        for (let i = -24; i <= 24; i++)
          box(i * 0.24, 4.156, 3.599 * s, 0.101, 0.101, 0.022, gold).rotation.z = pi / 4
      }
      for (const sign of both) {
        box(sign * 5.87, 0, 0, 0.26, 4.02, 7.04)
        box(0, 0, sign * 3.52, 12, 0.12, 0.41, limestone)
      }
    }),
    0,
    0,
    0,
  )
  for (const sign of both) {
    const angle = sign > 0 ? 0 : pi
    for (let i = -5; i <= 5; i += 2) push(bay, i, 0, sign * 3.56, 1, angle)
    for (let i = -6; i <= 6; i += 2) push(column, i, 0, sign * 3.51)
    for (let i = -14; i <= 14; i++) push(merlon, i * 0.41, 4.71, sign * 3.5, 0.83)
    for (let i = -2; i <= 2; i++) push(lance, sign * 6, 1.36, i * 1.32, 1.44, (sign * pi) / 2)
  }
})
function transom(w, h, z, d, m) {
  const a = curve(w, h)
  for (const [x, y] of [
    [1.26, 0],
    [1.26, 3.94],
    [-1.26, 3.94],
    [-1.26, 0],
  ])
    a.lineTo(x, y)
  a.closePath()
  extrude(a, z, d, m)
}
const portal = group('Iwan', () => {
  push(
    piece('Portal masonry', () => {
      spandrel(4.58, 7.38, 6.31, 8.24, -1.18, 1.18, marble)
      reveal(4.19, 7.02, 0.21, -1.12, 0.85, limestone)
      reveal(4.21, 7.04, 0.051, -0.27, 0.085, gold)
      reveal(4.35, 7.17, 0.142, -0.29, 0.16, chalk)
      reveal(4.54, 7.33, 0.12, -0.08, 0.19, chalk)
      reveal(4.79, 7.51, 0.049, 0.004, 0.057, gold)
      reveal(4.95, 7.61, 0.05, 0.003, 0.035, limestone)
      for (const s of both) {
        box(s * 2.88, 0.02, 0.032, 0.185, 7.9, 0.111, limestone)
        box(s * 2.88, 0.03, 0.105, 0.095, 7.89, 0.06, gold)
        star(s * 1.89, 6.94, 0.024, 0.41, gold, 12)
        star(s * 1.89, 6.94, 0.044, 0.337, tile, 12)
        star(s * 1.89, 6.94, 0.069, 0.239, chalk)
        star(s * 1.89, 6.94, 0.092, 0.118, gold)
        box(s * 2.768, 0, 0.067, 0.764, 0.29, 0.18, limestone)
        for (let j = 0; j < 7; j++) {
          const y = 0.81 + 0.824 * j
          star(s * 2.657, y, 0.02, 0.105, gold)
          star(s * 2.657, y, 0.046, 0.073, tile)
        }
      }
      for (const [y, w, h, d, m] of [
        [7.913, 6.38, 0.074, 0.115, gold],
        [8.0, 6.47, 0.12, 0.217, limestone],
        [8.12, 6.66, 0.13, 0.34, chalk],
        [8.25, 6.46, 0.067, 0.21, gold],
        [8.317, 6.39, 0.094, 0.19, chalk],
      ])
        box(0, y, -0.55, w, h, 1.1 + d, m)
      // deep tiled alcove with a pierced transom
      transom(4.31, 7.19, -1.19, 0.09, tile)
      reveal(3.72, 6.51, 0.065, -1.086, 0.045, gold)
      transom(3.36, 6.17, -1.074, 0.06, glass)
      reveal(3.36, 6.17, 0.134, -1.02, 0.055, brass)
      for (let k = -8; k <= 8; k++) {
        let x = k * 0.198
        const h = 6.15 - Math.abs(x) * 0.76 - 0.19 * x * x
        const start = Math.abs(x) < 1.27 ? 3.94 : 0
        box(x, start, -0.964, 0.044, h - start, 0.055, brass)
      }
      for (let k = 11; k <= 14; k++)
        box(0, 0.382 * k, -0.938, k <= 11 ? 3.35 : (15 - k) * 0.87, 0.054, 0.076, brass)
      star(0, 4.9, -0.88, 0.643, brass, 12)
      star(0, 4.9, -0.86, 0.55, lamp, 12)
      star(0, 4.9, -0.84, 0.429, gold)
      star(0, 4.9, -0.815, 0.33, tile)
      for (const [w, h, d, m] of [
        [3.12, 4.21, -0.923, brass],
        [2.97, 4.17, -0.854, chalk],
        [2.72, 4.05, -0.794, gold],
      ]) {
        box(0, 3.94, d, w, h - 3.94, 0.097, m)
        for (const s of both) box((s * (w + 2.52)) / 4, 0, d, (w - 2.52) / 2, 3.94, 0.097, m)
      }
    }),
    0,
    0,
    0,
  )
  for (let i = -7; i <= 7; i++) push(merlon, i * 0.41, 8.39, 0)
})
const hall = group('Prayer hall', () => {
  push(
    piece('Sanctuary', () => {
      box(0, 7.5, 0, 8.6, 0.23, 8.41)
      cornice(8.6, 7.73, 8.41)
      for (const s of both) {
        box(4.2 * s, 0, 0, 0.2, 7.5, 8.41)
        box(0, 3.94, 4.105 * s, 8.28, 3.56, 0.2)
        for (const t of both) box(2.68 * t, 0, 4.105 * s, 2.84, 3.94, 0.2)
      }
      for (const s of both) {
        box(0, 7.04, 4.209 * s, 8.62, 0.083, 0.094, gold)
        for (const t of both) {
          box(s * 4.19, 0, 4.19 * t, 0.3, 7.72, 0.3, chalk)
          box(s * 4.19, 0.19, 4.19 * t, 0.36, 0.13, 0.36, gold)
        }
      }
    }),
    0,
    0,
    0,
  )
  for (const s of both) {
    push(portal, 0, 0, s * 5.35, 1, s > 0 ? 0 : pi)
    for (const t of both) {
      for (let i = 0; i < 3; i++)
        push(lance, t * 3.607, 0.39 + i * 2.22, s * 4.205, 1.61, s > 0 ? 0 : pi)
      push(small, s * 3.72, 7.885, t * 3.69, 0.279)
    }
    for (let k = -3; k <= 3; k++) push(lance, s * 4.3, 5.05, k * 1.1, 1.51, (s * pi) / 2)
  }
  push(great, 0, 7.866, 0, 1.31)
})
// Hinges are preserved as named nodes so the doors articulate in the browser.
for (const side of both) {
  const leaf = piece(side < 0 ? 'DoorLeft' : 'DoorRight', () => {
    const x = -side * 0.63
    box(x, 0, 0, 1.26, 3.94, 0.116, oak)
    for (const t of both) {
      box(x, 0.055, t * 0.078, 1.16, 3.83, 0.05, brass)
      box(x, 0.135, t * 0.11, 1.004, 3.67, 0.038, oak)
      for (const y of [0.75, 1.96, 3.17]) {
        for (const [depth, r, m] of [
          [0.136, 0.467, gold],
          [0.156, 0.393, oak],
          [0.178, 0.287, brass],
          [0.2, 0.14, gold],
        ]) {
          star(x, y, t * depth, r, m)
        }
      }
      orb(-side * 1.14, 1.77, t * 0.185, 0.076)
    }
  })
  push(leaf, side * 1.26, 0.52, 4.68)
  push(leaf, side * 1.26, 0.52, -4.68)
}
const carpet = surface('Madder carpet', 0x702132),
  border = surface('Woven border', 0xd39860)
const walnut = surface('Walnut ceiling', 0x5b311d)
const prayerHall = piece('Inlaid prayer hall', () => {
  // Back wall, recessed mihrab and stained glass.
  box(0, 0, -3.97, 8.28, 7.38, 0.102, limestone)
  box(0, 0, -3.84, 3.02, 5.44, 0.18, tile)
  const arch = curve(2.05, 4.21)
  arch.closePath()
  extrude(arch, -3.73, 0.06, recess)
  for (const [w, h, t, z, m] of [
    [2, 4.2, 0.12, -3.71, marble],
    [2.27, 4.37, 0.048, -3.73, gold],
    [1.82, 4.08, 0.047, -3.68, gold],
    [1.66, 3.97, 0.05, -3.66, chalk],
  ])
    reveal(w, h, t, z, 0.18, m)
  for (const [r, z, m] of [
    [0.39, -3.727, gold],
    [0.32, -3.7, tile],
    [0.22, -3.672, chalk],
    [0.14, -3.644, gold],
  ])
    star(0, 4.93, z, r, m, 12)
  for (const s of both) {
    box(1.47 * s, 0, -3.727, 0.055, 5.42, 0.09, gold)
    for (const x of [2.12, 3.24]) {
      for (const [w, h, z, m] of [
        [0.9, 3.91, -3.88, tile],
        [0.72, 3.71, -3.805, glass],
      ]) {
        const a = curve(w, h)
        a.closePath()
        const win = extrude(a, z, 0.068, m)
        win.position.x = s * x
        win.position.y = 0.55
      }
      for (let j = -1; j <= 1; j++)
        box(s * x + j * 0.17, 0.56, -3.706, 0.027, 3.46 - Math.abs(j) * 0.1, 0.05, brass)
      for (let j = 1; j <= 8; j++) box(s * x, 0.54 + j * 0.404, -3.71, 0.75, 0.036, 0.07, brass)
    }
    for (const z of [-2.9, -0.34, 2.32]) {
      const x = s * 3.06
      drum(0.09, 0.204, 5.62, marble, 0.17, 20, x, z)
      for (const y of [0.09, 0.37, 4.73, 4.98, 5.36]) {
        drum(y, 0.27, 0.094, gold, 0.27, 16, x, z)
        drum(y + 0.097, 0.231, 0.093, chalk, 0.23, 16, x, z)
      }
      drum(5.42, 0.29, 0.31, gold, 0.49, 16, x, z)
      box(x, 5.72, z, 1, 0.38, 0.95, marble)
      box(s * 4.008, 0.04, z, 0.064, 5.3, 2.32, tile)
      for (let j = 0; j < 4; j++) box(s * 3.972, 0.54 + j * 0.99, z, 0.07, 0.044, 2.34, gold)
    }
  }
  box(0, 5.43, -3.77, 8.2, 0.09, 0.21, gold)
  box(0, 6.12, 0, 8.3, 0.19, 8.2, walnut)
  for (const i of [-3, -1, 1, 3]) {
    box(i, 6, 0, 0.125, 0.13, 8, brass)
    box(0, 6, i, 8, 0.13, 0.13, brass)
  }
  // Prayer rows with gold running borders and raised woven rosettes.
  box(0, 0.002, 0.44, 8.23, 0.032, 9.02, carpet)
  for (let z = -3.81; z < 4.22; z += 1.49) {
    for (const dz of [0, 0.066, 0.147]) box(0, 0.034, z + dz, 8.1, 0.004, 0.023, border)
    for (let j = -4; j <= 4; j++) {
      const x = j * 0.88
      for (const s of both) {
        box(x + s * 0.392, 0.034, z + 0.22, 0.013, 0.004, 1.22, border)
        const edge = box(x + s * 0.193, 0.035, z + 0.34, 0.43, 0.004, 0.018, border)
        edge.rotation.y = -s * 0.52
      }
      for (const [r, y, m] of [
        [0.205, 0.037, border],
        [0.172, 0.042, carpet],
        [0.099, 0.047, border],
      ]) {
        const flower = star(x, y, z + 0.84, r, m)
        flower.rotation.x = -pi / 2
        flower.scale.z = 0.24
      }
    }
  }
})
push(prayerHall, 0, 0.52, 0)
const chandelier = piece('Suspended brass chandelier', () => {
  drum(0, 0.026, 2.27, gold, 0.026, 10)
  for (const [r, y, n] of [
    [1.26, 0.47, 16],
    [0.71, 0.1, 10],
  ]) {
    for (const dy of [0, 0.116])
      draw(new T.TorusGeometry(r, 0.036, 8, 60), gold, 0, y + dy, 0).rotation.x = pi / 2
    ring(n, r, (x, z, a, i) => {
      drum(y - 0.088, 0.041, 0.29, brass, 0.041, 8, x, z)
      drum(y + 0.18, 0.084, 0.24, lamp, 0.064, 10, x, z)
      drum(y + 0.42, 0.089, 0.086, gold, 0.012, 8, x, z)
      orb(x, y - 0.114, z, 0.061, lamp)
      if (i % 2 === 0) {
        const rod = drum(y, 0.015, Math.hypot(r, 1.17), gold, 0.015, 6, x * 0.5, z * 0.5)
        rod.position.y = y + 0.585
        rod.rotation.order = 'YXZ'
        rod.rotation.set(-Math.atan2(r, 1.17), a, 0)
      }
    })
  }
  orb(0, -0.15, 0, 0.22, lamp)
  orb(0, -0.39, 0, 0.063)
})
push(chandelier, 0, 3.96, -1.3, 0.9)

const bollard = piece('Courtyard lamp', () => {
  box(0, 0, 0, 0.254, 0.14, 0.254, limestone)
  drum(0.14, 0.091, 0.5, brass, 0.059, 8)
  drum(0.64, 0.15, 0.06, gold, 0.15, 8)
  drum(0.7, 0.127, 0.31, lamp, 0.127, 8)
  drum(1.01, 0.175, 0.16, gold, 0.026, 8)
  orb(0, 1.2, 0, 0.042)
})
for (const s of both)
  for (const t of both) {
    for (let x of [4.6, 7.52, 10.45, 13.36, 16.3]) push(bollard, x * s, 0.517, t * 6.56)
  }
const structure = group('Noor', () => {
  push(hall, 0, 0, 0)
  for (const s of both) {
    push(gallery, s * 10.3, 0, 0)
    push(side, s * 6.64, 4.715, 0, 0.731)
    push(minaret, s * 15.38, 0, 0.45)
    push(minaret, s * 10.37, 0, -5.07, 0.817)
    for (const x of [9.84, 12.15]) push(small, s * x, 4.706, 1.16, 0.329)
    for (const z of [-2.57, 2.57]) push(small, s * 6.59, 4.72, z, 0.233)
  }
})
push(structure, 0, 0.52, 0)
push(
  piece('Steps and reflecting pool edge', () => {
    box(0, -0.55, 0, 34.4, 0.56, 14.78, limestone)
    box(0, 0, 0, 34.5, 0.14, 14.87, limestone)
    box(0, 0.14, 0, 34.35, 0.08, 14.64, brass)
    box(0, 0.22, 0, 34.25, 0.2, 14.37, marble)
    box(0, 0.42, 0, 34.42, 0.1, 14.41, chalk)
    for (let i = 0; i < 6; i++)
      for (const s of both)
        box(
          0,
          i * 0.086,
          s * (7.1 + (6 - i) * 0.088),
          8.44 - i * 0.29,
          0.087,
          (6 - i) * 0.176,
          i % 2 ? marble : limestone,
        )
  }),
  0,
  0,
  0,
)
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
const io = new NodeIO().registerExtensions([KHRMeshQuantization])
const doc = await io.readBinary(
  new Uint8Array(await new GLTFExporter().parseAsync(scene, { binary: true })),
)
const texture = doc
  .createTexture('Veined stone')
  .setImage(fs.readFileSync('marble.jpg'))
  .setMimeType('image/jpeg')
doc
  .getRoot()
  .listMaterials()
  .find((m) => m.getName() === marble.name)
  .setBaseColorTexture(texture)
await doc.transform(
  dedup(),
  prune(),
  quantize({ pattern: /^(POSITION|NORMAL)$/, quantizePosition: 16, quantizeNormal: 8 }),
)
const out = await io.writeBinary(doc)
const report = await validator.validateBytes(out)
console.log(out.length, report.issues, report.info.totalTriangleCount)
if (report.issues.numErrors) throw Error('Validation failed')
fs.writeFileSync('noor.glb', out)
