import { bearing } from './observance.mjs'
import { tr } from './locale.js'
export function compass(city) {
  const dial = document.querySelector('#dial'),
    input = document.querySelector('#heading')
  const status = document.querySelector('#heading-info'),
    button = document.querySelector('#sensor')
  const arrow = document.querySelector('#needle')
  const degrees = () => bearing(city.value)
  function show(heading) {
    const q = degrees()
    dial.style.transform = 'rotate(' + -heading + 'deg)'
    arrow.style.transform = 'rotate(' + q + 'deg)'
    document.querySelector('#degrees').textContent = q.toFixed(1) + '°'
    document.querySelector('#heading-value').textContent = Math.round(heading) + '°'
  }
  let active = false,
    timer
  function stop() {
    clearTimeout(timer)
    active = false
    window.removeEventListener('deviceorientationabsolute', onHeading)
    window.removeEventListener('deviceorientation', onHeading)
    button.textContent = tr('Use compass', 'قطب نما استعمال کریں')
  }
  function onHeading(event) {
    if (!active) return
    const a =
      event.webkitCompassHeading ?? (event.absolute && event.alpha != null ? 360 - event.alpha : null)
    if (!Number.isFinite(a) || a < 0) return
    clearTimeout(timer)
    const value = (a + (screen.orientation?.angle ?? 0) + 360) % 360
    input.value = value
    status.textContent = tr(
      'Sensor estimate. Keep the phone flat. Magnetic north may differ.',
      'فون سیدھا رکھیں۔ مقناطیسی شمال میں فرق ممکن ہے۔',
    )
    show(value)
  }
  const manual = tr(
    'Align N with true north or adjust your heading.',
    'شمال کا نشان حقیقی شمال کے ساتھ ملائیں یا رخ بدلیں۔',
  )
  const unavailable = () => {
    stop()
    status.textContent = tr(
      'Compass unavailable. Use the slider.',
      'قطب نما دستیاب نہیں۔ سلائیڈر استعمال کریں۔',
    )
  }
  button.onclick = async () => {
    if (active) {
      stop()
      input.value = 0
      show(0)
      status.textContent = manual
      return
    }
    try {
      if (!window.DeviceOrientationEvent) return unavailable()
      if (
        DeviceOrientationEvent.requestPermission &&
        (await DeviceOrientationEvent.requestPermission()) !== 'granted'
      )
        return unavailable()
      active = true
      button.textContent = tr('Stop sensor', 'سینسر بند کریں')
      timer = setTimeout(unavailable, 6500)
      window.addEventListener('deviceorientationabsolute', onHeading)
      window.addEventListener('deviceorientation', onHeading)
    } catch {
      unavailable()
    }
  }
  input.oninput = () => {
    stop()
    status.textContent = manual
    show(+input.value)
  }
  status.textContent = manual
  return {
    refresh: () => show(+input.value),
    leave: () => {
      if (active) {
        stop()
        input.value = 0
        show(0)
        status.textContent = manual
      }
    },
  }
}
