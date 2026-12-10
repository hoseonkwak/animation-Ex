import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { prepareLegacy74FixedFontStatic } from './prepare-legacy74-fixed-font-static.mjs'

const content = 'content/legacy74-adapted-static'
const appRoot = path.resolve(import.meta.dirname, '..')
async function fixture(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'motion-fixed-static-test-'))
  const root = path.join(directory, 'lab')
  await fs.cp(path.join(appRoot, content), path.join(root, content), { recursive: true })
  t.after(async () => {
    if (
      path.dirname(directory) !== os.tmpdir() ||
      !path.basename(directory).startsWith('motion-fixed-static-test-')
    )
      throw Error('UNEXPECTED_TEST_CLEANUP_PATH')
    await fs.rm(directory, { recursive: true, force: true })
  })
  return { root, directory, stage: path.join(directory, 'stage') }
}

test('D088 source bytes produce deterministic static packages and full licensed inventories', async (t) => {
  const { root, stage, directory } = await fixture(t)
  const first = await prepareLegacy74FixedFontStatic({ root, stage })
  const second = await prepareLegacy74FixedFontStatic({
    root,
    stage: path.join(directory, 'second'),
  })
  assert.equal(first.artifacts.length, 2)
  assert.deepEqual(
    first.artifacts.map((a) => a.artifactSha256),
    second.artifacts.map((a) => a.artifactSha256),
  )
  for (const artifact of first.artifacts) {
    assert.equal(artifact.sourceManifest.kind, 'adapted-original')
    assert.equal(artifact.sourceManifest.originalComparison, 'not-verified')
    assert.equal(artifact.sourceManifest.sourceCodeCopied, true)
    assert.equal(artifact.sourceManifest.displayKind, 'static')
    assert.ok(artifact.files.length <= 40)
    const files = artifact.files
      .slice()
      .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    assert.equal(
      createHash('sha256').update(JSON.stringify(files)).digest('hex'),
      artifact.artifactSha256,
    )
    const license = await fs.readFile(path.join(artifact.directory, 'LICENSE.txt'), 'utf8')
    assert.match(license, /Permission is hereby granted/)
    assert.match(license, /chriscoyier/)
    assert.match(license, /OFL-1.1/)
    const html = await fs.readFile(path.join(artifact.directory, 'index.html'), 'utf8')
    assert.doesNotMatch(html, /@import\s+url\(["']?https:\/\/fonts\.googleapis\.com/)
    if (artifact.slug === 'pen-01m9csqxknpbxktf9hxhrn443e') {
      const transform = artifact.sourceManifest.fileTransforms.find(
        (file) => file.path === '/index.html',
      )
      assert.ok(
        transform.edits.some(
          (edit) => edit.reason === 'css-resource-url' && edit.replacement.includes('/vendor/'),
        ),
      )
    }
    assert.doesNotMatch(
      JSON.stringify(artifact.sourceManifest),
      /leaseToken|candidateId|candidateVersion|\.wrangler|[A-Z]:\\/,
    )
    for (const file of artifact.files) {
      const bytes = await fs.readFile(path.join(artifact.directory, file.path))
      assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256)
      assert.equal(bytes.length, file.bytes)
    }
  }
})

test('D088 refuses a changed original source rather than packaging altered content', async (t) => {
  const { root, stage } = await fixture(t)
  const file = path.join(root, content, 'pen-01m9csqxknpbxktf9hxhrn443e/source/index.html')
  await fs.appendFile(file, '<p>unexpected content</p>')
  await assert.rejects(prepareLegacy74FixedFontStatic({ root, stage }), /SOURCE_BYTES_CHANGED/)
})

test('D088 refuses changed policy/version bindings before packaging', async (t) => {
  const { root, stage } = await fixture(t)
  const file = path.join(root, content, 'pen-01m9csqxknpbxktf9hxhrn443e/PLAN.json')
  const plan = JSON.parse(await fs.readFile(file, 'utf8'))
  plan.policySha256 = '0'.repeat(64)
  await fs.writeFile(file, JSON.stringify(plan))
  await assert.rejects(
    prepareLegacy74FixedFontStatic({ root, stage }),
    /FIXED_STATIC_POLICY_OR_VERSION_CHANGED/,
  )
})
