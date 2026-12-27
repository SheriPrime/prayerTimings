import assert from 'node:assert/strict'
import { schedule, cities } from './schedule.mjs'

const at = (time, day = '2026-12-27') => schedule(Date.parse(day + 'T' + time + '+05:00'))
for (const tz of [
  'UTC',
  'America/Los_Angeles',
  'Asia/Karachi',
  'Asia/Kathmandu',
  'Pacific/Kiritimati',
]) {
  process.env.TZ = tz
  assert.equal(at('00:00').date, 'Sunday, 27 December 2026')
  const times = ['05:42', '12:10', '15:29', '17:07', '18:36']
  assert.deepEqual(at('00:00').times, times)
  const night = Date.parse('2026-12-27T23:59:59+05:00')
  assert.deepEqual(schedule(night), schedule(night, 'Islamabad'))
  assert.equal(schedule(night, 'Lahore').times[0], '05:33')
  assert.equal(schedule(night, 'Lahore').nextTime, '05:34')
  assert.equal(schedule(night, 'Karachi').times[0], '05:53')
  assert.deepEqual(schedule(night).times, times)
  for (const city of Object.keys(cities)) {
    const today = schedule(night, city)
    assert.equal(today.nextTime, schedule(night + 1000, city).times[0])
    assert.deepEqual(today.times, [...today.times].sort())
  }
  for (const [i, time] of times.entries()) {
    const before = schedule(Date.parse('2026-12-27T' + time + '+05:00') - 1)
    assert.equal(before.next, i)
    assert.equal(before.nextTime, time)
    assert.equal(before.countdown, '00:00:01')
    assert.equal(at(time).next, (i + 1) % 5)
    assert.equal(at(time).phase, i)
  }
  assert.equal(at('08:00').phase, 1)
  assert.equal(at('23:59:59').phase, 4)
  assert.equal(at('23:59:59').tomorrow, true)
  assert.equal(at('23:59:59').countdown, '05:42:01')
  assert.deepEqual(at('23:59:59').times, times)
  assert.equal(at('00:00', '2026-12-28').countdown, '05:42:00')
  assert.equal(at('00:00', '2026-12-28').tomorrow, false)
  assert.equal(at('00:00', '2027-01-01').date, 'Friday, 1 January 2027')
  assert.equal(at('10:13:29', '2026-07-10').countdown, '02:00:31')
}
