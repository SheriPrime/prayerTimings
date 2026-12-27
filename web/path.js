import { Vector3 } from 'three'
export const limit = (x) => Math.min(1, Math.max(0, x))
export function ease(a, b, x) {
  const t = limit((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
// Distances are in model metres. Each stop frames a target point in the
// viewport, so changing aspect ratio never stretches the architecture.
export function path(aspect, portrait) {
  const fit = (h, w) => Math.max(h, w / aspect)
  // scroll, range, azimuth, eye level, target level, target Z, field height, screen X and Y
  const keys = [
    [0, 68, 0, 12.3, 9.9, 0, fit(46, 40), 0.5, 0.5],
    [0.13, 51, -0.09, 8.7, 9.5, 0, fit(30, 28), 0.5, 0.513],
    [0.26, 38, -0.5, 4.25, 8.2, 0, fit(24, 18.5), 0.49, 0.546],
    [0.329, 30, -0.34, 3.96, 6.1, 2, fit(18, 13), portrait ? 0.5 : 0.41, 0.535],
    [
      0.398,
      20.8,
      -0.13,
      3.5,
      4.7,
      4.9,
      portrait ? fit(19, 8) : fit(12, 15),
      portrait ? 0.5 : 0.3,
      portrait ? 0.319 : 0.54,
    ],
    [
      0.488,
      19.3,
      -0.054,
      3.84,
      4.7,
      4.9,
      portrait ? fit(18.8, 8) : fit(11.6, 15),
      portrait ? 0.5 : 0.3,
      portrait ? 0.314 : 0.54,
    ],
    // Centre the camera on the entrance and swing the two doors inwards.
    [0.54, 11, 0, 2.61, 2.5, 0, fit(11.8, 6.3), 0.5, 0.5],
    [0.59, 5.3, 0, 2.28, 2.43, 0, fit(6.5, 4.9), 0.5, 0.48],
    [0.646, 7.78, 0, 2.32, 3.55, -3.94, fit(10.45, 6.8), 0.5, portrait ? 0.408 : 0.46],
    [0.703, 7.33, 0, 2.43, 3.65, -3.94, fit(10.25, 6.5), 0.5, portrait ? 0.408 : 0.46],
    [0.755, 6.2, 0, 2.42, 2.62, 0, fit(7.6, 5.7), 0.5, 0.5],
    [0.79, 13.8, 0.023, 6.2, 7.7, 2.9, fit(14.9, 9), 0.5, 0.55],
    [0.833, 20.3, 0.314, 15.2, 13.6, 0, fit(12.2, 10), 0.5, 0.57],
    [0.866, 22, 0.52, 17.7, 15.67, 0, fit(10.2, 8.4), portrait ? 0.5 : 0.28, portrait ? 0.33 : 0.5],
    [0.915, 23, 0.56, 17.9, 15.7, 0, fit(10.3, 8.5), portrait ? 0.5 : 0.28, portrait ? 0.33 : 0.5],
    [1, 35, 0.64, 20, 15, 0, fit(17, 10), 0.5, 0.54],
  ]
  // Monotone cubic interpolation avoids stops and overshoot between views.
  const velocity = keys.map((row, j) =>
    row.map((v, i) => {
      if (!j || j === keys.length - 1) return 0
      const a = (v - keys[j - 1][i]) / (row[0] - keys[j - 1][0]),
        b = (keys[j + 1][i] - v) / (keys[j + 1][0] - row[0])
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
    }),
  )
  const plinth = new Vector3()
  return function (camera, p, hover) {
    let index = 0
    while (index < keys.length - 2 && p > keys[index + 1][0]) index++
    const a = keys[index],
      b = keys[index + 1],
      dt = b[0] - a[0],
      t = limit((p - a[0]) / dt)
    const [, radius, yaw, eye, aim, z, size, x, y] = a.map(
      (v, i) =>
        v +
        (b[i] - v) * t * t * (3 - 2 * t) +
        dt * t * (1 - t) * ((1 - t) * velocity[index][i] - t * velocity[index + 1][i]),
    )
    const angle = yaw + hover * (1 - ease(0.06, 0.27, p))
    camera.position.set(Math.sin(angle) * radius, eye, z + Math.cos(angle) * radius)
    camera.lookAt(0, aim, z)
    camera.aspect = aspect
    camera.fov = (360 / Math.PI) * Math.atan(size / (2 * Math.hypot(radius, eye - aim)))
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[8] = 1 - 2 * x
    camera.projectionMatrix.elements[9] = 2 * y - 1
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
    // Follow the projected stone plinth. The lake drops out of view on approach.
    const edge = plinth.set(0, -0.08, 7.3).project(camera)
    const shore = Math.min(1.13, Math.max(0.52, (1 - edge.y) / 2 - Math.abs(Math.sin(angle)) * 0.03))
    const inside = p > 0.53 && p < 0.78
    return [inside ? 1.12 : shore, -angle * 1.52, inside]
  }
}
