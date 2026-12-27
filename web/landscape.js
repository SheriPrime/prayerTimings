// Draw the background once per change of size or sky. The lake uses the actual model render.
const palettes = [
  ['#0b1934', '#505986', '#e19890', '#ffce99', '#695a78', '#343555', '#111e39'],
  ['#0c345c', '#418ec5', '#add5e4', '#ffefcc', '#7ba1b4', '#3b657d', '#193751'],
  ['#102c4b', '#527991', '#edb27d', '#ffe4a4', '#ae8276', '#635774', '#233550'],
  ['#101837', '#584377', '#ea806b', '#ffbc75', '#9e6270', '#443556', '#131f39'],
  ['#040e22', '#102b52', '#6476a1', '#ffb295', '#495782', '#2c3964', '#101c36'],
]
let seed = 14
function rand() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
const grid = Float32Array.from({ length: 65536 }, rand)
function noise(x, y) {
  const u = Math.floor(x),
    v = Math.floor(y),
    a = x - u,
    b = y - v,
    i = (u + 256 * v) & 65535
  const l = a * a * (3 - 2 * a),
    r = b * b * (3 - 2 * b)
  return (
    (1 - r) * (grid[i] * (1 - l) + grid[(i + 1) & 65535] * l) +
    r * (grid[(i + 256) & 65535] * (1 - l) + grid[(i + 257) & 65535] * l)
  )
}
function mist(ctx, w, h, p) {
  const c = document.createElement('canvas')
  c.width = Math.min(w, 1100)
  c.height = Math.min(h, 440)
  const a = c.getContext('2d'),
    data = a.createImageData(c.width, c.height)
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const X = x / c.width,
        Y = y / c.height,
        i = (y * c.width + x) * 4
      let u = X * 4,
        v = Y * 18 + 1.55 * (X - 0.5) ** 2 + noise(4 * X, 4 * Y) * 0.85
      let d = 0
      for (let t = 1; t <= 64; t *= 2) d += (noise(u * t, v * t) - 0.5) / t ** 0.8
      let q = Math.max(0, Math.min(1, (Y - 0.23) * 3, (1 - Y) * 7))
      data.data[i] = 255
      data.data[i + 1] = p === 1 ? 255 : 204
      data.data[i + 2] = p === 1 ? 255 : 179
      data.data[i + 3] = Math.min(255, Math.max(0, d - 0.09) * q * (p === 4 ? 47 : p === 1 ? 175 : 96))
    }
  a.putImageData(data, 0, 0)
  ctx.drawImage(c, 0, 0, w, h)
}
export function landscape(c, clouds, hills, p, state) {
  const reset = (canvas) => {
    canvas.width = c.width
    canvas.height = c.height
    return canvas.getContext('2d')
  }
  const cloud = reset(clouds),
    mountains = reset(hills)

  seed = 434
  const w = c.width,
    h = c.height,
    ctx = c.getContext('2d'),
    k = Math.min(w, h * 1.9) / 1000
  const colors = palettes[p],
    night = p === 4
  const g = ctx.createLinearGradient(0, 0, 0, h)
  ;[0, 0.46, 0.732, 0.912].forEach((v, i) => g.addColorStop(v, colors[i]))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  const glow = (x, y, r, color) => {
    const b = ctx.createRadialGradient(x, y, 0, x, y, r)
    b.addColorStop(0, color)
    b.addColorStop(1, color.slice(0, 7) + '00')
    ctx.fillStyle = b
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  glow(0.45 * w, 0.99 * h, 0.65 * w, night ? '#ef9d732d' : '#ffda8575')
  if (p === 0 || p >= 3) {
    ctx.fillStyle = '#fff9e7'
    for (let j = 0; j < (w * h) / 1550; j++) {
      const x = rand() * w,
        y = rand() * 0.81 * h,
        r = (0.22 + rand() ** 5 * 1.02) * Math.sqrt(k)
      ctx.globalAlpha = (0.14 + 0.84 * rand()) * (1 - y / h) * (night ? 1 : 0.72)
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
      if (r > k * 0.95 && rand() > 0.8) {
        ctx.fillRect(x - 0.35 * k, y - r * 3, 0.7 * k, 6 * r)
        ctx.fillRect(x - r * 3, y - 0.35 * k, 6 * r, 0.7 * k)
      }
    }
    ctx.globalAlpha = 1
  }
  // Render the illuminated fraction as scanlines of a sphere. The lit side
  // switches after full moon, as seen from Pakistan.
  const narrow = w < 0.85 * h
  if (state.moon) {
    const { x: u, y: v } = state.moon
    const x = u * w,
      y = Math.max(narrow ? 0.445 : 0.285, v) * h,
      r = Math.min(0.033 * w, 0.031 * h)
    glow(x, y, 5 * r, '#ffeabb29')
    glow(x, y, r * 1.6, '#fff6d31f')
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-0.24)
    ctx.fillStyle = '#142d49'
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.fill()
    if (state.moonPhase > 0.5) ctx.scale(-1, 1)
    ctx.beginPath()
    ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2)
    for (let j = 60; j >= 0; j--) {
      const dy = j / 30 - 1
      ctx.lineTo((1 - 2 * state.fraction) * r * Math.sqrt(Math.max(0, 1 - dy * dy)), r * dy)
    }
    ctx.closePath()
    ctx.fillStyle = '#fff6cf'
    ctx.fill()
    ctx.restore()
  }
  if (state.sun) {
    const central = Math.abs(state.sun.x - 0.5) < 0.17
    const v = central ? Math.min(0.395, Math.max(0.377, state.sun.y)) : Math.max(0.285, state.sun.y)
    const x = w * state.sun.x,
      y = h * (narrow ? Math.max(0.45, state.sun.y) : v)
    const r = Math.min(w * 0.033, h * 0.037)
    glow(x, y, 8 * r, '#fff1bc45')
    glow(x, y, 4.2 * r, '#ffdf8e80')
    glow(x, y, 2.15 * r, '#fff1acc9')
    glow(x, y, 1.28 * r, '#ffffefed')
    const disc = ctx.createRadialGradient(x, y, 0, x, y, r)
    disc.addColorStop(0, '#ffffff')
    disc.addColorStop(0.78, '#fffef2')
    disc.addColorStop(1, '#ffeda5')
    ctx.fillStyle = disc
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  mist(cloud, w, h, p)
  // Layered foothills inspired by the Margalla range.
  for (let layer = 0; layer < 3; layer++) {
    mountains.beginPath()
    mountains.moveTo(0, h)
    for (let i = 0; i <= w; i++) {
      const x = i / w
      let e = 0.122
      for (let f = 1; f < 256; f *= 2)
        e += ((noise(5 * x * f + 31 * layer, 5 + f * 0.59) - 0.46) * 0.133) / f ** 0.83
      e += Math.abs(0.5 - x) * 0.132 - 0.049 * layer
      mountains.lineTo(i, h * (1 - e) - k * rand() * (layer === 2 ? 3 : 0.95))
    }
    mountains.lineTo(w, h)
    const cr = mountains.createLinearGradient(0, h * (0.645 + 0.076 * layer), 0, h)
    cr.addColorStop(0, colors[4 + layer])
    cr.addColorStop(1, layer < 2 ? colors[5 + layer] : '#081628')
    mountains.fillStyle = cr
    mountains.fill()
  }
  for (let j = 0; j < 240; j++) {
    let x = w * rand(),
      y = h * (1 - 0.024 * rand())
    if (p !== 1) {
      mountains.fillStyle = rand() > 0.5 ? '#ffd5a8ae' : '#f9c49265'
      mountains.fillRect(x, y, k * (0.35 + rand()), k * 0.84)
    }
  }
}
