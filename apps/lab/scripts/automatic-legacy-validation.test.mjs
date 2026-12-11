import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { Buffer } from 'node:buffer'
import { acquireAutomaticSnapshot } from './automatic-snapshot-acquisition.mjs'
import { validateAutomaticSnapshot } from './automatic-snapshot-validation.mjs'
import { assertAutomaticProof } from './automatic-self-hosting.mjs'
const sha = (b) => createHash('sha256').update(b).digest('hex')
async function fixture() {
  const directory = await mkdtemp(path.join(tmpdir(), 'kwak-legacy-native-')),
    canonical = 'https://codepen.io/author/pen/AbCdEf',
    source = `<!doctype html><html><head><link rel="canonical" href="${canonical}"><style>html,body{margin:0;background:white}.box{width:120px;height:120px;background:#3455ff;margin:30px;animation:move 1.7s infinite alternate linear}@keyframes move{to{transform:translateX(65px) rotate(15deg)}}</style></head><body><div class="box"></div></body></html>`,
    wrapper = `<!doctype html><html><head><style>html,body{margin:0;overflow:hidden}iframe{width:100vw;height:100vh;display:block;border:0}</style></head><body><iframe class="result-iframe" srcdoc="${source.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}"></iframe></body></html>`,
    target = {
      slug: 'legacy-native',
      candidateId: 'legacy-native',
      candidateVersion: 1,
      creatorName: 'author',
      licenseCode: 'MIT',
      canonicalUrl: canonical,
    }
  const acquired = await acquireAutomaticSnapshot(target, {
    directory,
    fetcher: async () =>
      new globalThis.Response(wrapper, { headers: { 'content-type': 'text/html' } }),
    blockedOrigins: new Set(),
  })
  assert.equal(acquired.status, 'acquired', JSON.stringify(acquired))
  let response = wrapper,
    status = 200,
    calls = 0
  const server = createServer((q, r) => {
    calls++
    r.writeHead(status, { 'Content-Type': 'text/html' })
    r.end(response)
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const url = 'http://127.0.0.1:' + server.address().port + '/reference/index.html',
    a = acquired.artifact
  // Only the test's explicit loopback allowlist can use this real local original server.
  a.referenceUrl = url
  a.provenance.referenceUrl = url
  for (const f of a.provenance.sourceFiles) {
    f.url = url
    f.requestedUrl = url
  }
  const manifestFile = path.join(a.directory, 'SOURCE_MANIFEST.json'),
    manifest = JSON.parse(await readFile(manifestFile, 'utf8'))
  manifest.referenceUrl = url
  manifest.sourceFiles = a.provenance.sourceFiles
  const bytes = Buffer.from(JSON.stringify(manifest, null, 2) + '\n')
  await writeFile(manifestFile, bytes)
  const mf = a.files.find((f) => f.path === '/SOURCE_MANIFEST.json')
  mf.bytes = bytes.length
  mf.sha256 = sha(bytes)
  a.artifactSha256 = sha(JSON.stringify(a.files))
  return {
    a,
    target,
    options: {
      outputDirectory: path.join(directory, 'proof'),
      timeoutMs: 50000,
      captureTimesMs: [150, 450, 750],
      blockedReferenceOrigins: new Set(),
      referenceAllowed: (u) => u.href === url,
    },
    setResponse: (html) => {
      response = html
    },
    setStatus: (s) => {
      status = s
    },
    calls: () => calls,
    source,
    wrapper,
    cleanup: async () => {
      server.closeAllConnections()
      await new Promise((r) => server.close(r))
      assert.equal(path.dirname(directory), path.resolve(tmpdir()))
      assert.ok(path.basename(directory).startsWith('kwak-legacy-native-'))
      await rm(directory, { recursive: true, force: true })
    },
  }
}
test('legacy real srcdoc frame and opaque local runtime pass PC/mobile twice and publication proof', async () => {
  const f = await fixture()
  try {
    const r = await validateAutomaticSnapshot(f.a, f.options)
    assert.equal(r.status, 'passed', JSON.stringify(r.proof))
    assert.equal(r.proof.rows.length, 4)
    assert.equal(f.calls(), 5) // one source preflight + four fresh original contexts
    assert.equal(assertAutomaticProof(f.a, r.proof, f.target), true)
    const tampered = globalThis.structuredClone(r.proof)
    tampered.rows[0].reference.legacyFrameSha256 = 'a'.repeat(64)
    assert.throws(() => assertAutomaticProof(f.a, tampered, f.target), {
      code: 'REFERENCE_RESPONSE_HASH_BINDINGS_REQUIRED',
    })
    for (const row of r.proof.rows) {
      assert.equal(row.reference.referenceMode, 'official-legacy-result-srcdoc')
      assert.equal(row.local.opaqueSandbox, true)
      assert.ok(row.comparisons.every((c) => c.fraction <= 0.05))
    }
  } finally {
    await f.cleanup()
  }
})
test('legacy changed author bytes are held before browser comparison', async () => {
  const f = await fixture()
  try {
    f.setResponse(f.wrapper.replace('background:#3455ff', 'background:#ff0000'))
    const r = await validateAutomaticSnapshot(f.a, f.options)
    assert.equal(r.status, 'held')
    assert.equal(r.code, 'SNAPSHOT_REFERENCE_BYTES_CHANGED')
    assert.equal(r.proof.rows.length, 0)
  } finally {
    await f.cleanup()
  }
})
test('legacy original access denial is sticky and never replaced by the saved local source', async () => {
  const f = await fixture()
  try {
    f.setStatus(403)
    const first = await validateAutomaticSnapshot(f.a, f.options)
    assert.equal(first.code, 'SNAPSHOT_REFERENCE_ACCESS_DENIED_403')
    const second = await validateAutomaticSnapshot(f.a, f.options)
    assert.equal(second.code, 'SNAPSHOT_REFERENCE_ORIGIN_BLOCKED')
    assert.equal(f.calls(), 1)
  } finally {
    await f.cleanup()
  }
})
