import { tr, ur, names, locale, cityName, setupLanguage } from './locale.js'
import { skyState } from './nature.mjs'
import { compass } from './compass.js'
import { prayerTools } from './tools.js'
import { landscape } from './landscape.js'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import data from './noor.glb'
import { schedule, cities } from './schedule.mjs'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { world } from './world.js'
import { panels } from './panels.js'
import { path, limit, ease } from './path.js'
gsap.registerPlugin(ScrollTrigger)
setupLanguage()
const $ = (s) => document.querySelector(s)
const icons = [
  '<path d="M4 24h28M9 29h18M13 20a6 6 0 0 1 10 0M10 13l-2-2M26 13l2-2M7 19l-3-1M29 19l3-1M18 13V4m-3 3 3-3 3 3"/>',
  '<circle cx="18" cy="18" r="7"/><path d="M18 3v4m0 22v4M3 18h4m22 0h4M7 7l3 3m16 16 3 3m0-22-3 3M10 26l-3 3"/>',
  '<circle cx="15" cy="15" r="6"/><path d="M15 3v2M3 15h2m20 0h2M6 6l2 2m15-2-2 2M8 22l-2 2M12 25h20M16 30h11"/>',
  '<path d="M3 24h30M8 29h20M11 21a7 7 0 0 1 14 0M9 14l-3-3m21 3 3-3M3 19l3 1m24 0 3-1M18 3v8m-3-3 3 3 3-3"/>',
  '<path d="M29 23A13 13 0 0 1 13 6a13 13 0 1 0 16 17ZM24 5l1.3 4.7L30 11l-4.7 1.3L24 17l-1.3-4.7L18 11l4.7-1.3Z"/>',
]
const city = $('#city'),
  sky = $('#sky'),
  mount = $('#mount')
for (let k of Object.keys(cities).sort()) city.add(new Option(cityName(k), k))
city.value = 'Islamabad'
try {
  const saved = localStorage.getItem('noor.pk.city')
  if (Object.hasOwn(cities, saved)) city.value = saved
} catch {}
const slots = names.map((name, i) => {
  sky.add(new Option(name + tr(' sky', ' کا آسمان'), i))
  let item = document.createElement('li')
  item.className = 'slot'
  item.innerHTML =
    '<svg viewBox="0 0 36 36" stroke="currentColor" fill="none" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    icons[i] +
    '</svg><strong>' +
    name +
    '</strong><time dir="ltr"></time>'
  $('.row').append(item)
  return item
})
function format(value) {
  const [hour, min] = value.split(':')
  return (+hour % 12 || 12) + ':' + min + ' ' + (+hour < 12 ? 'AM' : 'PM')
}
let prev = '',
  phase = -1,
  model,
  renderer,
  canvas
const civilDate = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'Asia/Karachi' })
const hijriDate = new Intl.DateTimeFormat(locale, {
  calendar: 'islamic-umalqura',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Karachi',
})
let state,
  weather,
  skyKey = ''
const doors = []
function tick() {
  const now = Date.now(),
    t = schedule(now, city.value)
  t.countdown.split(':').forEach((v, i) => {
    const node = document.querySelectorAll('.readout span')[i]
    if (v !== node.textContent) node.textContent = v
  })
  const key = [city.value, t.date, t.next, t.tomorrow].join('|')
  if (key !== prev) {
    prev = key
    document.title = tr('Noor · Prayer times in ', 'نور · اوقاتِ نماز ') + cityName(city.value)
    $('#place').textContent = cityName(city.value)
    $('#q-city').textContent = cityName(city.value)
    qibla.refresh()
    $('#civil').textContent = civilDate.format(now)
    $('#hijri').textContent = hijriDate.format(now)
    $('#prayer').textContent = names[t.next] + tr(' in', ' میں باقی')
    const label = t.tomorrow ? tr('Tomorrow at ', 'کل ') : tr('Today at ', 'آج ')
    const timeLabel = document.createElement('bdi')
    timeLabel.dir = 'ltr'
    timeLabel.textContent = format(t.nextTime)
    $('#when').replaceChildren(label, timeLabel)
    refreshPanels()
    slots.forEach((slot, i) => {
      const time = slot.querySelector('time')
      time.dateTime = t.times[i]
      time.innerHTML = format(t.times[i]).replace(' ', ' <small>') + '</small>'
      slot.classList.toggle('next', i === t.next && !t.tomorrow)
    })
  }
  updateTools(now, t)
  const mode = Number(sky.value)
  $('#skybutton').classList.toggle('manual', mode >= 0)
  if ($('#mode').textContent !== (names[mode] ?? '')) $('#mode').textContent = names[mode] ?? ''
  const nextSky = [city.value, mode, t.phase, Math.floor(now / 60000)].join()
  if (nextSky !== skyKey) {
    skyKey = nextSky
    state = skyState(now, city.value, mode)
    phase = mode < 0 ? t.phase : mode
    layout()
  }
}
city.onchange = () => {
  try {
    localStorage.setItem('noor.pk.city', city.value)
  } catch {}
  tick()
}
sky.onchange = tick
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(18.6, 1.8, 0.1, 155)
const fill = new T.HemisphereLight(0xe2ebff, 0xb8957a),
  sun = new T.DirectionalLight(),
  rim = new T.DirectionalLight(),
  glow = new T.DirectionalLight()
