import { nearby } from './mosques.mjs'
import { cities } from './schedule.mjs'
import { names, tr, ur, cityName, pref, save } from './locale.js'
const $ = (s) => document.querySelector(s)
function position() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(Error('No location'))
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve([coords.latitude, coords.longitude]),
      reject,
      { timeout: 10000, maximumAge: 60000 },
    )
  })
}
function item(mosque) {
  const li = document.createElement('li')
  const link = document.createElement('a')
  link.href = 'https://www.openstreetmap.org/' + mosque.id
  link.target = '_blank'
  link.rel = 'noreferrer'
  link.textContent = mosque.name + ' · ' + mosque.km.toFixed(1) + tr(' km ↗', ' کلومیٹر ↗')
  const summary = document.createElement('p')
  summary.textContent = mosque.service
    ? tr('Listed services · ', 'درج اوقات · ') + mosque.service
    : tr('No service times listed.', 'اوقات درج نہیں ہیں۔')
  const form = document.createElement('details')
  const title = document.createElement('summary')
  title.textContent = tr('My Jamaat times', 'میری جماعت کے اوقات')
  form.append(title)
  names.forEach((name, i) => {
    const key = 'jamaat.' + mosque.id + '.' + i
    const label = document.createElement('label')
    const input = document.createElement('input')
    input.type = 'time'
    input.value = pref(key)
    input.onchange = () => save(key, input.value)
    label.textContent = name
    label.append(input)
    form.append(label)
  })
  li.append(link, summary, form)
  return li
}
export function finder(city) {
  const status = $('#map-status'),
    list = $('#nearby'),
    link = $('#map-link')
  let current
  function reset() {
    current?.abort()
    current = null
    list.replaceChildren()
    status.textContent = ''
    link.href =
      'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent('mosques in ' + city.value + ' Pakistan')
    $('#near-city').textContent = cityName(city.value)
  }
  async function search(gps) {
    reset()
    const controller = (current = new AbortController())
    const timer = setTimeout(() => controller.abort(), 27000)
    status.textContent = tr('Finding mosques…', 'مساجد تلاش ہو رہی ہیں…')
    try {
      const center = gps ? await position() : cities[city.value]
      if (current !== controller) return
      const rows = await nearby(center, ur, controller.signal)
      if (current !== controller) return
      status.textContent = rows.length
        ? tr(
            'Within 3 km. Confirm times with the mosque. Your entries stay on this device.',
            '۳ کلومیٹر کے اندر۔ مسجد سے اوقات کی تصدیق کریں۔ آپ کے درج کردہ اوقات اسی آلے میں محفوظ ہوں گے۔',
          )
        : tr('No named mosques found. Try the map link.', 'کوئی مسجد نہیں ملی۔ نقشے کا لنک آزمائیں۔')
      list.replaceChildren(...rows.map(item))
    } catch {
      if (current === controller)
        status.textContent = tr(
          'Search unavailable. Try the city or map link.',
          'تلاش دستیاب نہیں۔ شہر یا نقشہ آزمائیں۔',
        )
    } finally {
      clearTimeout(timer)
    }
  }
  $('#near-city').onclick = () => search(false)
  $('#near-gps').onclick = () => search(true)
  reset()
  return reset
}
