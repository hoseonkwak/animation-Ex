import process from 'node:process'
import console from 'node:console'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { sendSignedJson } from '../ingestion/client.ts'
import { isGenericExampleTitle } from '../src/shared/codeClassification.ts'
import { examples as layouts } from './rebuild-layouts.mjs'
import { examples as dependencies } from './rebuild-dependencies.mjs'
import { examples as references } from './rebuild-reference.mjs'
import { examples as recovery } from './rebuild-recovery.mjs'
import { examples as cssirl } from './rebuild-cssirl.mjs'
import { examples as bramus } from './rebuild-bramus.mjs'
import { examples as eveningCss } from './rebuild-evening-css.mjs'
import { examples as eveningSm } from './rebuild-evening-sm.mjs'
import { examples as eveningDev } from './rebuild-evening-dev.mjs'
import { examples as smashing } from './rebuild-smashing.mjs'
import { examples as css24 } from './rebuild-dec24-css.mjs'
import { examples as css25 } from './rebuild-dec25-css.mjs'
import { examples as motion25 } from './rebuild-dec25-motion.mjs'
import { examples as css26 } from './rebuild-dec26-css.mjs'
import { examples as motion27 } from './rebuild-dec27-motion.mjs'
import { examples as layout27 } from './rebuild-dec27-layout.mjs'
import { examples as art27 } from './rebuild-dec27-art.mjs'
import { examples as motion28 } from './rebuild-dec28-motion.mjs'
import { examples as layout28 } from './rebuild-dec28-layout.mjs'
import { examples as art28 } from './rebuild-dec28-art.mjs'
import { examples as grid28 } from './rebuild-dec28-grid.mjs'
import { examples as motion29 } from './rebuild-dec29-motion.mjs'
import { examples as layout29 } from './rebuild-dec29-layout.mjs'
import { examples as art29 } from './rebuild-dec29-art.mjs'
import { examples as motion30 } from './rebuild-dec30-motion.mjs'
import { examples as layout30 } from './rebuild-dec30-layout.mjs'
import { examples as art30 } from './rebuild-dec30-art.mjs'
import { examples as motion31 } from './rebuild-dec31-motion.mjs'
import { examples as layout31 } from './rebuild-dec31-layout.mjs'
import { examples as art31 } from './rebuild-dec31-art.mjs'
import { examples as motionJan01 } from './rebuild-jan01-motion.mjs'
import { examples as layoutJan01 } from './rebuild-jan01-layout.mjs'
import { examples as artJan01 } from './rebuild-jan01-art.mjs'
import { examples as motionJan02 } from './rebuild-jan02-motion.mjs'
import { examples as layoutJan02 } from './rebuild-jan02-layout.mjs'
import { examples as artJan02 } from './rebuild-jan02-art.mjs'
import { examples as sm24 } from './rebuild-dec24-sm.mjs'
import { examples as motion24 } from './rebuild-dec24-motion.mjs'
import { examples as dev24 } from './rebuild-dec24-dev.mjs'
import { examples as css23 } from './rebuild-dec23-css.mjs'
import { examples as motion23 } from './rebuild-dec23-motion.mjs'
import { examples as sm23 } from './rebuild-dec23-sm.mjs'

