import SunCalc from 'suncalc'
import { cities } from './schedule.mjs'
const clamp = (x) => Math.min(1, Math.max(0, x))
const deg = 180 / Math.PI

// Project azimuth and altitude onto a decorative panorama. North and south
// are compressed to leave the countdown and the mosque unobstructed.
export function skyState(time, city, preset = -1) {
  const coords = cities[city],
    date = new Date(time)
  const sun = SunCalc.getPosition(date, ...coords)
  const moon = SunCalc.getMoonPosition(date, ...coords)
  const illumination = SunCalc.getMoonIllumination(date)
  const altitude = sun.altitude * deg
  const night = clamp((3 - altitude) / 9)
  const fake = preset >= 0
  const light = fake ? [0.75, 0, 0.17, 0.87, 1][preset] : night
  function project(pos) {
    const x = 0.5 + 0.39 * clampSigned(pos.azimuth / 2.24)
    const y = 0.77 - 0.49 * clamp(pos.altitude / 1.32)
    return { x, y }
  }
  return {
    light,
    sun: fake
      ? preset === 1
        ? { x: 0.18, y: 0.3 }
        : preset === 2
          ? { x: 0.79, y: 0.53 }
          : null
      : altitude >= 0
        ? project(sun)
        : null,
    moon: fake
      ? [0, 3, 4].includes(preset)
        ? { x: 0.79, y: 0.39 }
        : null
      : moon.altitude > 0
        ? project(moon)
        : null,
    moonPhase: illumination.phase,
    fraction: illumination.fraction,
    azimuth: fake ? (preset === 2 ? 1 : -1) : sun.azimuth,
    altitude: fake ? 0.8 : sun.altitude,
  }
}
function clampSigned(v) {
  return Math.min(1, Math.max(-1, v))
}
export function weatherEffects(current) {
  const code = current?.weather_code
  if (![code, current?.cloud_cover, current?.temperature_2m].every(Number.isFinite))
    throw new Error('Incomplete weather')
  return {
    cloud: clamp(current.cloud_cover / 100),
    fog: code === 45 || code === 48,
    rain: (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95,
    temperature: Math.round(current.temperature_2m),
  }
}
export async function getWeather(city, signal) {
  const [latitude, longitude] = cities[city]
  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.search = new URLSearchParams({
    latitude,
    longitude,
    current: 'cloud_cover,weather_code,temperature_2m',
  })
  const response = await fetch(url, { signal, referrerPolicy: 'no-referrer' })
  if (!response.ok) throw new Error('Weather unavailable')
  return weatherEffects((await response.json()).current)
}
