import assert from 'node:assert/strict'
import test from 'node:test'
import { month } from './calendar.mjs'
import { schedule } from './schedule.mjs'

const now = Date.parse('2026-12-27T00:00+05:00')
const dayMs = 86_400_000

test('Pakistan date and noon stamps do not depend on the visitor time zone', () => {
  const previous = process.env.TZ
  try {
    for (const zone of ['Asia/Karachi', 'America/Los_Angeles', 'Asia/Kathmandu', 'Pacific/Kiritimati']) {
      process.env.TZ = zone
      const { title, range, first, days } = month(now)
      assert.equal(title, 'Rajab 1448 AH')
      assert.equal(range, 'December 2026 – January 2027')
      assert.equal(first, 3)
      assert.deepEqual(
        days.filter((d) => d.today),
        [{ day: 18, gregorian: '27 Dec', today: true, stamp: Date.parse('2026-12-27T12:00+05:00') }],
      )
      assert.equal(month(now - 1).days.find((d) => d.today).day, 17)
      const boundary = Date.parse('2027-01-09T00:00+05:00')
      assert.equal(month(boundary - 1).days.at(-1).today, true)
      assert.equal(month(boundary).days[0].today, true)
    }
  } finally {
    if (previous === undefined) delete process.env.TZ
    else process.env.TZ = previous
  }
})

test('all 25 months are contiguous and agree with prayer schedule Hijri dates', () => {
  let last
  for (let offset = -12; offset <= 12; offset++) {
    const { title, first, days } = month(now, offset)
    assert.ok(days.length === 29 || days.length === 30)
    assert.equal(days.filter((d) => d.today).length, offset === 0 ? 1 : 0)
    assert.equal(first, (new Date(days[0].stamp).getUTCDay() + 6) % 7)
    for (const { day, stamp } of days) {
      if (last) assert.equal(stamp, last + dayMs)
      assert.equal(schedule(stamp).hijri, day + ' ' + title)
      last = stamp
    }
  }
  assert.throws(() => month(now, Infinity), RangeError)
})
