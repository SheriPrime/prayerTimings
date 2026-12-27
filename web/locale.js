export function pref(key, fallback = '') {
  try {
    return localStorage.getItem('noor.pk.' + key) ?? fallback
  } catch {
    return fallback
  }
}
export function save(key, value) {
  try {
    localStorage.setItem('noor.pk.' + key, value)
  } catch {}
}
const params = new URLSearchParams(location.search)
export const ur = (params.get('lang') || pref('lang')) === 'ur'
export const tr = (en, urdu) => (ur ? urdu : en)
export const names = tr(
  ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'],
  ['فجر', 'ظہر', 'عصر', 'مغرب', 'عشاء'],
)
export const locale = tr('en-GB', 'ur-PK')
export const cityName = (key) =>
  ur
    ? ({
        Islamabad: 'اسلام آباد',
        Karachi: 'کراچی',
        Lahore: 'لاہور',
        Abbottabad: 'ایبٹ آباد',
        Bahawalpur: 'بہاولپور',
        'Dera Ghazi Khan': 'ڈیرہ غازی خان',
        Faisalabad: 'فیصل آباد',
        Gilgit: 'گلگت',
        Gujranwala: 'گوجرانوالہ',
        Gujrat: 'گجرات',
        Hyderabad: 'حیدرآباد',
        Jhang: 'جھنگ',
        Jhelum: 'جہلم',
        Larkana: 'لاڑکانہ',
        Mardan: 'مردان',
        Mingora: 'مینگورہ',
        Mirpur: 'میرپور',
        Multan: 'ملتان',
        Muzaffarabad: 'مظفرآباد',
        Peshawar: 'پشاور',
        Quetta: 'کوئٹہ',
        'Rahim Yar Khan': 'رحیم یار خان',
        Rawalpindi: 'راولپنڈی',
        Sahiwal: 'ساہیوال',
        Sargodha: 'سرگودھا',
        Sialkot: 'سیالکوٹ',
        Skardu: 'سکردو',
        Sukkur: 'سکھر',
      }[key] ?? key)
    : key

const labels = {
  'Qibla ↓': 'قبلہ ↓',
  'Hijri calendar ↓': 'ہجری تقویم ↓',
  Heading: 'رخ',
  Dismiss: 'بند کریں',
  Noor: 'نور',
  Explore: 'مزید دیکھیں',
  'Live sky': 'موجودہ آسمان',
  'Prayer times': 'اوقاتِ نماز',
  'Hijri calendar': 'ہجری تقویم',
  'Current month': 'موجودہ مہینہ',
  'Back to top ↑': 'شروع میں واپس جائیں ↑',
  'Prayer timetable': 'اوقاتِ نماز',
  Countdown: 'اگلی نماز',
  'Pakistan Standard Time · Karachi method · Hanafi Asr': 'پاکستانی وقت · کراچی طریقہ · عصر حنفی',
  'Select a date for prayer times. Local moon sightings may vary.':
    'اوقاتِ نماز کے لیے تاریخ منتخب کریں۔ مقامی رویت ہلال کے مطابق فرق ممکن ہے۔',
  'City in Pakistan': 'پاکستان میں شہر',
  'Sky lighting': 'آسمان کی روشنی',
  'Preview sky lighting': 'آسمان کی روشنی',
  "Today's prayer times": 'آج کی نمازیں',
  'Scroll to the prayer timetable': 'اوقاتِ نماز دیکھیں',
  'Jump to section': 'حصہ منتخب کریں',
  'Daily prayer timetable': 'روزانہ کے اوقاتِ نماز',
  'Previous day': 'پچھلا دن',
  'Next day': 'اگلا دن',
  'Return to today': 'آج پر واپس جائیں',
  'Previous month': 'پچھلا مہینہ',
  'Next month': 'اگلا مہینہ',
  'Select a date for its prayer times': 'اوقاتِ نماز دیکھنے کے لیے تاریخ منتخب کریں',
  'Approximate Hijri date using the Umm al-Qura calendar': 'ام القریٰ تقویم کے مطابق اندازاً ہجری تاریخ',
  'A three-dimensional white marble mosque with four minarets and gilded crescents reflected in water':
    'سفید سنگ مرمر کی مسجد، چار مینار اور پانی میں عکس',
  'Daily verse': 'آج کی آیت',
  Qibla: 'قبلہ',
  Tools: 'سہولیات',
  Language: 'زبان',
  Close: 'بند کریں',
  'Monthly PDF': 'ماہانہ پی ڈی ایف',
  'Enter the mosque': 'مسجد میں داخل ہوں',
  'Prayer tools': 'دینی سہولیات',
  'Choose a prayer tool': 'سہولت منتخب کریں',
  Continue: 'آگے بڑھیں',
  'Open prayer tools': 'سہولیات دیکھیں',
}
export function setupLanguage() {
  document.querySelector('#language').onclick = () => {
    const target = tr('ur', 'en')
    save('lang', target)
    const url = new URL(location.href)
    url.searchParams.set('lang', target)
    location.replace(url.toString())
  }
  if (!ur) return
  document.documentElement.lang = 'ur'
  document.documentElement.dir = 'rtl'
  document.querySelector('#language').textContent = 'EN'
  for (const fixed of document.querySelectorAll('[data-ur]')) fixed.textContent = fixed.dataset.ur
  for (const el of document.body.querySelectorAll('*:not(script)')) {
    for (const n of el.childNodes) {
      if (n.nodeType !== Node.TEXT_NODE) continue
      const key = n.textContent.trim()
      if (Object.hasOwn(labels, key)) n.textContent = labels[key]
    }
    for (const attr of ['title', 'aria-label']) {
      const key = el.getAttribute(attr)
      if (Object.hasOwn(labels, key)) el.setAttribute(attr, labels[key])
    }
  }
}
