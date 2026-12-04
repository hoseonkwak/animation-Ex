// Local-only inbound capture of public CodePen WebMCP read-file responses.
// This does not access browser credentials, call private APIs, or change a Pen.
import { createServer } from 'node:http'
import { randomBytes, createHash } from 'node:crypto'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { appRoot, rawDirectory } from './self-hosted-paths.mjs'
import { extractLegacyPreview } from './legacy-preview.mjs'

const inventory = JSON.parse(
  await readFile(path.join(appRoot, '.wrangler/self-hosted-expansion/inventory.json'), 'utf8'),
)
const nonce = randomBytes(24).toString('hex')
const origin = 'http://127.0.0.1:5176'
const formPath = '/capture/' + nonce
const digest = (value) => createHash('sha256').update(value).digest('hex')
const server = createServer(async (request, response) => {
  try {
    if (request.method === 'GET' && request.url === '/queue/' + nonce) {
      const acquisition = JSON.parse(
        await readFile(
          path.join(appRoot, '../../docs/evidence/SELF_HOSTED_CATALOG_ACQUISITION.json'),
          'utf8',
        ),
      )
      const queue = []
      for (const record of acquisition.items) {
        let reason = record.status !== 'acquired' ? record.failureCode : null
        if (record.legacyCompiled && record.status === 'acquired') {
          try {
            extractLegacyPreview(
              await readFile(path.join(rawDirectory, record.slug, 'source-document.html'), 'utf8'),
              new URL(record.referenceUrl).pathname.split('/').at(-1),
              record.referenceUrl,
            )
          } catch (error) {
            reason = error.message
          }
        }
        if (reason) {
          const entry = inventory.items.find((item) => item.slug === record.slug)
          queue.push({
            slug: record.slug,
            title: record.title,
            url: entry.preview.embedUrl.replace('/embed/', '/pen/').split('?')[0],
            reason,
          })
        }
      }
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      response.end(
        '<title>Source recovery queue</title><pre>' +
          JSON.stringify(queue).replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
          '</pre>',
      )
      return
    }
    if (request.url !== formPath) throw new Error('NOT_FOUND')
    if (request.method === 'GET') {
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy':
          "default-src 'none'; form-action 'self'; style-src 'unsafe-inline'",
      })
      response.end(
        '<title>Public source capture</title><h1>공개 원본 코드 로컬 저장</h1><form method="post"><label>공개 읽기 도구 응답<textarea name="payload" style="display:block;width:90vw;height:60vh"></textarea></label><button>로컬 저장</button></form>',
      )
      return
    }
    if (request.method !== 'POST' || request.headers.origin !== origin)
      throw new Error('INVALID_ORIGIN')
    let body = ''
    for await (const bytes of request) {
      body += bytes.toString('utf8')
      if (Buffer.byteLength(body) > 8000000) throw new Error('CAPTURE_TOO_LARGE')
    }
    const data = JSON.parse(new URLSearchParams(body).get('payload'))
    const item = inventory.items.find((entry) => entry.slug === data.slug)
    if (!item) throw new Error('UNKNOWN_CATALOG_SLUG')
    const penId = new URL(item.preview.embedUrl).pathname.split('/').at(-1)
    if (data.penInfo.cpid !== penId && data.penInfo.id !== penId)
      throw new Error('PEN_IDENTITY_MISMATCH')
    if (!Array.isArray(data.files) || !data.files.length || data.files.length > 100)
      throw new Error('INVALID_FILES')
    const folder = path.join(rawDirectory, item.slug, 'public-editor')
    await mkdir(folder, { recursive: true })
    const unique = new Set()
    for (const file of data.files) {
      if (typeof file.content !== 'string' || file.content.length > 5000000)
        throw new Error('INVALID_FILE_CONTENT')
      const relative = path.posix.join(file.path, file.name)
      if (
        !file.path.startsWith('/') ||
        relative.includes('..') ||
        relative.includes('\\') ||
        relative === '/'
      )
        throw new Error('INVALID_FILE_PATH')
      const target = path.resolve(folder, '.' + relative)
      if (!target.startsWith(folder + path.sep) || unique.has(target))
        throw new Error('INVALID_FILE_PATH')
      unique.add(target)
      file.sha256 = digest(file.content)
    }
    const compiled = data.files.every((file) => file.__typename === 'PenVersionDistFile')
    if (!compiled && data.files.some((file) => file.__typename === 'PenVersionDistFile'))
      throw new Error('MIXED_SOURCE_AND_BUILD_CAPTURE')
    const record = {
      method: compiled ? 'public-editor-webmcp-read-build' : 'public-editor-webmcp-read-files',
      checkedAt: new Date().toISOString(),
      sourceUrl: data.sourceUrl,
      slug: item.slug,
      penInfo: data.penInfo,
      files: data.files,
    }
    await writeFile(
      path.join(folder, compiled ? 'compiled.json' : 'capture.json'),
      JSON.stringify(record, null, 2) + '\n',
    )
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    response.end(
      '<h1>공개 원본 저장 완료</h1><p>' + item.slug + ' · ' + data.files.length + ' files</p>',
    )
    console.log('Captured', item.slug, data.files.length, 'files')
  } catch (error) {
    response.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end(error.message)
  }
})
server.listen(5176, '127.0.0.1', () => console.log(origin + formPath))
