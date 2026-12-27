const rad = Math.PI / 180
export function distance([a, b], [c, d]) {
  const h =
    Math.sin(((c - a) * rad) / 2) ** 2 +
    Math.cos(a * rad) * Math.cos(c * rad) * Math.sin(((d - b) * rad) / 2) ** 2
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)))
}
export function listings(data, center, urdu) {
  if (!Array.isArray(data?.elements)) throw Error('Invalid map response')
  return data.elements
    .flatMap((record) => {
      const tags = record.tags ?? {}
      const name = tags[urdu ? 'name:ur' : 'name:en'] || tags.name || tags['name:en']
      const { lat, lon } = record.center || record
      if (
        !name ||
        !['node', 'way', 'relation'].includes(record.type) ||
        !Number.isSafeInteger(record.id) ||
        ![lat, lon].every(Number.isFinite)
      )
        return []
      return [
        {
          name,
          id: record.type + '/' + record.id,
          service: tags.service_times,
          km: distance(center, [lat, lon]),
        },
      ]
    })
    .sort((a, b) => a.km - b.km)
    .slice(0, 10)
}
export async function nearby(coords, ur, signal) {
  // Send only a rounded centre (about 100 m), never the raw device fix.
  const point = coords.map((n) => Number(n.toFixed(3)))
  const query =
    '[out:json][timeout:12];nwr(around:3000,' +
    point.join(',') +
    ')["amenity"="place_of_worship"]["religion"="muslim"];out center 100;'
  const response = await fetch(
    'https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(query),
    { signal, referrerPolicy: 'no-referrer' },
  )
  if (!response.ok) throw Error('Map service unavailable')
  return listings(await response.json(), point, ur)
}