sun.position.set(-20, 31, 21)
rim.position.set(6, 12, -24)
glow.position.set(0, -14, 13)
sun.target.position.y = 8
sun.castShadow = true
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 77 })
sun.shadow.mapSize.set(2048, 2048)
sun.shadow.normalBias = 0.025
sun.shadow.bias = -0.00012
sun.shadow.radius = 3.5
sun.shadow.intensity = 0.79
scene.add(sun, fill, rim, glow, sun.target)
const settings = [
  [1.35, 0xffbe91, 2.3, 0xffddb8, 1.3, 0.54, 0.85],
  [1.65, 0xffebce, 2.37, 0xfffaeb, 1, 0.19, 0.045],
  [1.48, 0xffca92, 2.36, 0xffde92, 1, 0.28, 0.45],
  [1.29, 0xffa270, 2.37, 0xffdea4, 1.5, 0.51, 0.97],
  [1.02, 0xb8d1ff, 1.89, 0xffbc90, 1.2, 0.65, 1.2],
]
function light() {
  const [ambient, c, i, rc, ri, bounce] = settings[phase]
  const light = 0.05 + 1.15 * state.light
  sun.position.set(24 * Math.sin(state.azimuth), 12 + 25 * Math.max(0, Math.sin(state.altitude)), 21)
  renderer.shadowMap.needsUpdate = true
  fill.intensity = ambient
  sun.color.set(c)
  sun.intensity = i * (1 - 0.45 * (weather?.cloud || 0))
  rim.color.set(rc)
  rim.intensity = ri
  glow.color.set(0xffba72)
  glow.intensity = bounce
  for (const mesh of model.children) {
    const m = mesh.material
    if (m.name === 'Amber glass' || m.name === 'Lantern') m.emissiveIntensity = light
    if (m.name === 'Amber glass') m.color.set([0xd88d45, 0x3c5560, 0xb56e38, 0xd38837, 0xd88d45][phase])
    if (m.name === 'Gold leaf') m.emissiveIntensity = phase === 4 ? 2.2 : 1.2
  }
}
// Instance repeat details at runtime and retain vanilla glTF compatibility on disk.
function instance(root) {
  const groups = new Map(),
    dest = new T.Group()
  root.updateMatrixWorld()
  root.traverse((o) => {
    if (o.isMesh) {
      const id = o.geometry.uuid + o.material.uuid
      if (!groups.has(id)) groups.set(id, [])
      groups.get(id).push(o)
    }
  })
  for (const objects of groups.values()) {
    const first = objects[0]
    let batch = new T.InstancedMesh(first.geometry, first.material, objects.length)
    objects.forEach((o, i) => batch.setMatrixAt(i, o.matrixWorld))
    batch.castShadow = batch.receiveShadow = true
    dest.add(batch)
  }
  return dest
}
const main = $('main'),
  hero = $('.hero'),
  today = $('.today'),
  timetable = $('#times'),
  calendar = $('#calendar'),
  shade = $('#shade')
