import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createServer } from 'node:http'
import { URL } from 'node:url'
import process from 'node:process'
import path from 'node:path'
import { prepareAuthoredReconstructions } from './prepare-authored-reconstructions.mjs'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'

// Run from repository root: node apps/lab/scripts/parallel-controls-preview.mjs
const appRoot = path.resolve(import.meta.dirname, '..')
const repositoryRoot = path.resolve(appRoot, '../..')
const extra = process.argv.includes('--extra')
const second = process.argv.includes('--second')
const port = second ? 5185 : extra ? 5179 : 5177
const stage = path.join(
  appRoot,
  second
    ? '.wrangler/controls-second-preview'
    : extra
      ? '.wrangler/controls-extra-preview'
      : '.wrangler/controls-authored-preview',
)
const plans = JSON.parse(
  await readFile(
    path.join(
      repositoryRoot,
      second
        ? 'docs/evidence/SELF_HOSTED_EXISTING_CONTROLS_SECOND_PLAN.json'
        : extra
          ? 'docs/evidence/SELF_HOSTED_PARALLEL_CONTROLS_EXTRA_PLAN.json'
          : 'docs/evidence/SELF_HOSTED_PARALLEL_CONTROLS_PLAN.json',
    ),
    'utf8',
  ),
).items
const catalog = await prepareAuthoredReconstructions({ root: appRoot, stage, plans })
await mkdir(stage, { recursive: true })
await writeFile(path.join(stage, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n')
if (!process.argv.includes('--prepare-only')) {
  createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://127.0.0.1:' + port)
      if (url.pathname === '/__verify__') {
        response.writeHead(200, { 'Content-Type': 'text/html' })
        response.end(
          '<style>html,body{height:100%;margin:0;overflow:hidden}iframe{width:100%;height:100%;border:0}</style><iframe sandbox="allow-scripts" title="Controls verification"></iframe>',
        )
        return
      }
      const [, , slug, version, ...parts] = url.pathname.split('/')
      const item = catalog[slug]
      const file = '/' + parts.join('/')
      if (!item || item.version !== version || !item.files.includes(file)) {
        response.writeHead(404)
        response.end('Not found')
        return
      }
      const bytes = await readFile(path.join(stage, url.pathname))
      response.writeHead(200, {
        'Content-Type': file.endsWith('.html')
          ? 'text/html'
          : file.endsWith('.css')
            ? 'text/css'
            : file.endsWith('.js')
              ? 'text/javascript'
              : file.endsWith('.json')
                ? 'application/json'
                : 'text/plain',
        'Content-Security-Policy': internalPreviewPolicy(
          url.origin + `/runtime/${slug}/${version}/`,
          [],
          file.endsWith('.txt'),
        ),
        'Access-Control-Allow-Origin': '*',
      })
      response.end(bytes)
    } catch {
      response.writeHead(500)
      response.end('Verification stage failed')
    }
  }).listen(port, '127.0.0.1')
}
