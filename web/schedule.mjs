import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan'

// Approximate city centres, in decimal degrees [latitude, longitude].
export const cities = {
  Islamabad: [33.6844, 73.0479],
  Lahore: [31.5204, 74.3587],
  Karachi: [24.8607, 67.0011],
  Abbottabad: [34.1688, 73.2215],
  Bahawalpur: [29.3956, 71.6836],
  'Dera Ghazi Khan': [30.0489, 70.6455],
  Faisalabad: [31.4504, 73.135],
  Gilgit: [35.9208, 74.3144],
  Gujranwala: [32.1877, 74.1945],
  Gujrat: [32.5731, 74.1005],
  Hyderabad: [25.396, 68.3578],
  Jhang: [31.2781, 72.3317],
  Jhelum: [32.9425, 73.7257],
  Larkana: [27.557, 68.2028],
  Mardan: [34.1989, 72.0404],
  Mingora: [34.7717, 72.36],
  Mirpur: [33.1484, 73.7518],
  Multan: [30.1575, 71.5249],
  Muzaffarabad: [34.37, 73.4711],
  Peshawar: [34.0151, 71.5249],
  Quetta: [30.1798, 66.975],
  'Rahim Yar Khan': [28.4212, 70.2989],
  Rawalpindi: [33.5651, 73.0169],
  Sahiwal: [30.6682, 73.1114],
  Sargodha: [32.0836, 72.6711],
  Sialkot: [32.4945, 74.5229],
  Skardu: [35.2971, 75.6333],
  Sukkur: [27.7244, 68.8228],
}
const parameters = CalculationMethod.Karachi()
parameters.madhab = Madhab.Hanafi
const zone = 'Asia/Karachi'
const civil = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: zone })
const ymd = new Intl.DateTimeFormat('en-GB', {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  timeZone: zone,
})
const clock = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: zone,
})
const lunar = ['islamic-umalqura', 'islamic']
  .map(
    (calendar) =>
      new Intl.DateTimeFormat('en-GB', {
        calendar,
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: zone,
      }),
  )
  .find((fmt) => fmt.resolvedOptions().calendar.startsWith('islamic'))

function calculateDay(now, city) {
  const site = new Coordinates(...cities[city])
  // adhan reads calendar fields in the visitor's zone and returns absolute instants.
  // Pass noon on the Pakistan calendar date so that local DST changes cannot shift the day.
  const { year, month, day } = Object.fromEntries(ymd.formatToParts(now).map((p) => [p.type, p.value]))
  const prayers = (offset) =>
    new PrayerTimes(site, new Date(+year, month - 1, +day + offset, 12), parameters)
  const { fajr, sunrise, dhuhr, asr, maghrib, isha } = prayers(0)
  const starts = [fajr, dhuhr, asr, maghrib, isha, prayers(1).fajr].map(Number)
  return {
    city,
    date: civil.format(now),
    hijri: lunar?.format(now) ?? '',
    times: starts.slice(0, 5).map((time) => clock.format(time)),
    starts,
    sunrise: +sunrise,
  }
}

let daily
export function schedule(now = Date.now(), city = 'Islamabad') {
  if (!Object.prototype.hasOwnProperty.call(cities, city)) throw new RangeError('Unknown city')
  if (daily?.city !== city || daily.date !== civil.format(now)) daily = calculateDay(now, city)
  const { date, hijri, times, starts, sunrise } = daily
  const index = starts.findIndex((start) => start > now)
  const seconds = Math.ceil((starts[index] - now) / 1000)
  const countdown = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
  // Values after the sunrise transition correspond to Dhuhr, Asr, Maghrib and Isha.
  const phase = index === 0 ? 4 : index === 1 && now >= sunrise ? 1 : index - 1
  return {
    date,
    hijri,
    starts: [...starts],
    times: [...times],
    sunrise: clock.format(sunrise),
    next: index % 5,
    nextTime: clock.format(starts[index]),
    tomorrow: index === 5,
    countdown,
    phase,
  }
}
