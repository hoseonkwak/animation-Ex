import { Buffer } from 'node:buffer'
import { URL } from 'node:url'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizeAutomaticReferenceHtml } from './automatic-snapshot-validation.mjs'

const executionUrl = 'https://01a0c610-159f-78a4-b40c-1fb18b9d1198.codepen.dev/'
const origin = new URL(executionUrl).origin
const sdkUrl = `https://helper.codepen.dev/cpe/helper/${'a'.repeat(30)}/index.js`
const sdk = `<script id="codepen-helper" src="${sdkUrl}"></script>`
const envelope = [
  sdk,
  '<meta property="og:description" content="Official preview">',
  `<meta property="og:image" content="${origin}/.codepen/screenshots/${'b'.repeat(64)}/1280.jpg">`,
  '<meta name="twitter:card" content="summary_large_image">',
  '<link rel="icon" href="https://public.codepenassets.com/favicon/favicon.ico">',
].join('\n')
const raw =
  '<!doctype html><html><head>\n<title>원문 🧪</title><style>p{color:red}</style></head><body><p>예제 e\u0301</p><script>const author = "unchanged";</script></body></html>'
const bytes = (text) => Buffer.from(text, 'utf8')
const sha = (value) => createHash('sha256').update(value).digest('hex')
const insert = (html, extra) => html.replace('<head>', '<head>' + extra)
const normalize = (actual, source = raw) =>
  normalizeAutomaticReferenceHtml(bytes(source), bytes(actual), executionUrl)
const rejects = (actual, source = raw) =>
  assert.throws(() => normalize(actual, source), { code: 'SNAPSHOT_REFERENCE_BYTES_CHANGED' })

// These tests use byte fixtures only: no browser, HTTP listener, fetch or source execution.
test('identical raw HTML requires no SDK normalization', () => {
  assert.equal(normalize(raw), null)
})
test('one official iframe SDK node preserves the exact raw SHA and author bytes', () => {
  const actual = insert(raw, sdk)
  const result = normalize(actual)
  assert.equal(result.policy, 'official-codepen-iframe-head-envelope-v1')
  assert.equal(result.exactAuthorBytes, true)
  assert.equal(result.normalizedRawSha256, sha(bytes(raw)))
  assert.equal(result.normalizedActualSha256, sha(bytes(raw)))
  assert.equal(result.actualSha256, sha(bytes(actual)))
  assert.deepEqual(
    result.removedNodes.map((node) => node.kind),
    ['codepen-helper'],
  )
  assert.equal(result.removedNodes[0].sha256, sha(bytes(sdk)))
  assert.equal(result.removedNodes[0].bytes, bytes(sdk).length)
})
test('exact five-node standalone envelope normalizes without changing author HTML', () => {
  const result = normalize(insert(raw, envelope))
  assert.equal(result.policy, 'official-codepen-head-envelope-v1')
  assert.equal(result.removedNodes.length, 5)
  assert.equal(result.normalizedActualSha256, sha(bytes(raw)))
})
test('author body mutation cannot hide behind a valid SDK', () => {
  rejects(insert(raw.replace('예제', '변조'), sdk))
})
test('author inline script mutation cannot hide behind five official nodes', () => {
  rejects(insert(raw.replace('unchanged', 'changed'), envelope))
})
test('unknown head nodes are not platform envelope', () => {
  rejects(insert(raw, sdk + '<meta name="unknown" content="anything">'))
})
test('lookalike SDK host is rejected', () => {
  rejects(insert(raw, sdk.replace('helper.codepen.dev/', 'helper.codepen.dev.evil.invalid/')))
})
test('SDK URL query, fragment and wrong fingerprint are rejected', () => {
  for (const url of [
    sdkUrl + '?x=1',
    sdkUrl + '#x',
    sdkUrl.replace('a'.repeat(30), 'a'.repeat(29)),
  ])
    rejects(insert(raw, sdk.replace(sdkUrl, url)))
})
test('two otherwise valid nodes are not a supported envelope', () => {
  rejects(insert(raw, sdk + '<meta property="og:description" content="Official preview">'))
  rejects(insert(raw, sdk + sdk))
})
test('SDK attributes and executable child text cannot be added', () => {
  rejects(insert(raw, sdk.replace('src=', 'async src=')))
  rejects(insert(raw, sdk.replace('</script>', 'alert(1)</script>')))
})
test('standalone screenshot must belong to the exact execution origin', () => {
  rejects(insert(raw, envelope.replace(origin, 'https://different.codepen.dev')))
})
test('same SDK in body or after author head content is not an accepted prefix', () => {
  rejects(raw.replace('<body>', '<body>' + sdk))
  rejects(raw.replace('</title>', '</title>' + sdk))
})
test('Unicode UTF16 offsets and UTF8 SHA preserve all author code points', () => {
  const unicodeRaw = raw
    .replace('<head>', '<head>\n\t')
    .replace('<html>', '<html data-name="🧪한글">')
  const actual = insert(unicodeRaw, sdk)
  const result = normalize(actual, unicodeRaw)
  assert.equal(result.insertion.offsetUnit, 'utf16-code-units')
  assert.equal(result.insertion.bytes, bytes(sdk).length)
  assert.equal(result.normalizedRawSha256, sha(bytes(unicodeRaw)))
  assert.equal(
    actual.slice(0, result.insertion.start) + actual.slice(result.insertion.end),
    unicodeRaw,
  )
})
test('canonically similar Unicode author text is still a byte mutation', () => {
  rejects(insert(raw.replace('e\u0301', '\u00e9'), sdk))
})
test('invalid UTF8 source or actual bytes fail rather than replacement-normalize', () => {
  const invalid = Buffer.concat([bytes(raw.slice(0, -7)), Buffer.from([0xff]), bytes('</html>')])
  assert.throws(
    () => normalizeAutomaticReferenceHtml(invalid, bytes(insert(raw, sdk)), executionUrl),
    {
      code: 'SNAPSHOT_REFERENCE_BYTES_CHANGED',
    },
  )
  assert.throws(
    () =>
      normalizeAutomaticReferenceHtml(
        bytes(raw),
        Buffer.concat([bytes(insert(raw, sdk)), Buffer.from([0xff])]),
        executionUrl,
      ),
    {
      code: 'SNAPSHOT_REFERENCE_BYTES_CHANGED',
    },
  )
})
