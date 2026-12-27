const dayMs = 86_400_000
const timeZone = 'Asia/Karachi'
const format = (options) => new Intl.DateTimeFormat('en-GB', { timeZone, ...options })
const civil = format({ year: 'numeric', month: 'numeric', day: 'numeric' })
const gregorian = format({ day: 'numeric', month: 'short' })
const monthName = format({ month: 'long', year: 'numeric' })
const lunar = ['islamic-umalqura', 'islamic']
  .map((calendar) => format({ calendar, day: 'numeric', month: 'long', year: 'numeric' }))
  .find((fmt) => fmt.resolvedOptions().calendar.startsWith('islamic'))

function parts(formatter, stamp) {
  return Object.fromEntries(formatter.formatToParts(stamp).map(({ type, value }) => [type, value]))
}

function firstOfMonth(stamp) {
  return stamp - (Number(parts(lunar, stamp).day) - 1) * dayMs
}

// Each lunar month has 29 or 30 days, so day 31 always lies in the next month.
const nextMonth = (first) => firstOfMonth(first + 30 * dayMs)

export function month(now = Date.now(), offset = 0) {
  if (!lunar) throw new Error('This browser does not support the Islamic calendar.')
  if (!Number.isInteger(offset) || Math.abs(offset) > 12) {
    throw new RangeError('Choose a month within one year of today.')
  }
  const { year, month, day } = parts(civil, now)
  // Pakistan noon is 07:00 UTC. Use whole UTC days independent of the visitor's clock.
  const today = Date.UTC(+year, month - 1, +day, 7)
  let start = firstOfMonth(today)
  for (let i = 0; i < offset; i++) start = nextMonth(start)
  for (let i = 0; i > offset; i--) start = firstOfMonth(start - dayMs)
  const end = nextMonth(start)
  const label = parts(lunar, start)
  const from = monthName.format(start)
  const to = monthName.format(end - dayMs)
  const days = []
  for (let stamp = start; stamp < end; stamp += dayMs) {
    days.push({
      day: days.length + 1,
      gregorian: gregorian.format(stamp),
      today: stamp === today,
      stamp,
    })
  }
  return {
    title: [label.month, label.year, label.era || 'AH'].join(' '),
    range: from === to ? from : from + ' – ' + to,
    first: (new Date(start).getUTCDay() + 6) % 7,
    days,
  }
}