const sha = (b) => createHash('sha256').update(b).digest('hex')
const read = (p) => readFileSync(path.resolve(import.meta.dirname, '..', p))
const json = (p) => JSON.parse(read(p))
const catalog = json('server/rebuiltPreviewCatalog.json')
const sources = [
  ...layouts,
  ...dependencies,
  ...references,
  ...css24,
  ...css25,
  ...css26,
  ...motion27,
  ...layout27,
  ...art27,
  ...motion28,
  ...layout28,
  ...art28,
  ...grid28,
  ...motion29,
  ...layout29,
  ...art29,
  ...motion30,
  ...layout30,
  ...art30,
  ...motion31,
  ...layout31,
  ...art31,
  ...motionJan01,
  ...layoutJan01,
  ...artJan01,
  ...motionJan02,
  ...layoutJan02,
  ...artJan02,
  ...motion25,
  ...motion24,
  ...sm24,
  ...dev24,
  ...css23,
  ...motion23,
  ...sm23,
  ...[
    ...recovery,
    ...cssirl,
    ...bramus,
    ...smashing,
    ...eveningCss,
    ...eveningSm,
    ...eveningDev,
  ].filter((x) => catalog[x.slug]),
]
assert.deepEqual(sources.map((x) => x.slug).sort(), Object.keys(catalog).sort())
const proofs = Object.create(null)
const evidence = '../../docs/evidence'
for (const name of readdirSync(path.resolve(import.meta.dirname, '..', evidence)).sort()) {
  if (!/^REBUILT_PREVIEWS_\d{4}-\d{2}-\d{2}\.json$/.test(name)) continue
  for (const [slug, proof] of Object.entries(json(evidence + '/' + name))) {
    assert(!Object.hasOwn(proofs, slug), 'Duplicate reconstruction proof for ' + slug)
    proofs[slug] = proof
  }
}
const others = {
  ...json('server/automatedPreviewCatalog.json'),
  ...json('server/internalPreviewCatalog.json'),
  ...json('server/reconstructedPreviewCatalog.json'),
}
assert.deepEqual(Object.keys(catalog).sort(), Object.keys(proofs).sort())
const versions = new Set()
const hashes = /^[0-9a-f]{64}$/
for (const [slug, r] of Object.entries(catalog)) {
  const p = proofs[slug],
    v = r.publicationProof
  const source = sources.find((x) => x.slug === slug)
  assert.equal(source.title, r.title)
  assert.equal(source.canonicalUrl, r.canonicalUrl)
  assert.equal(sha(JSON.stringify([source.html, source.css, source.js ?? ''])), v.sourceSignature)
  assert(
    !others[slug] &&
      /^pen-[a-z0-9]{26}$/.test(slug) &&
      r.version === v.artifactSha256.slice(0, 20) &&
      !versions.has(r.version),
  )
  versions.add(r.version)
  assert(
    r.reconstruction.kind === 'authored' &&
      r.reconstruction.referenceStatus === 'not-verified' &&
      r.reconstruction.label === '재구성 예제' &&
      !isGenericExampleTitle(r.title) &&
      r.title.trim(),
  )
  assert(
    r.origins.length === 0 &&
      p.originalComparison === 'not-verified' &&
      p.visual === 'not-applicable',
  )
  assert(
    p.slug === slug &&
      p.canonicalUrl === r.canonicalUrl &&
      p.version === r.version &&
      p.sourceSignature === v.sourceSignature &&
      p.artifactSha256 === v.artifactSha256,
  )
  assert.equal(sha(JSON.stringify(p)), v.proofSha256)
  assert.equal(sha(JSON.stringify(v.files)), v.artifactSha256)
  assert.deepEqual(
    v.files.map((f) => f.path),
    r.files,
  )
  const dir = 'public/runtime/' + slug + '/' + r.version
  for (const f of v.files) {
    assert(
      ['/index.html', '/main.js', '/main.css', '/RECONSTRUCTION.json', '/LICENSE.txt'].includes(
        f.path,
      ),
    )
    const bytes = read(dir + f.path)
    assert(bytes.length === f.bytes && sha(bytes) === f.sha256)
  }
  const meta = json(dir + '/RECONSTRUCTION.json')
  assert(
    meta.title === r.title &&
      meta.decision === 'D-080' &&
      meta.sourceSignature === p.sourceSignature &&
      meta.sourceCanonicalUrl === r.canonicalUrl &&
      meta.sourceCodeCopied === false &&
      meta.originalFailure === r.failureCode,
  )
  assert.equal(
    sha(read('public/self-hosted-thumbnails/' + slug + '-' + r.version + '.png')),
    p.thumbnailSha256,
  )
  assert.deepEqual(
    p.checks.map((c) => [c.width, c.height, c.run]),
    [
      [1280, 800, 1],
      [390, 844, 1],
      [1280, 800, 2],
      [390, 844, 2],
    ],
  )
  for (const c of p.checks) {
    if (
      c.checkedSelector ||
      [
        cssirl,
        bramus,
        smashing,
        eveningCss,
        eveningSm,
        eveningDev,
        css23,
        motion23,
        sm23,
        css24,
        css25,
        css26,
        motion27,
        layout27,
        art27,
        motion28,
        layout28,
        art28,
        grid28,
        motion29,
        layout29,
        art29,
        motion30,
        layout30,
        art30,
        motion31,
        layout31,
        art31,
        motionJan01,
        layoutJan01,
        artJan01,
        motionJan02,
        layoutJan02,
        artJan02,
        motion25,
        motion24,
        sm24,
        dev24,
      ].some((list) => list.includes(source))
    ) {
      assert(
        source.expected?.selector &&
          c.action === 'click' &&
          c.checkedSelector === source.expected.selector &&
          c.pixels[1] > 80,
      )
    }
    assert(
      c.sandbox === 'allow-scripts' &&
        !c.errors.length &&
        c.overflow === false &&
        c.hashes.length >= 3 &&
        c.hashes.every((h) => hashes.test(h)) &&
        new Set(c.hashes).size >= 2 &&
        c.pixels.length === c.hashes.length - 1 &&
        Math.max(...c.pixels) > 80,
    )
  }
}
console.log('Verified reconstruction manifests:', versions.size)
if (process.argv[2] === '--publish') {
  const origin = 'https://kwak-motion-lab-production.kwak-motion-lab.workers.dev'
  const {
    GITHUB_SHA,
    GITHUB_REF,
    GITHUB_ACTIONS,
    INGESTION_API_URL,
    INGESTION_KEY_ID: keyId,
    INGESTION_HMAC_SECRET: secret,
  } = process.env
  assert(
    GITHUB_ACTIONS === 'true' &&
      GITHUB_REF === 'refs/heads/master' &&
      INGESTION_API_URL?.replace(/\/$/, '') === origin &&
      keyId &&
      secret,
  )
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), GITHUB_SHA)
  const results = []
  for (const [slug, r] of Object.entries(catalog)) {
    const { proofSha256, commit } = r.publicationProof
    assert(/^[0-9a-f]{40}$/.test(commit))
    execFileSync('git', ['merge-base', '--is-ancestor', commit, GITHUB_SHA])
    try {
      const { data } = await sendSignedJson(
        origin,
        '/api/v1/ingestion/self-hosting/publish',
        { reconstructionSlug: slug, version: r.version, proofSha256 },
        { keyId, secret },
      )
      const result = data.items[0]
      if (data.skipped) results.push({ slug, status: 'skipped' })
      else {
        assert(
          result.slug === slug &&
            (result.published ||
              (result.alreadyPublished && result.runtimeVerified && !result.idempotent)) &&
            result.version === r.version &&
            result.proofSha256 === proofSha256,
        )
        results.push({
          slug,
          status: result.published ? 'published' : 'replaced',
          version: r.version,
        })
      }
    } catch (e) {
      results.push({ slug, status: 'failed', code: e.code ?? 'REBUILD_FAILED' })
      if (e.status === 429 || e.status === 403 || e.status === 401 || !e.status || e.status >= 500)
        break
    }
  }
  console.log(
    JSON.stringify({
      mode: 'publish-reconstructions',
      deploymentCommit: GITHUB_SHA,
      results,
      replaced: results.filter((x) => x.status === 'replaced').length,
      published: results.filter((x) => x.status === 'published').length,
    }),
  )
  if (results.some((x) => x.status === 'failed')) process.exitCode = 1
}
