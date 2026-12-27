import { locale, ur, tr, cityName } from './locale.js'
import { exportMonth } from './export.js'
import { month } from './calendar.mjs'
import { schedule } from './schedule.mjs'
const $ = (s) => document.querySelector(s),
  day = 86400000
const dateLabel = new Intl.DateTimeFormat(locale, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  weekday: 'short',
  timeZone: 'Asia/Karachi',
})
const weekday = tr(
  ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  ['پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ', 'اتوار'],
)
const hijriTitle = new Intl.DateTimeFormat(locale, {
  timeZone: 'Asia/Karachi',
  calendar: 'islamic-umalqura',
  year: 'numeric',
  month: 'long',
})
const short = new Intl.DateTimeFormat(locale, {
  timeZone: 'Asia/Karachi',
  day: 'numeric',
  month: 'short',
})
const civilMonth = new Intl.DateTimeFormat(locale, {
  timeZone: 'Asia/Karachi',
  month: 'long',
  year: 'numeric',
})
export function panels(city, names, icons, format, go) {
  let dayOffset = 0,
    monthOffset = 0,
    baseDay
  const rows = names.map((name, i) => [name, icons[i], i])
  rows.splice(1, 0, [
    tr('Sunrise', 'طلوع آفتاب'),
    '<path d="M3 24h30M8 29h20M11 21a7 7 0 0 1 14 0M9 14l-3-3m21 3 3-3M3 19l3 1m24 0 3-1M18 3v8m-3-5 3-3 3 3"/>',
    -1,
  ])
  function daily() {
    const stamp = baseDay + day * dayOffset
    const s = schedule(stamp, city.value)
    const current = schedule(Date.now(), city.value)
    $('#city-label').textContent = cityName(city.value) + tr(' · Pakistan', ' · پاکستان')
    $('#date-label').textContent =
      dayOffset === 0
        ? tr('Today · ', 'آج · ') + dateLabel.format(stamp)
        : dateLabel.format(stamp) + tr(' · ↩ Today', ' · آج ↩')
    $('#date-label').setAttribute(
      'aria-label',
      dateLabel.format(stamp) + tr('. Return to today', '۔ آج پر واپس جائیں'),
    )
    $('#detail').replaceChildren()
    for (const [name, svg, i] of rows) {
      const value = i === -1 ? s.sunrise : s.times[i]
      const next = i === current.next && dayOffset === Number(current.tomorrow)
      const item = document.createElement('li')
      item.className = i === -1 ? 'sunrise' : next ? 'soon' : ''
      item.innerHTML =
        '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
        svg +
        '</svg>' +
        name +
        (next ? '<small>' + tr('Next', 'اگلی') + '</small>' : '') +
        '<time dir="ltr" datetime="' +
        value +
        '">' +
        format(value) +
        '</time>'
      $('#detail').append(item)
    }
  }
  function calendar() {
    const grid = $('#grid')
    let data
    try {
      data = month(baseDay, monthOffset)
    } catch {
      $('#month').textContent = tr('Calendar unavailable', 'تقویم دستیاب نہیں')
      $('#lunar-note').textContent = tr(
        'Try a browser with Hijri calendar support.',
        'ہجری تقویم والا براؤزر استعمال کریں۔',
      )
      return
    }
    $('#month').textContent = ur ? hijriTitle.format(data.days[0].stamp) : data.title
    $('#range').textContent = ur
      ? civilMonth.format(data.days[0].stamp) + ' – ' + civilMonth.format(data.days.at(-1).stamp)
      : data.range
    for (const b of document.querySelectorAll('[data-month]'))
      b.disabled = Math.abs(monthOffset + Number(b.dataset.month)) > 12
    grid.replaceChildren()
    for (const name of weekday) {
      const tag = document.createElement('div')
      tag.className = 'weekday'
      tag.textContent = name
      grid.append(tag)
    }
    for (const date of data.days) {
      const tag = document.createElement('button')
      if (date.day === 1) tag.style.gridColumnStart = data.first + 1
      if (date.today) tag.setAttribute('aria-current', 'date')
      tag.setAttribute(
        'aria-label',
        tr('Prayer times for ', 'اوقاتِ نماز ') +
          date.day +
          ' ' +
          $('#month').textContent +
          ', ' +
          dateLabel.format(date.stamp),
      )
      tag.innerHTML = date.day + '<small>' + short.format(date.stamp) + '</small>'
      tag.onclick = () => {
        dayOffset = Math.round((date.stamp - baseDay) / day)
        daily()
        go(0.45)
      }
      grid.append(tag)
    }
  }
  $('#pdf').onclick = async () => {
    const btn = $('#pdf')
    btn.disabled = true
    try {
      await exportMonth(baseDay + day * dayOffset, city.value)
    } catch {
      btn.textContent = tr('Retry PDF', 'دوبارہ کوشش کریں')
    } finally {
      btn.disabled = false
    }
  }
  for (const btn of document.querySelectorAll('[data-day]'))
    btn.onclick = () => {
      dayOffset += Number(btn.dataset.day)
      daily()
    }
  $('#date-label').onclick = () => {
    dayOffset = 0
    daily()
  }
  for (const btn of document.querySelectorAll('[data-month]'))
    btn.onclick = () => {
      monthOffset += Number(btn.dataset.month)
      calendar()
    }
  $('#reset-month').onclick = () => {
    monthOffset = 0
    calendar()
  }
  return () => {
    const noon = Math.floor((Date.now() + 5 * 3600000) / day) * day + 7 * 3600000
    if (noon !== baseDay) {
      baseDay = noon
      calendar()
    }
    daily()
  }
}
