import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bearing, fasting, inRamadan, monthly, noon, reminder } from './observance.mjs'
import { skyState, weatherEffects } from './nature.mjs'
import { listings } from './mosques.mjs'
import { todaysVerse } from './verses.js'
import { schedule, cities } from './schedule.mjs'

const city = 'Islamabad'
const stamp = Date.parse('2026-02-25T06:30+05:00')
test('Fasting switches at Fajr and Maghrib and then shows the next morning', () => {
  const { starts, times } = schedule(stamp, city)
  const before = fasting(starts[0] - 1000, city)
  assert.equal(before.active, true)
  assert.equal(before.untilIftar, false)
  assert.equal(before.sehri, times[0])
  assert.equal(before.remaining, '00:00:01')
  assert.equal(fasting(starts[0], city).untilIftar, true)
  assert.equal(fasting(starts[3] - 1000, city).remaining, '00:00:01')
  assert.equal(fasting(starts[3], city).date, noon(stamp) + 86400000)
  assert.equal(inRamadan(Date.parse('2026-05-01')), false)
})
test('The compass uses the selected city and the monthly table includes leap days', () => {
  assert.ok(Math.abs(bearing(city) - 255.91) < 0.02)
  assert.notEqual(bearing('Karachi'), bearing(city))
  assert.equal(monthly(stamp, city).length, 28)
  assert.equal(monthly(Date.parse('2024-02-12'), city).length, 29)
  assert.equal(monthly(Date.parse('2026-10-31T22:00Z'), city).length, 30)
  assert.equal(monthly(stamp, city)[24][1], schedule(stamp, city).times[0])
})
test('Reminders fire once at each prayer and skip stale events', () => {
  const { starts } = schedule(stamp, city)
  for (let i = 0; i < 5; i++) {
    assert.equal(reminder(starts[i] - 2000, starts[i] + 400, city), i)
    assert.equal(reminder(starts[i] + 400, starts[i] + 1400, city), -1)
    assert.equal(reminder(starts[i] - 1, starts[i] + 61000, city), -1)
  }
})
test('City sky follows the date, previews force a sun and weather inputs are checked', () => {
  const am = skyState(stamp + 3 * 3600000, city)
  const pm = skyState(stamp + 9 * 3600000, city)
  assert.ok(am.sun.x < pm.sun.x)
  assert.notEqual(am.fraction, pm.fraction)
  assert.equal(skyState(noon(stamp) + 11 * 3600000, city).sun, null)
  assert.ok(skyState(noon(stamp) + 11 * 3600000, city, 1).sun)
  const t = schedule(stamp, city).starts[3]
  assert.ok(skyState(t - 600000, city).light < skyState(t + 600000, city).light)
  const sample = (weather_code) => weatherEffects({ cloud_cover: 90, temperature_2m: 19, weather_code })
  assert.equal(sample(45).fog, true)
  assert.equal(sample(63).rain, true)
  assert.equal(sample(0).rain, false)
  assert.throws(() => weatherEffects({}))
})
test('Daily verse rolls over at Pakistan midnight', () => {
  const midnight = Date.parse('2026-02-26T00:00+05:00')
  assert.notDeepEqual(todaysVerse(midnight), todaysVerse(midnight - 1))
  assert.deepEqual(todaysVerse(midnight - 1), todaysVerse(stamp))
})
test('Map results use real coordinates, omit unnamed entries and retain listed services', () => {
  const center = cities.Islamabad
  const rows = listings(
    {
      elements: [
        { type: 'node', id: 1, lat: 33.7, lon: 73.05, tags: { name: 'A' } },
        {
          type: 'way',
          id: 2,
          center: { lat: center[0], lon: center[1] },
          tags: { name: 'B', service_times: 'Fr 13:30' },
        },
        { type: 'node', id: 3, lat: 33.68, lon: 73.04 },
      ],
    },
    center,
    false,
  )
  assert.equal(rows.length, 2)
  assert.equal(rows[0].service, 'Fr 13:30')
  assert.equal(rows[0].km, 0)
  assert.equal(rows[1].service, undefined)
})
