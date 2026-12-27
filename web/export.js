import { PDFDocument } from 'pdf-lib'
import { names, locale, tr, cityName, ur } from './locale.js'
import { monthly, noon } from './observance.mjs'

// Let the browser shape Urdu before embedding the bilingual layout on A4.
export async function exportMonth(stamp, city) {
  const date = new Date(noon(stamp))
  const title = new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    timeZone: 'Asia/Karachi',
  }).format(date)
  await document.fonts.ready
  const paper = document.createElement('canvas')
  paper.width = 1654
  paper.height = 2339
  const ctx = paper.getContext('2d'),
    mid = paper.width / 2
  function write(text, x, y, size, color = '#162d42', rtl = ur) {
    ctx.fillStyle = color
    ctx.font = '500 ' + size + 'px Manrope, Naskh, sans-serif'
    ctx.textAlign = 'center'
    ctx.direction = rtl ? 'rtl' : 'ltr'
    ctx.fillText(text, x, y)
  }
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, paper.width, paper.height)
  ctx.fillStyle = '#0d2441'
  ctx.fillRect(0, 0, paper.width, 246)
  write(tr('Noor', 'نور') + '  ·  ' + cityName(city), mid, 99, 66, '#ffe3a3')
  write(title, mid, 189, 46, 'white')
  const headers = [tr('Date', 'تاریخ'), names[0], tr('Sunrise', 'طلوع'), ...names.slice(1)]
  const x = (i) => mid + 212 * ((ur ? 6 - i : i) - 3)
  headers.forEach((v, i) => write(v, x(i), 334, ur ? 43 : 32))
  const rows = monthly(stamp, city)
  rows.forEach((values, j) => {
    const y = 367 + j * 57
    ctx.fillStyle = j % 2 ? '#ffffff' : '#eaf1f4'
    ctx.fillRect(75, y, 1504, 57)
    values.forEach((v, i) => write(v, x(i), y + 39, 30, i === 2 ? '#5a6974' : '#102d48', false))
  })
  write(
    tr('24-hour PKT · Karachi method · Hanafi Asr', 'پاکستانی وقت، ۲۴ گھنٹے · کراچی طریقہ · عصر حنفی'),
    mid,
    2213,
    34,
  )
  write(
    tr(
      'Prayer start times. Confirm congregation times with your mosque.',
      'یہ نماز کے آغاز کے اوقات ہیں۔ جماعت کا وقت اپنی مسجد سے معلوم کریں۔',
    ),
    mid,
    2272,
    29,
  )
  const doc = await PDFDocument.create()
  const image = await doc.embedJpg(paper.toDataURL('image/jpeg', 0.94))
  const page = doc.addPage([595, 842])
  page.drawImage(image, { x: 0, y: 0, width: 595, height: 842 })
  const url = URL.createObjectURL(new Blob([await doc.save()], { type: 'application/pdf' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'Noor-' + city + '-' + date.toISOString().slice(0, 7) + '.pdf'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