const nav = [...document.querySelectorAll('nav button')]
const noMotion = matchMedia('(prefers-reduced-motion: reduce)')
let move,
  w,
  h,
  portrait,
  gpu,
  progress = 0,
  hover = 0,
  aim = 0,
  frame = 0,
  dirty = true,
  elapsed = 0,
  last = 0,
  section = -1
const track = { p: 0 }
function go(point) {
  const length = document.documentElement.scrollHeight - innerHeight
  window.scrollTo({ top: Math.round(point * length), behavior: noMotion.matches ? 'instant' : 'smooth' })
}
for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => go(Number(b.dataset.go))
const refreshPanels = panels(city, names, icons, format, go)
const qibla = compass(city)
const updateTools = prayerTools(city, go, (next) => {
  weather = next
  if (state) layout()
})
function show(el, amount) {
  el.style.opacity = amount
  const hidden = amount < 0.24
  if (el.inert !== hidden) el.inert = hidden
}
function frameUI() {
  const p = progress
  const intro = 1 - ease(0.023, 0.107, p)
  $('#lanterns').style.opacity = intro
  const mid = ease(0.345, 0.395, p) * (1 - ease(0.49, 0.539, p))
  const verse = ease(0.598, 0.64, p) * (1 - ease(0.702, 0.752, p))
  const dial = ease(0.841, 0.872, p) * (1 - ease(0.912, 0.945, p))
  const end = ease(0.933, 0.99, p)
  const lift = noMotion.matches ? 0 : 1
  $('.date').style.opacity = portrait ? Math.max(intro, end) : 1
  show(hero, intro)
  show(today, 1 - ease(0.014, 0.115, p))
  hero.style.translate = '0 ' + -28 * lift * (1 - intro) + 'px'
  today.style.translate = '0 ' + 45 * lift * ease(0.014, 0.12, p) + 'px'
  show(timetable, mid)
  show(calendar, end)
  show($('#verse'), verse)
  show($('#qibla'), dial)
  if (dial < 0.1) qibla.leave()
  timetable.style.translate = portrait
    ? '0 ' + 22 * lift * (1 - mid) + 'px'
    : 34 * lift * (1 - mid) + 'px 0'
  calendar.style.translate = '0 ' + 32 * lift * (1 - end) + 'px'
  const index = p < 0.335 ? 0 : p < 0.565 ? 1 : p < 0.79 ? 2 : p < 0.935 ? 3 : 4
  if (index !== section) {
    section = index
    nav.forEach((b, i) =>
      i === index ? b.setAttribute('aria-current', 'location') : b.removeAttribute('aria-current'),
    )
  }
  const blend = portrait ? 'to bottom' : 'to right'
  const from = portrait ? '22%' : '29%',
    to = portrait ? '45%' : '54%'
  const weight = Math.max(mid, dial)
  const grad =
    'linear-gradient(' +
    blend +
    ',transparent ' +
    from +
    ',rgba(4,17,35,' +
    0.94 * weight +
    ') ' +
    to +
    ',rgba(4,17,35,' +
    0.98 * weight +
    '))'
  const mask = 'rgba(3,14,32,' + end * 0.9 + ')'
  const hallShade =
    'linear-gradient(transparent 43%,rgba(5,15,31,' + 0.92 * verse + ') 75%,rgba(4,13,26,' + verse + '))'
  shade.style.background =
    hallShade +
    ',linear-gradient(' +
    mask +
    ',' +
    mask +
    '),' +
    grad +
    ',linear-gradient(to bottom,rgba(4,15,33,' +
    0.84 * (1 - intro) +
    '),transparent 25%,transparent 86%,rgba(4,15,33,' +
    0.27 * (1 - intro) +
    '))'
  if (portrait) document.querySelector('nav').style.top = 39 - 14 * weight + 40 * end + '%'
  else document.querySelector('nav').style.top = '50%'
}
function scheduleDraw() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(render)
}
function redraw() {
  dirty = true
  scheduleDraw()
}
let software = false
function render(now) {
  frame = 0
  if (!gpu || document.hidden) return
  const dt = Math.min(500, now - last)
  if (Math.abs(aim - hover) > 0.00015) {
    hover += (aim - hover) * (software ? 1 : 1 - Math.exp(-Math.max(12, dt) / 96))
    dirty = true
  }
  if (!dirty && now - last < (software ? 325 : 50)) {
    scheduleDraw()
    return
  }
  last = now
  if (!noMotion.matches) elapsed += dt * 0.001
  if (dirty) {
    const p = noMotion.matches ? 0 : progress
    const open = ease(0.508, 0.581, p) * (1 - ease(0.747, 0.796, p))
    for (const door of doors) door.rotation.y = -Math.sign(door.position.x) * open * 1.58
    gpu.render(...move(cam, p, hover))
    dirty = false
  }
  gpu.display(elapsed)
  if (!noMotion.matches && progress < 0.97) scheduleDraw()
}
function layout() {
  w = main.clientWidth
  h = main.clientHeight
  portrait = h > 500 && (w <= 850 || w / h <= 1)
  move = path(w / h, portrait)
  frameUI()
  if (gpu) {
    gpu.resize(w, h, phase, state, weather)
    light()
    redraw()
  } else if (canvas) {
    const backdrop = document.createElement('canvas')
    backdrop.width = w
    backdrop.height = Math.round(h * 0.74)
    const fog = document.createElement('canvas'),
      hills = document.createElement('canvas')
    landscape(backdrop, fog, hills, phase, state)
    const ctx = backdrop.getContext('2d')
    ctx.drawImage(fog, 0, 0)
    ctx.drawImage(hills, 0, 0)
    mount.style.background = 'url(' + backdrop.toDataURL() + ') center top/100% var(--shore) no-repeat'
  }
}
function sync() {
  progress = limit(track.p)
  frameUI()
  redraw()
}
function motionChange() {
  aim = hover = 0
  if (animation.scrollTrigger) animation.scrollTrigger.kill()
  animation.kill()
  animation = connect()
  sync()
}
function connect() {
  return gsap.fromTo(
    track,
    { p: 0 },
    {
      p: 1,
      ease: 'none',
      onUpdate: sync,
      scrollTrigger: {
        trigger: document.body,
        start: 0,
        end: 'max',
        scrub: noMotion.matches || software ? true : 0.28,
        invalidateOnRefresh: true,
      },
    },
  )
}
async function init() {
  const gltf = await new GLTFLoader().parseAsync(data.buffer, '')
  renderer = new T.WebGLRenderer({ alpha: false, antialias: false, powerPreference: 'high-performance' })
  renderer.setClearColor(0, 0)
  const gl = renderer.getContext(),
    ext = gl.getExtension('WEBGL_debug_renderer_info')
  software = !!ext && /swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  if (software) {
    motionChange()
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.radius = 2
  }
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  // Preserve the articulated leaves while batching the remaining static meshes.
  for (const node of [...gltf.scene.children]) {
    if (node.name.startsWith('Door') && node.position.z > 0) {
      scene.add(node)
      doors.push(node)
    }
  }
  model = instance(gltf.scene)
  scene.add(model)
  const pendant = new T.PointLight(0xffcd8c, 21, 7, 1.8)
  pendant.position.set(0, 3.54, -0.91)
  scene.add(pendant)
  const foundation = new T.Mesh(
    new T.BoxGeometry(34.38, 3, 14.7),
    new T.MeshStandardMaterial({ color: 0x746969 }),
  )
  foundation.position.y = -2
  scene.add(foundation)
  gpu = world(renderer, scene, cam)
  canvas = renderer.domElement
  mount.append(canvas)
  layout()
  document.addEventListener('pointermove', (e) => {
    if (noMotion.matches || progress > 0.26 || e.pointerType === 'touch' || $('#tools').open) return
    aim = (e.clientX / w - 0.5) * 0.105
    scheduleDraw()
  })
  document.documentElement.addEventListener('pointerleave', () => {
    aim = 0
    scheduleDraw()
  })
}
tick()
let animation = connect()
setInterval(tick, 1000)
let resizeTimer
window.addEventListener('resize', () => {
  // Avoid rebuilding sky textures on every frame of a mobile toolbar resize.
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(layout, 96)
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    tick()
    redraw()
  }
})
noMotion.addEventListener('change', motionChange)
init().catch((error) => {
  console.warn('3D unavailable', error)
  gpu = null
  renderer = null
  model = null
  const fallback = new Image()
  fallback.onload = () => {
    canvas = fallback
    mount.replaceChildren(canvas)
    layout()
  }
  fallback.src = 'POSTER'
})
