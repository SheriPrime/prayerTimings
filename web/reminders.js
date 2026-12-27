import { reminder } from './observance.mjs'
import { tr, names, cityName } from './locale.js'
const $ = (s) => document.querySelector(s)
export function reminders(city) {
  const notice = $('#toast'),
    status = $('#alarm-status'),
    audio = $('#recording'),
    select = $('#sound')
  const enabled = $('#notify')
  let last = Date.now(),
    previous = city.value,
    timer,
    src = ''
  select.onchange = () => {
    audio.pause()
    if (src) URL.revokeObjectURL(src)
    const file = select.files[0]
    src = file ? URL.createObjectURL(file) : ''
    audio.hidden = !file
    if (src) audio.src = src
    else audio.removeAttribute('src')
    audio.load()
  }
  function announce(title, test = false) {
    if ($('#tools').open) $('#tools').append(notice)
    notice.hidden = false
    notice.textContent = title
    clearTimeout(timer)
    timer = setTimeout(() => (notice.hidden = true), 10000)
    if (!test && window.Notification?.permission === 'granted') {
      try {
        new Notification(title, { body: cityName(city.value), tag: 'noor-adhan' })
      } catch {
        status.textContent = tr('On-page reminders only.', 'صرف صفحے پر یاد دہانی۔')
      }
    }
    if (src) {
      audio.currentTime = 0
      audio.play().catch(() => {
        status.textContent = tr('Playback blocked. Use the audio controls.', 'آواز کے لیے پلے دبائیں۔')
      })
    }
  }
  $('#preview').onclick = () => announce(tr('Prayer reminder preview', 'نماز کی یاد دہانی'), true)
  notice.onclick = () => {
    audio.pause()
    notice.hidden = true
  }
  enabled.onchange = async () => {
    last = Date.now()
    if (!enabled.checked) {
      audio.pause()
      status.textContent = ''
      return
    }
    let permission = window.Notification?.permission
    if (permission === 'default') {
      try {
        permission = await Notification.requestPermission()
      } catch {}
    }
    if (enabled.checked)
      status.textContent =
        permission === 'granted'
          ? tr('Browser reminders enabled.', 'براؤزر میں یاد دہانی فعال ہے۔')
          : tr('On-page reminders only.', 'صرف صفحے پر یاد دہانی۔')
  }
  return (now) => {
    if (enabled.checked && previous === city.value) {
      const index = reminder(last, now, city.value)
      if (index !== -1) announce(tr('Time for ' + names[index], names[index] + ' کا وقت ہو گیا ہے'))
    }
    previous = city.value
    last = now
  }
}
