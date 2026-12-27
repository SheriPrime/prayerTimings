import { build } from 'esbuild'
import fs from 'node:fs'
const embed = (mime, path) => 'data:' + mime + ';base64,' + fs.readFileSync(path).toString('base64')
const result = await build({
  entryPoints: ['app.js'],
  bundle: true,
  minify: true,
  write: false,
  loader: { '.glb': 'binary' },
  legalComments: 'inline',
})
let code = result.outputFiles[0].text
code = code.replace('POSTER', embed('image/webp', 'poster.webp'))
let html = fs
  .readFileSync('template.html', 'utf8')
  .replace('/*JOURNEY*/', fs.readFileSync('journey.css', 'utf8'))
html = html
  .replace('<!--TOOLS-->', fs.readFileSync('tools.html', 'utf8'))
  .replace('/*EXTRA*/', fs.readFileSync('extra.css', 'utf8'))
  .replace(
    'ARABIC_FONT',
    embed(
      'font/woff2',
      'node_modules/@fontsource/noto-naskh-arabic/files/noto-naskh-arabic-arabic-500-normal.woff2',
    ),
  )
for (const font of ['manrope', 'bodoni-moda'])
  html = html.replace(
    font.split('-')[0].toUpperCase(),
    embed(
      'font/woff2',
      'node_modules/@fontsource-variable/' + font + '/files/' + font + '-latin-wght-normal.woff2',
    ),
  )
const notices =
  'GSAP and ScrollTrigger © GreenSock. Standard license at https://gsap.com/standard-license/\n\n' +
  [
    'three',
    'adhan',
    'suncalc',
    'pdf-lib',
    '@pdf-lib/standard-fonts',
    '@pdf-lib/upng',
    'pako',
    '@fontsource/noto-naskh-arabic',
    '@fontsource-variable/manrope',
    '@fontsource-variable/bodoni-moda',
  ]
    .map(
      (name) =>
        name +
        '\n' +
        fs.readFileSync(
          'node_modules/' +
            name +
            '/LICENSE' +
            (['pdf-lib', '@pdf-lib/standard-fonts'].includes(name) ? '.md' : ''),
          'utf8',
        ),
    )
    .join('\n\n') +
  '\n\ntslib\n' +
  fs.readFileSync('node_modules/pdf-lib/node_modules/tslib/LICENSE.txt', 'utf8')
fs.writeFileSync('LICENSES.txt', notices)
fs.writeFileSync(
  'index.html',
  html.replace('/*BUNDLE*/', () => code) + '\n<!--\n' + notices.replaceAll('--', '—') + '\n-->',
)
