import { Buffer } from 'node:buffer'
import fs from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
const directory = path.resolve(
  'apps/lab/content/reconstruction-dependencies/authored-botanical-pots-v1',
)
await fs.mkdir(directory, { recursive: true })
const files = []
for (let n = 1; n <= 2; n++) {
  const leaves = Array.from({ length: 8 }, (_, i) => {
    const y = 150 + i * 42,
      x = 300 + (i % 2 ? 1 : -1) * (72 + (i % 3) * 20),
      angle = i % 2 ? -34 : 34
    return `<ellipse cx="${x}" cy="${y}" rx="${n === 1 ? 72 : 52}" ry="${n === 1 ? 26 : 42}" transform="rotate(${angle} ${x} ${y})" fill="${['#427c53', '#629565', '#32694b'][i % 3]}"/><path d="M300 ${y + 60}L${x} ${y}" stroke="#32694b" stroke-width="9"/>`
  }).join('')
  const text = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800" role="img" aria-label="직접 제작한 잎과 화분 ${n}"><path d="M300 640V130" fill="none" stroke="#32694b" stroke-width="12"/>${leaves}<path d="M205 600h190l-25 145H230z" fill="${n === 1 ? '#c87a53' : '#879fba'}"/><ellipse cx="300" cy="600" rx="95" ry="18" fill="#514b3e"/><path d="M300 610v-85" stroke="#32694b" stroke-width="12"/><path d="M245 630h105" stroke="#fff" stroke-opacity=".25" stroke-width="8"/></svg>`
  const file = 'plant-' + n + '.svg'
  await fs.writeFile(path.join(directory, file), text)
  files.push({
    file,
    bytes: Buffer.byteLength(text),
    sha256: createHash('sha256').update(text).digest('hex'),
  })
}
await fs.writeFile(
  path.join(directory, 'SOURCE.json'),
  JSON.stringify(
    {
      author: 'Kwak Motion Lab',
      licenseCode: 'CC0-1.0',
      basis: 'Independently drawn botanical leaves and pots; no external assets or logos',
      generator: 'apps/lab/scripts/create-botanical-pots-v1.mjs',
      files,
    },
    null,
    2,
  ) + '\n',
)
