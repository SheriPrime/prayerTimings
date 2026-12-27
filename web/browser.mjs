// Exercise the built HTML without contacting third parties.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { PDFDocument } from 'pdf-lib'
const html = await readFile('index.html')
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
try {
  for (const fallback of [true, false]) {
    const page = await browser.newPage({
      viewport: fallback ? { width: 375, height: 780 } : { width: 1040, height: 710 },
      reducedMotion: fallback ? 'reduce' : 'no-preference',
    })
    const step = async (selector) =>
      page.waitForFunction(
        (s) => Number(getComputedStyle(document.querySelector(s)).opacity) > 0.99,
        selector,
      )
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.text().includes('Shader Error')) errors.push(m.text())
    })
    let calls = 0
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url())
      if (url.host === 'localhost') return route.fulfill({ body: html, contentType: 'text/html' })
      calls++
      if (url.host === 'api.open-meteo.com')
        return route.fulfill({
          json: { current: { temperature_2m: 17, weather_code: 61, cloud_cover: 92 } },
        })
      if (url.host === 'overpass-api.de')
        return route.fulfill({
          json: {
            elements: [
              {
                type: 'node',
                id: 2,
                lat: 33.7,
                lon: 73.04,
                tags: { name: 'Test mosque', service_times: 'Fr 13:30' },
              },
            ],
          },
        })
      return route.abort()
    })
    if (fallback)
      await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return type.startsWith('webgl') ? null : get.call(this, type, ...args)
        }
      })
    await page.clock.setFixedTime(new Date('2026-02-25T12:25:00+05:00'))
    await page.goto('http://localhost/?lang=' + (fallback ? 'ur' : 'en'))
    await page.waitForSelector(fallback ? '#mount img' : '#mount canvas')
    assert.equal(await page.locator('#city').inputValue(), 'Islamabad')
    assert.equal((await page.locator('html').getAttribute('dir')) || 'ltr', fallback ? 'rtl' : 'ltr')
    assert.ok(await page.locator('#fast-badge').isVisible())
    assert.equal(calls, 0)
    console.log('Loaded', fallback ? 'Urdu mobile fallback' : 'English desktop WebGL')
    await page.selectOption('#city', 'Karachi')
    await page.selectOption('#sky', '3')
    await page.click('#open-tools')
    await page.click('#tab-tasbih')
    await page.click('#tap')
    assert.equal(await page.textContent('#count'), '1')
    await page.click('#undo')
    assert.equal(await page.textContent('#count'), '0')
    await page.click('#tab-alerts')
    await page.click('#preview')
    assert.ok(await page.locator('#toast').isVisible())
    await page.click('#toast')
    await page.click('#tab-outlook')
    await page.check('#weather')
    await page.waitForFunction(() =>
      document.querySelector('#weather-status').textContent.includes('17'),
    )
    await page.click('#tab-mosques')
    await page.click('#close')
    await page.selectOption('#city', 'Islamabad')
    await page.click('#open-tools')
    await page.click('#near-city')
    await page.waitForSelector('#nearby summary')
    assert.match(await page.textContent('#nearby'), /13:30/)
    await page.click('#nearby summary')
    await page.locator('#nearby input').first().fill('05:48')
    await page.click('#near-city')
    await page.waitForFunction(() => document.querySelector('#nearby input')?.value === '05:48')
    await page.click('#close')

    console.log('Tools passed')
    await page.click('.today .jump')
    await step('#times')
    assert.equal(await page.locator('#detail li').count(), 6)
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#pdf')])
    assert.equal(download.suggestedFilename(), 'Noor-Islamabad-2026-02.pdf')
    const file = await readFile(await download.path())
    assert.equal((await PDFDocument.load(file)).getPageCount(), 1)
    if (process.env.EXPORT_DIR)
      await download.saveAs(process.env.EXPORT_DIR + '/' + (fallback ? 'ur' : 'en') + '.pdf')
    console.log('PDF passed')
    await page.click('#times .jump')
    await step('#verse')
    assert.ok(await page.textContent('#arabic'))
    await page.click('#verse .jump')
    await step('#qibla')
    assert.equal(await page.textContent('#degrees'), '255.9°')
    await page.locator('#heading').fill('60')
    assert.equal(await page.textContent('#heading-value'), '60°')
    await page.click('#qibla .jump')
    await step('#calendar')
    const month = await page.textContent('#month')
    await page.click('[data-month="1"]')
    assert.notEqual(await page.textContent('#month'), month)
    await page.locator('#grid button').first().click()
    await step('#times')
    await page.click('nav button[data-go="0"]')
    await step('.hero')
    await page.waitForFunction(() => scrollY === 0)
    await page.click('#language')
    await page.waitForFunction((f) => document.documentElement.lang === (f ? 'en' : 'ur'), fallback)
    assert.deepEqual(errors, [])
    console.log('Scroll, calendar, compass and language passed')
    await page.close()
  }
} finally {
  await browser.close()
}
