import path from 'node:path'
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises'
import { prepareLegacy74FixedFontStatic } from './prepare-legacy74-fixed-font-static.mjs'
import { URL } from 'node:url'
import { Buffer } from 'node:buffer'
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  resolveAdaptedStaticProfile,
  assertAdaptedStaticProof,
  auditAdaptedStaticArtifact,
  applyAdaptedStaticResourceEdits,
  assertAdaptedStaticHtml,
  assertAdaptedStaticRoundtrip,
  ADAPTED_STATIC_PROFILES,
  validateAdaptedStaticSnapshot,
} from './adapted-static-validation.mjs'
const state = (
  width,
  { content = 'Actual content', elementWidth = width - 40, x = 20, fontSize = '24px' } = {},
) => ({
  layout: {
    viewport: { width, height: 800 },
    visibleText: content,
    elements: [
      {
        selector: 'h1',
        text: content,
        fontFamily: 'Sora',
        fontSize,
        rect: { x, y: 20, width: elementWidth, height: 60 },
      },
    ],
  },
})
test('adapted static profiles require exact reviewed slug, canonical and original bytes', () => {
  const original = ADAPTED_STATIC_PROFILES[0]
  assert.equal(resolveAdaptedStaticProfile({ ...original })?.id, original.id)
  for (const field of ['slug', 'canonicalUrl', 'sourceSignature'])
    assert.equal(resolveAdaptedStaticProfile({ ...original, [field]: 'changed' }), null)
})
test('static gate rejects executable HTML and nested SVG event code', () => {
  assert.doesNotThrow(() =>
    assertAdaptedStaticHtml('<h1>Timeline</h1><svg><text>1994</text></svg>'),
  )
  for (const html of [
    '<script>document.body.textContent="fake"</script>',
    '<iframe></iframe>',
    '<div onclick="x()"></div>',
    '<svg><g onload="x()"></g></svg>',
    '<form></form>',
    '<a href="javascript:x()">x</a>',
  ])
    assert.throws(() => assertAdaptedStaticHtml(html), /ADAPTED_NONSTATIC_HTML/)
})
test('real content reflow and geometry restoration is required, not viewport counters', () => {
  assert.equal(assertAdaptedStaticRoundtrip([state(1280), state(390), state(1280)]), true)
  assert.throws(
    () =>
      assertAdaptedStaticRoundtrip([state(1280), state(390, { elementWidth: 1240 }), state(1280)]),
    /DID_NOT_REFLOW/,
  )
  assert.throws(
    () =>
      assertAdaptedStaticRoundtrip([
        state(1280),
        state(390, { content: 'Missing diagram' }),
        state(1280),
      ]),
    /CONTENT_CHANGED/,
  )
  assert.throws(
    () => assertAdaptedStaticRoundtrip([state(1280), state(390), state(1280, { x: 24 })]),
    /DID_NOT_RETURN/,
  )
})
test('unknown static claim is held before browser launch', async () => {
  const result = await validateAdaptedStaticSnapshot(
    { slug: 'unknown', version: 'a'.repeat(20) },
    {
      outputDirectory: new URL(
        '../.wrangler/adapted-static-tests/unknown',
        import.meta.url,
      ).pathname.replace(/^\/([A-Za-z]:)/, '$1'),
    },
  )
  assert.equal(result.status, 'held')
  assert.equal(result.code, 'ADAPTED_PROFILE_SOURCE_CHANGED')
  assert.equal(result.proof.complete, false)
  assert.equal(result.proof.originalComparison, 'not-verified')
  assert.equal(Object.hasOwn(result.proof, 'activityObserved'), false)
})

test('resource-only replay cannot conceal changed author text or outside URLs', () => {
  const before = Buffer.from('<link href="https://fonts.example/style.css"><h1>Author text</h1>'),
    start = before.toString().indexOf('href='),
    end = before.toString().indexOf('>')
  const policy = {
      offsetUnit: 'utf16-code-units',
      edits: [
        {
          start,
          end,
          replacement: 'href="/runtime/example/version/style.css"',
          reason: 'html-resource-attribute',
        },
      ],
    },
    urls = new Map([['https://fonts.example/style.css', '/runtime/example/version/style.css']])
  assert.equal(
    applyAdaptedStaticResourceEdits(before, policy, urls).toString(),
    '<link href="/runtime/example/version/style.css"><h1>Author text</h1>',
  )
  assert.throws(
    () =>
      applyAdaptedStaticResourceEdits(
        before,
        {
          ...policy,
          edits: [{ ...policy.edits[0], replacement: 'href="https://evil.invalid/style.css"' }],
        },
        urls,
      ),
    /NOT_RESOURCE/,
  )
  assert.throws(
    () =>
      applyAdaptedStaticResourceEdits(
        before,
        {
          ...policy,
          edits: [{ start: 45, end: 56, replacement: 'fake', reason: 'html-resource-attribute' }],
        },
        urls,
      ),
    /NOT_RESOURCE/,
  )
  const binary = Buffer.from([0, 255, 44])
  assert.deepEqual(
    applyAdaptedStaticResourceEdits(binary, { offsetUnit: 'utf16-code-units', edits: [] }, urls),
    binary,
  )
})

test(
  'two real licensed adaptations pass four fresh contexts and private PNG/hash audit; tampering stays held',
  { timeout: 60000 },
  async () => {
    const root = path.resolve(import.meta.dirname, '..'),
      tempBase = path.join(root, '.wrangler/adapted-static-tests')
    await mkdir(tempBase, { recursive: true })
    const stage = await mkdtemp(path.join(tempBase, 'actual-'))
    try {
      const { artifacts } = await prepareLegacy74FixedFontStatic({ root, stage })
      assert.equal(artifacts.length, 2)
      for (const artifact of artifacts) {
        const outputDirectory = path.join(stage, 'proofs', artifact.slug),
          result = await validateAdaptedStaticSnapshot(artifact, { outputDirectory })
        assert.equal(result.status, 'passed', JSON.stringify(result.proof.failure))
        assert.equal(result.proof.rows.length, 4)
        assert.equal(result.proof.rows.flatMap((r) => r.captures).length, 12)
        assert.equal(
          await assertAdaptedStaticProof(artifact, result.proof, { captureRoot: outputDirectory }),
          true,
        )
        const bad = JSON.parse(JSON.stringify(result.proof))
        bad.activityObserved = true
        await assert.rejects(
          () => assertAdaptedStaticProof(artifact, bad, { captureRoot: outputDirectory }),
          /CLAIM_INVALID/,
        )
        const wrongRow = JSON.parse(JSON.stringify(result.proof))
        wrongRow.rows[0].restart = 2
        await assert.rejects(
          () => assertAdaptedStaticProof(artifact, wrongRow, { captureRoot: outputDirectory }),
          /ROW_INVALID/,
        )
        const capture = result.proof.rows[0].captures[0],
          png = await readFile(capture.path)
        await writeFile(capture.path, Buffer.concat([png, Buffer.from('tamper')]))
        await assert.rejects(
          () => assertAdaptedStaticProof(artifact, result.proof, { captureRoot: outputDirectory }),
          /CAPTURE_CHANGED/,
        )
        await writeFile(capture.path, png)
        const htmlPath = path.join(artifact.directory, 'index.html'),
          html = await readFile(htmlPath)
        await writeFile(htmlPath, Buffer.concat([html, Buffer.from('tamper')]))
        await assert.rejects(() => auditAdaptedStaticArtifact(artifact), /FILE_HASH_CHANGED/)
        await writeFile(htmlPath, html)
      }
    } finally {
      await rm(stage, { recursive: true, force: true })
    }
  },
)
