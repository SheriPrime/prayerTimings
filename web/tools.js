import { tr, ur, save, pref, cityName } from './locale.js'
import { getWeather } from './nature.mjs'
import { fasting, inRamadan } from './observance.mjs'
import { reminders } from './reminders.js'
import { finder } from './finder.js'
import { todaysVerse } from './verses.js'
const $ = (s) => document.querySelector(s)
export function prayerTools(city, go, updateWeather) {
  const dialog = $('#tools')
  const pages = [
    ['links', tr('Explore', 'حصے')],
    ['tasbih', tr('Tasbih', 'تسبیح')],
    ['ramadan', tr('Fasting', 'روزہ')],
    ['alerts', tr('Adhan', 'اذان')],
    ['mosques', tr('Mosques', 'مساجد')],
    ['outlook', tr('Weather', 'موسم')],
  ]
  for (const [page, title] of pages) {
    const tab = document.createElement('button')
    tab.textContent = title
    tab.id = 'tab-' + page
    tab.onclick = () => {
      for (const [id] of pages) {
        $('#' + id).hidden = id !== page
        $('#tab-' + id).setAttribute('aria-pressed', String(page === id))
      }
    }
    $('#tool-tabs').append(tab)
  }
  $('#tab-links').click()
  $('#open-tools').onclick = () => dialog.showModal()
  dialog.addEventListener('close', () => document.body.append($('#toast')))
  $('#fast-badge').onclick = () => {
    $('#tab-ramadan').click()
    dialog.showModal()
  }
  $('#close').onclick = () => dialog.close()
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close()
  })
  for (const b of document.querySelectorAll('#links button'))
    b.onclick = () => {
      dialog.close()
      go(+b.dataset.go)
    }
  let count = Math.max(0, parseInt(pref('tasbih'), 10) || 0)
  function countTo(value) {
    count = Math.max(0, value)
    $('#count').textContent = count
    $('#tap').style.setProperty('--arc', ((((count - 1) % 33) + 1) * 360) / 33 + 'deg')
    $('#cycles').textContent = tr('Rounds of 33 · ', '۳۳ کے مکمل دور · ') + Math.floor(count / 33)
    save('tasbih', count)
  }
  countTo(count)
  $('#tap').onclick = () => countTo(count + 1)
  $('#undo').onclick = () => countTo(count - 1)
  $('#clear').onclick = () => countTo(0)
  const remind = reminders(city),
    refreshMap = finder(city)
  let request, weatherTimer
  function refreshWeather() {
    request?.abort()
    clearTimeout(weatherTimer)
    const output = $('#weather-status')
    output.textContent = ''
    updateWeather(null)
    if (!$('#weather').checked) return
    const current = (request = new AbortController())
    const timeout = setTimeout(() => current.abort(), 12000)
    output.textContent = tr('Updating…', 'تازہ ہو رہا ہے…')
    getWeather(city.value, current.signal)
      .then((result) => {
        if (current !== request || !$('#weather').checked) return
        updateWeather(result)
        const label = result.rain
          ? tr('Rain', 'بارش')
          : result.fog
            ? tr('Fog', 'دھند')
            : tr('Cloud cover ', 'بادل ') + Math.round(result.cloud * 100) + '%'
        output.textContent = cityName(city.value) + ' · ' + result.temperature + ' °C · ' + label
      })
      .catch(() => {
        if (current === request && $('#weather').checked)
          output.textContent = tr(
            'Weather unavailable. Showing the standard sky.',
            'موسم دستیاب نہیں۔ معمول کا آسمان دکھایا جا رہا ہے۔',
          )
      })
      .finally(() => clearTimeout(timeout))
    weatherTimer = setTimeout(refreshWeather, 900000)
  }
  $('#weather').onchange = refreshWeather
  const theme = $('#theme')
  let auto = false
  function setTheme() {
    document.body.classList.toggle('festive', theme.checked || auto)
  }
  theme.onchange = setTheme
  let key = ''
  return (now, time) => {
    const next = city.value + time.date
    if (key !== next) {
      if (key) {
        refreshMap()
        refreshWeather()
      }
      key = next
      const [ref, ar, en, urdu] = todaysVerse(now)
      $('#arabic').textContent = ar
      $('#meaning').textContent = tr(en, urdu)
      $('#reference').textContent = tr('Quran ', 'قرآن ') + ref
      $('#reference').href = 'https://quran.com/' + ref.replace(':', '/')
    }
    const fast = fasting(now, city.value)
    auto = fast.active || inRamadan(now)
    setTheme()
    const message = tr(
      fast.untilIftar ? 'Iftar in' : 'Sehri ends in',
      fast.untilIftar ? 'افطار میں باقی' : 'سحری کے اختتام میں باقی',
    )
    $('#fast-title').textContent = message
    $('#fast-clock').textContent = fast.remaining
    $('#fast-hours').textContent =
      tr('Sehri ends ', 'اختتام سحری ') + fast.sehri + tr(' · Iftar ', ' · افطار ') + fast.iftar
    $('#fast-day').textContent = new Intl.DateTimeFormat(ur ? 'ur-PK' : 'en-GB', {
      dateStyle: 'medium',
      timeZone: 'Asia/Karachi',
    }).format(fast.date)
    $('#fast-badge').hidden = !fast.active
    if (fast.active) $('#fast-badge').textContent = message + ' ' + fast.remaining
    remind(now)
  }
}
