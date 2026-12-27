import { Coordinates, Qibla } from 'adhan'
import { cities, schedule } from './schedule.mjs'
export const day = 86400000
export const noon = (t) => Math.floor((t + 5 * 3600000) / day) * day + 7 * 3600000
const islamic = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
  timeZone: 'Asia/Karachi',
  month: 'numeric',
})
export const inRamadan = (t) =>
  islamic.resolvedOptions().calendar.startsWith('islamic') && islamic.format(t) === '9'
export function clockText(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
export function fasting(now, city) {
  const { starts, times } = schedule(now, city)
  const after = now >= starts[3]
  const date = noon(now) + (after ? day : 0)
  const fast = after ? schedule(date, city) : { starts, times }
  const iftar = now >= fast.starts[0]
  return {
    date,
    active: inRamadan(date),
    sehri: fast.times[0],
    iftar: fast.times[3],
    untilIftar: iftar,
    remaining: clockText(fast.starts[iftar ? 3 : 0] - now),
  }
}
export const bearing = (city) => Qibla(new Coordinates(...cities[city]))
export function monthly(stamp, city) {
  const date = new Date(noon(stamp))
  date.setUTCDate(1)
  const start = date.getTime(),
    index = date.getUTCMonth(),
    rows = []
  for (let i = 0; new Date(start + i * day).getUTCMonth() === index; i++) {
    const s = schedule(start + i * day, city)
    rows.push([i + 1, s.times[0], s.sunrise, ...s.times.slice(1)])
  }
  return rows
}
export function reminder(last, now, city) {
  // Ignore old alarms if the browser has suspended the page.
  return schedule(now, city)
    .starts.slice(0, 5)
    .findIndex((time) => last < time && time <= now && now - time < 60000)
}
