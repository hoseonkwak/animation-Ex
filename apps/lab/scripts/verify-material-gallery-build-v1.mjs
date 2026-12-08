import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import * as esbuild from 'esbuild'
import console from 'node:console'
import process from 'node:process'
import { Buffer } from 'node:buffer'
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
if (!process.argv.includes('--check'))
  throw Error('Read-only usage: node apps/lab/scripts/verify-material-gallery-build-v1.mjs --check')
const appRoot = path.resolve(import.meta.dirname, '..'),
  workspaceRoot = path.resolve(appRoot, '../..'),
  root = 'content/reconstruction-dependencies/'
const source = JSON.parse(
  await readFile(
    path.join(
      workspaceRoot,
      'docs/evidence/SELF_HOSTED_RESPONSIVE_MATERIAL_GALLERY_MIT_SOURCES.json',
    ),
    'utf8',
  ),
)
for (const pkg of source.items)
  for (const file of pkg.files) {
    const bytes = await readFile(path.join(appRoot, file.localPath))
    if (sha(bytes) !== file.sha256 || bytes.length !== file.byteLength)
      throw Error('OFFICIAL_MIT_SOURCE_CHANGED')
  }
const own = root + 'responsive-material-gallery-event-emitter-v1/',
  raw = root + 'responsive-material-gallery-mit-sources-v1/',
  destination = root + 'responsive-material-gallery-local-v1/'
const bindings = {
  imagesLoaded: raw + 'imagesloaded/imagesloaded.js',
  imagesloaded: raw + 'imagesloaded/imagesloaded.js',
  eventie: raw + 'eventie/eventie.js',
  'wolfy87-eventemitter': own + 'emitter.cjs',
}
const config = {
  absWorkingDir: appRoot,
  entryPoints: [raw + 'material-photo-gallery/src/js/index.js'],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: ['es2017'],
  legalComments: 'inline',
  minify: false,
  write: false,
  metafile: true,
  plugins: [
    {
      name: 'explicit-mit-and-authored-emitter-only',
      setup(build) {
        build.onResolve(
          { filter: /^(?:imagesLoaded|imagesloaded|eventie|wolfy87-eventemitter)$/ },
          (args) => ({ path: path.join(appRoot, bindings[args.path]) }),
        )
      },
    },
  ],
}
const first = await esbuild.build(config),
  second = await esbuild.build(config),
  bytes = first.outputFiles[0].contents
if (sha(bytes) !== sha(second.outputFiles[0].contents))
  throw Error('NON_REPRODUCIBLE_DERIVED_BUNDLE')
if (
  /EventEmitter v4\.2\.11|Unlicense - http:\/\/unlicense[.]org/.test(Buffer.from(bytes).toString())
)
  throw Error('EXCLUDED_EMITTER_IMPLEMENTATION_IN_OUTPUT')
const emitter = await readFile(path.join(appRoot, own + 'emitter.cjs')),
  ownLicense = await readFile(path.join(appRoot, own + 'LICENSE.txt'), 'utf8')
const notice =
  'Supplemental license notice supplied by Kwak Motion Lab. This is not an upstream standalone LICENSE file. Historical archives contain MIT declarations in their unmodified package.json/README/source comments but omit a standalone file. Those comments are preserved.\n\nMaterial Photo Gallery npm0.1.1 (source header0.0.1): ETtrics, MIT.\nGoogle Image Layout0.0.1: Anh Trinh, MIT as declared in source.\nimagesLoaded3.2.0/eventie1.0.6: David DeSandro, MIT as declared in package/source.\nIndependent narrow emitter adapter: Kwak Motion Lab2026, MIT. No EventEmitter4.2.11 implementation copied; its Unlicense bundle is excluded. Full EventEmitter API is not recovered.\n\n' +
  ownLicense.replace(
    'Copyright (c) 2026 Kwak Motion Lab',
    'Copyright (c) ETtrics, Anh Trinh, David DeSandro, and Kwak Motion Lab (independent adapter)',
  )
const provenance = {
  name: 'material-photo-gallery-mit-local',
  version: '0.1.1-local-v1',
  licenseCode: 'MIT',
  distributionKind:
    'derived bundle from unchanged official MIT modules and independently authored narrow MIT emitter; original bundled distribution excluded',
  originalUpstreamBytesPreserved: true,
  originalBundledJsRecovered: false,
  originalEventEmitterImplementationCopied: false,
  fullEventEmitterApiRecovered: false,
  upstream: source.items,
  emitter: {
    localPath: own + 'emitter.cjs',
    sha256: sha(emitter),
    licenseCode: 'MIT',
    api: ['on', 'once', 'off', 'emit', 'emitEvent', 'addListener', 'removeListener'],
    notSupported: [
      'regular-expression events',
      'listener descriptors',
      'full historical EventEmitter API',
    ],
  },
  compiler: {
    name: 'esbuild',
    version: esbuild.version,
    installScriptsExecuted: false,
    target: 'es2017',
    format: 'iife',
    metafile: first.metafile,
    reproducibleByteForByte: true,
  },
  bundleSha256: sha(bytes),
  sourceUrl: source.items[0].sourceUrl,
}

const outputs = {
    'gallery-local.js': bytes,
    'LICENSE-NOTICE.txt': Buffer.from(notice),
    'SOURCE.json': Buffer.from(JSON.stringify(provenance, null, 2) + '\n'),
  },
  files = []
for (const [name, b] of Object.entries(outputs)) {
  const localPath = destination + name,
    actual = await readFile(path.join(appRoot, localPath))
  if (!Buffer.from(b).equals(actual)) throw Error('DERIVED_BUNDLE_REPRODUCTION_MISMATCH ' + name)
  files.push({ name, localPath, sha256: sha(b), byteLength: b.length })
}
console.log({
  files: files.map((f) => [f.name, f.byteLength]),
  compiler: esbuild.version,
  reproducible: true,
})
