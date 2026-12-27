# Noor

Noor is a standalone English and Urdu prayer timetable for Pakistan. It opens in Islamabad and supports 28 cities. It runs separately from the C# console application and uses no console credentials.

## Build and run

Use Node.js 22 or later. From the repository root run

```sh
cd web
npm ci
npm run build
```

Open `web/index.html` in a modern browser, or serve the folder locally with `python -m http.server 8000 --bind 127.0.0.1` and visit <http://127.0.0.1:8000>. Use HTTPS in production for browser permissions. Only the generated HTML file is needed for hosting. The build generates and validates the mosque model, then bundles it, the poster, scripts, fonts and license notices. Generated files and dependencies are ignored by Git.

## Using the site

- Scroll through the exterior, daily timetable, prayer hall, Qibla compass and Hijri calendar. The diamond buttons and Tools menu jump directly to each view. The sky button previews different prayer periods. Live sky uses the selected city and time.
- Select a calendar date to see its timetable. Monthly PDF downloads the **Gregorian** month containing the selected day. The PDF uses a rendered page for consistent Urdu shaping. It has no selectable text. Browser users can read the daily timetable as HTML.
- Use the compass slider to align the dial with true north, or opt in to an available phone compass. Its bearing is from the selected city centre. A magnetic heading can differ from true north.
- Tools includes a Tasbih counter, fasting countdowns, Ramadan decoration preview, reminders, a mosque finder and weather. The language button reloads the app. A reload resets session-only options, including selected audio.
- WebGL 2 enables the 3D view. A static mosque appears without it. Reduced motion keeps the camera still and disables continuous animation.

## Calculation and content notes

Prayer starts use adhan, the University of Islamic Sciences, Karachi calculation method, Hanafi Asr and Pakistan Standard Time. Coordinates are approximate city centres. Results can differ from the console app's API, which uses a different method. Confirm times with a local mosque. After Isha, the countdown points to tomorrow's Fajr. Fasting uses Fajr for the end of Sehri and Maghrib for Iftar.

The browser's Umm al-Qura calendar (or Islamic calendar fallback) estimates Hijri dates for a two-year window around today. Local moon sightings can differ. The prayer hall rotates through 14 short verses each day at Pakistan midnight. The English and Urdu renderings convey the meaning. The reference opens the verse on Quran.com.

SunCalc supplies solar and lunar positions and the illuminated fraction. Positions are projected onto a decorative sky. The mosque and mountain backdrop are artistic designs.

## Optional services and privacy

The core schedule and animations run locally. No location, audio, notification or weather permissions are needed on startup.

- Weather uses [Open-Meteo](https://open-meteo.com/), sending city coordinates on request and every 15 minutes while enabled. The free endpoint is for non-commercial use. Review the provider's terms before deployment.
- A mosque search sends a city centre or a requested device location rounded to three decimal places to the public [Overpass API](https://overpass-api.de/). Results use [OpenStreetMap contributors' data](https://www.openstreetmap.org/copyright) under the ODbL. The search lists up to ten named results within 3 km. Service notes are community data, which may be incomplete or outdated. Personal Jamaat times can be entered per mosque. No automated congregation timetable is inferred.
- Both services can be unavailable or rate limited. External map and verse links open only when chosen.
- Reminder checks run while the page is open. The browser or OS may suspend background tabs, suppress notifications or block playback. An optional Adhan recording comes from the visitor's device and stays there. No recording is redistributed.
- Local storage remembers language, city, Tasbih count and personal Jamaat entries when available. Clearing site data removes these preferences.

## Development

```sh
npm test
npm run build
CHROME=/usr/bin/chromium npm run test:browser
```

Set CHROME to your Chromium executable. The browser suite intercepts network services and exercises English desktop WebGL and Urdu mobile fallback views. A real phone is needed to evaluate physical sensor accuracy.

The model generator is in `model.mjs`. Camera positions are in `path.js`. The render loop, sky and atmosphere use `app.js`, `world.js`, `landscape.js` and `nature.mjs`. The clock, calendar and calculations live in `schedule.mjs`, `calendar.mjs` and `observance.mjs`. The UI is assembled from the HTML templates and styles by `build.mjs`.
