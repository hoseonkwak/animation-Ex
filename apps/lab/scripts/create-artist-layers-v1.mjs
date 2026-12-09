/* global console */
import fs from 'node:fs/promises'
import { createHash } from 'node:crypto'
const dir = 'apps/lab/content/reconstruction-dependencies/authored-artist-layers-v1'
await fs.mkdir(dir, { recursive: true })
const shapes = {
  body: [
    350,
    450,
    '<path fill="#287c83" d="M40 105Q175 12 310 105L350 450H0Z"/><path fill="#f3d8b6" d="M135 70Q175 110 215 70L205 135H145Z"/><path fill="none" stroke="#154e56" stroke-width="6" d="M175 140V450M40 220L90 290M310 220L260 290"/><rect x="215" y="245" width="70" height="80" rx="8" fill="#e8ac56"/><path stroke="#f0dbb7" stroke-width="5" d="M230 255V290M245 255V290M260 255V290"/>',
  ],
  head: [
    210,
    300,
    '<path fill="#283d52" d="M12 115Q-4 8 103 5Q214 2 205 122L190 240H28Z"/><rect x="80" y="230" width="50" height="70" rx="18" fill="#d99976"/><ellipse cx="105" cy="145" rx="84" ry="110" fill="#efbb94"/><path fill="#283d52" d="M20 115Q4 22 100 20Q192 7 195 109Q166 95 147 56Q100 108 20 115"/><path d="M95 177Q108 184 120 176M78 211Q105 228 133 210" stroke="#9e5b4b" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="48" cy="182" r="12" fill="#dc8d7c" opacity=".45"/><circle cx="165" cy="182" r="12" fill="#dc8d7c" opacity=".45"/>',
  ],
  eyes: [
    100,
    40,
    '<ellipse cx="22" cy="21" rx="17" ry="12" fill="white"/><ellipse cx="76" cy="21" rx="17" ry="12" fill="white"/><circle cx="25" cy="21" r="8" fill="#223c48"/><circle cx="79" cy="21" r="8" fill="#223c48"/><circle cx="27" cy="18" r="2" fill="white"/><circle cx="81" cy="18" r="2" fill="white"/><path d="M4 7Q21 -1 39 6M59 6Q77 -1 94 7" stroke="#283d52" stroke-width="4" fill="none"/>',
  ],
  bun: [
    100,
    90,
    '<ellipse cx="50" cy="45" rx="47" ry="42" fill="#283d52"/><path d="M20 65Q65 20 83 50M15 46Q50 6 82 31" stroke="#4e6272" stroke-width="5" fill="none"/><path d="M20 79H83" stroke="#e8ac56" stroke-width="10"/>',
  ],
  upperarm: [
    120,
    220,
    '<path d="M40 15Q83 12 98 65L110 158Q109 204 84 216Q58 210 56 177L26 65Q13 36 40 15Z" fill="#efbb94"/><path d="M40 15Q83 12 98 65L104 110Q74 133 45 105L26 65Q13 36 40 15Z" fill="#287c83"/><path d="M46 105Q77 129 104 110" stroke="#154e56" stroke-width="5" fill="none"/>',
  ],
  forearm: [
    120,
    200,
    '<path d="M29 4Q50 1 61 23L107 153Q120 185 89 198Q60 199 55 166L12 31Q5 10 29 4Z" fill="#efbb94"/><path d="M60 163Q74 176 105 164" stroke="#d99976" stroke-width="4" fill="none"/>',
  ],
  hand: [
    80,
    110,
    '<path d="M28 109L23 76Q0 54 7 40Q16 26 30 45L26 12Q28 0 39 5L43 35L45 8Q48 0 56 7L57 39L61 20Q67 12 73 25L70 61Q69 78 59 91L59 110Z" fill="#efbb94"/><path d="M25 76Q39 65 59 72M30 45L45 56" stroke="#d99976" stroke-width="4" fill="none"/>',
  ],
  brush: [
    28,
    180,
    '<path d="M3 36Q0 13 14 0Q27 13 25 36Z" fill="#b86c3f"/><path d="M5 30H24V50H5Z" fill="#d4dae0"/><path d="M8 50H21L18 175Q14 183 10 175Z" fill="#cf526d"/><path d="M12 60V163" stroke="#f7b4a9" stroke-width="3"/>',
  ],
  Background: [
    920,
    1200,
    '<rect width="920" height="1200" fill="#f3e7d4"/><path d="M0 220H920M0 440H920M0 660H920M0 880H920M0 1100H920" stroke="#ddcbb1" stroke-width="3"/><rect x="625" y="180" width="220" height="290" rx="8" fill="#fffaf1" stroke="#bd9e80" stroke-width="12"/><circle cx="735" cy="290" r="64" fill="#e3aa56"/><path d="M655 405L720 310L820 410Z" fill="#5c9695"/><rect x="32" y="720" width="210" height="190" fill="#fdf8ed" stroke="#bd9e80" stroke-width="8"/><path d="M60 755H210M60 790H190M60 825H215" stroke="#b3c5c3" stroke-width="10"/>',
  ],
}
const records = []
for (const [name, [width, height, body]] of Object.entries(shapes)) {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    width +
    '" height="' +
    height +
    '" viewBox="0 0 ' +
    width +
    ' ' +
    height +
    '">' +
    body +
    '</svg>\n'
  await fs.writeFile(dir + '/' + name + '.svg', svg)
  records.push({
    file: name + '.svg',
    role: name === 'Background' ? 'studio-background' : 'artist-' + name,
    width,
    height,
    sha256: createHash('sha256').update(svg).digest('hex'),
  })
}
await fs.writeFile(
  dir + '/LICENSE.txt',
  'CC0 1.0 Universal\nKwak Motion Lab, 2026. Independent geometric studio and articulated artist illustrations; original artwork not copied.\n',
)
await fs.writeFile(
  dir + '/SOURCE.json',
  JSON.stringify(
    {
      author: 'Kwak Motion Lab',
      licenseCode: 'CC0-1.0',
      generator: 'apps/lab/scripts/create-artist-layers-v1.mjs',
      generatorSha256: createHash('sha256')
        .update((await fs.readFile(import.meta.filename, 'utf8')).replaceAll('\r\n', '\n'))
        .digest('hex'),
      originalArtworkCopied: false,
      files: records,
    },
    null,
    2,
  ) + '\n',
)
console.log('own artist layers', records.length)
