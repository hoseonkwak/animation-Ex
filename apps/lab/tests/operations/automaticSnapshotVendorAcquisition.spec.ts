// @vitest-environment node
import { describe, it, expect, afterEach, vi } from 'vitest'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import {
  acquireAutomaticSnapshot,
  approvedAutomaticLocalAttributeOperation,
} from '../../scripts/automatic-snapshot-acquisition.mjs'
const sha = (b: string | Buffer) => createHash('sha256').update(b).digest('hex')
function archive(entries: Record<string, string>) {
  const parts: Buffer[] = []
  for (const [name, text] of Object.entries(entries)) {
    const bytes = Buffer.from(text),
      header = Buffer.alloc(512)
    header.write(name)
    header.write(bytes.length.toString(8).padStart(11, '0') + '\0', 124)
    parts.push(header, bytes, Buffer.alloc((512 - (bytes.length % 512)) % 512))
  }
  parts.push(Buffer.alloc(1024))
  return gzipSync(Buffer.concat(parts))
}
function packet(version = '1.0.0', license = 'Apache-2.0') {
  const pkg = {
      name: 'fixture-package',
      version,
      license,
      scripts: { postinstall: 'throw NEVER_EXECUTED' },
    },
    lic = 'Fixture author copyright. ' + license + ' license notice. '.repeat(12),
    tarball = archive({ 'package/package.json': JSON.stringify(pkg), 'package/LICENSE': lic }),
    archiveUrl = 'https://registry.npmjs.org/fixture-package/-/fixture-package-' + version + '.tgz',
    metadata = Buffer.from(
      JSON.stringify({
        ...pkg,
        dist: {
          tarball: archiveUrl,
          integrity: 'sha512-' + createHash('sha512').update(tarball).digest('base64'),
        },
      }),
    )
  const entry = 'export {default} from "/fixture-package@' + version + '/es2022/module.mjs";',
    module = 'export default class Fixture { value=123 }'
  return {
    metadata: {
      status: 200,
      url: 'https://registry.npmjs.org/fixture-package/' + version,
      data: metadata,
      sha256: sha(metadata),
    },
    archive: { status: 200, url: archiveUrl, data: tarball, sha256: sha(tarball) },
    license: { archivePath: 'package/LICENSE', sha256: sha(lic) },
    resources: [
      {
        status: 200,
        contentType: 'application/javascript',
        url: 'https://esm.sh/fixture-package@^' + version,
        data: Buffer.from(entry),
        sha256: sha(entry),
      },
      {
        status: 200,
        contentType: 'application/javascript',
        url: 'https://esm.sh/fixture-package@' + version + '/es2022/module.mjs',
        data: Buffer.from(module),
        sha256: sha(module),
      },
    ],
  }
}

const uuid = '01a187ae-e212-756d-8f6c-a76c594987bf',
  origin = 'https://' + uuid + '.codepenusercontent.com',
  target = {
    slug: 'vendor-fixture',
    canonicalUrl: 'https://codepen.io/editor/example/pen/' + uuid,
    creatorName: 'Fixture Author',
    licenseCode: 'MIT',
    candidateId: 'fixture-candidate',
    candidateVersion: 1,
  },
  directories: string[] = []
afterEach(async () => {
  for (const d of directories.splice(0)) {
    if (path.dirname(d) !== tmpdir() || !path.basename(d).startsWith('kwak-vendor-acquisition-'))
      throw Error('UNSAFE_CLEANUP')
    await rm(d, { recursive: true, force: true })
  }
})
const input =
  '<html><head><script type="importmap">{"imports":{"fixture-package":"https://esm.sh/fixture-package@^1.0.0"}}</script></head><body><script type="module">import Thing from "fixture-package"; console.log(Thing)</script></body></html>'
async function run(source = input, p = packet()) {
  const directory = await mkdtemp(path.join(tmpdir(), 'kwak-vendor-acquisition-'))
  directories.push(directory)
  const fetcher = vi.fn(async (url: string) => {
    expect(url).toBe(origin + '/index.html')
    return new Response(source, { headers: { 'content-type': 'text/html' } })
  })
  const result = await acquireAutomaticSnapshot(target, { directory, vendorPackages: [p], fetcher })
  return { result, fetcher, p, directory }
}
describe('exact offline vendorPackages acquisition 결합', () => {
  it('원본 Pen SHA와 third-party SHA를 구분하고 실제 CDN 원문/archive/LICENSE를별도로보관한다', async () => {
    const { result, fetcher, p } = await run()
    expect(result.status).toBe('acquired')
    if (result.status !== 'acquired') throw Error(result.code)
    const a = result.artifact,
      m = a.provenance
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(a.origins).toEqual([])
    expect(a.files).toHaveLength(6)
    expect(m.sourceFiles).toHaveLength(1)
    expect(m.sourceSignature).toBe(
      sha(JSON.stringify([{ path: '/index.html', sha256: sha(input) }])),
    )
    expect(m.thirdPartySources).toHaveLength(2)
    expect(m.thirdPartySignature).toBe(sha(JSON.stringify(m.thirdPartySources)))
    expect(
      m.thirdPartySources.every(
        (f: { path: string }) => !m.sourceFiles.some((s: { path: string }) => s.path === f.path),
      ),
    ).toBe(true)
    expect(m.thirdPartyPackages[0]).toMatchObject({
      name: 'fixture-package',
      version: '1.0.0',
      licenseCode: 'Apache-2.0',
    })
    for (const f of m.thirdPartySources) {
      const bytes = await readFile(path.join(m.sourceDirectory, 'third-party/files', f.path))
      expect(sha(bytes)).toBe(f.sha256)
      expect(m.fileTransforms.find((t: { path: string }) => t.path === f.path)).toMatchObject({
        sourceKind: 'third-party-vendored',
        sourceSha256: f.sha256,
      })
    }
    expect(
      sha(
        await readFile(
          path.join(m.sourceDirectory, 'third-party/packages/fixture-package-1.0.0/archive.tgz'),
        ),
      ),
    ).toBe(p.archive.sha256)
    expect(
      sha(await readFile(path.join(a.directory, 'vendor/licenses/fixture-package-1.0.0.txt'))),
    ).toBe(p.license.sha256)
    const runtime = await readFile(path.join(a.directory, 'index.html'), 'utf8')
    expect(runtime).not.toContain('type="importmap"')
    expect(runtime).toContain('/runtime/vendor-fixture/' + a.version + '/vendor/')
  })
  it('vendor 원문이 달라지면 원본 Pen 서명은 유지하면서 artifact 버전만 회전한다', async () => {
    const one = await run(),
      p = packet()
    p.resources[1]!.data = Buffer.from('export default class Fixture {value=456}')
    p.resources[1]!.sha256 = sha(p.resources[1]!.data)
    const two = await run(input, p)
    if (one.result.status !== 'acquired' || two.result.status !== 'acquired')
      throw Error('NOT_ACQUIRED')
    expect(one.result.artifact.sourceSignature).toBe(two.result.artifact.sourceSignature)
    expect(one.result.artifact.version).not.toBe(two.result.artifact.version)
    expect(one.result.artifact.provenance.thirdPartySignature).not.toBe(
      two.result.artifact.provenance.thirdPartySignature,
    )
  })
  it('반복 패키징은 위치가 달라도 같은 버전·artifact SHA를 만든다', async () => {
    const one = await run(),
      two = await run()
    if (one.result.status !== 'acquired' || two.result.status !== 'acquired')
      throw Error('NOT_ACQUIRED')
    expect(one.result.artifact.version).toBe(two.result.artifact.version)
    expect(one.result.artifact.artifactSha256).toBe(two.result.artifact.artifactSha256)
  })
  it('변조 vendor는 원본 네트워크 요청 전 거절한다', async () => {
    const p = packet()
    p.archive.sha256 = 'e'.repeat(64)
    const r = await run(input, p)
    expect(r.result).toMatchObject({ status: 'held', code: 'EXTERNAL_PACKAGE_BYTES_CHANGED' })
    expect(r.fetcher).not.toHaveBeenCalled()
  })
  it.each(['src', 'href', 'min-scale', 'unknown'])(
    'setAttribute(%s)는 vendor가있어도일반허용하지않는다',
    async (attr) => {
      const r = await run(
        '<script>document.body.setAttribute(' + JSON.stringify(attr) + ', location.hash)</script>',
      )
      expect(r.result).toMatchObject({ status: 'held', code: 'DYNAMIC_RESOURCE_NOT_SUPPORTED' })
    },
  )
  it('등록 source URL/AST 위치를 복사해도 원본 SHA가 다르면 min-scale 예외는 거절한다', () => {
    expect(
      approvedAutomaticLocalAttributeOperation({
        text: 'const minScaleAttr="min-scale";',
        sourceUrl:
          'https://019c824b-dc8e-715f-8263-4fbc4a7ca47d.codepenusercontent.com/pinch-zoom.d861f6a11d567fbc7ae8.js',
        node: { type: 'CallExpression', start: 3655, end: 3701 },
      }),
    ).toBe(false)
  })
})

function fontPacket() {
  const license = Buffer.from(
      'Fixture copyright. SIL OPEN FONT LICENSE Version 1.1 ' + 'license text '.repeat(15),
    ),
    css = Buffer.from(
      "@font-face{font-family:'Fixture Font';src:url(https://fonts.gstatic.com/s/fixture/v1/a.woff2) format('woff2')}",
    ),
    font = Buffer.concat([Buffer.from('wOF2'), Buffer.alloc(40)])
  return {
    browserUserAgent: 'Mozilla/5.0 Chrome/143.0.0.0 Safari/537.36',
    licenses: [
      {
        family: 'Fixture Font',
        url: 'https://raw.githubusercontent.com/google/fonts/main/ofl/fixturefont/OFL.txt',
        data: license,
        sha256: sha(license),
        status: 200,
      },
    ],
    resources: [
      {
        url: 'https://fonts.googleapis.com/css2?family=Fixture+Font',
        data: css,
        sha256: sha(css),
        status: 200,
        contentType: 'text/css; charset=utf-8',
      },
      {
        url: 'https://fonts.gstatic.com/s/fixture/v1/a.woff2',
        data: font,
        sha256: sha(font),
        status: 200,
        contentType: 'font/woff2',
      },
    ],
  }
}

describe('목록 packet으로만 공급하는 단일 OFL vendorFonts', () => {
  it('정확한 CSS/font/OFL와 UA를별도보관하고 원본MIT·서명을유지한다', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'kwak-vendor-acquisition-'))
    directories.push(directory)
    const p = fontPacket(),
      source =
        '<html><head><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fixture+Font"></head><body>Original author content</body></html>',
      fetcher = vi.fn(
        async () => new Response(source, { headers: { 'content-type': 'text/html' } }),
      ),
      r = await acquireAutomaticSnapshot(target, { directory, vendorFonts: [p], fetcher })
    expect(r.status).toBe('acquired')
    if (r.status !== 'acquired') throw Error(r.code)
    const m = r.artifact.provenance,
      font = m.thirdPartyPackages[0]
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(r.artifact.origins).toEqual([])
    expect(m.licenseCode).toBe('MIT')
    expect(m.sourceFiles).toHaveLength(1)
    expect(font).toMatchObject({
      kind: 'google-fonts',
      licenseCode: 'OFL-1.1',
      fontPacketSha256: sha(JSON.stringify(p)),
    })
    expect(font.stylesheetRecords[0].browserUserAgent).toBe(p.browserUserAgent)
    expect(m.thirdPartySources.map((f: { format: string }) => f.format).sort()).toEqual([
      'font',
      'stylesheet',
    ])
    const base = path.join(
      m.sourceDirectory,
      'third-party/packages',
      font.name + '-' + font.version,
    )
    expect(sha(await readFile(path.join(base, 'font-packet.json')))).toBe(font.fontPacketSha256)
    expect(sha(await readFile(path.join(base, 'LICENSE.txt')))).toBe(p.licenses[0]!.sha256)
    const out = await readFile(path.join(r.artifact.directory, 'index.html'), 'utf8')
    expect(out).not.toContain('rel="preconnect"')
    expect(out).toContain('Original author content')
    expect(
      m.fileTransforms
        .find((f: { path: string }) => f.path === '/index.html')
        .edits.some((e: { reason: string }) => e.reason === 'html-external-resource-hint-remove'),
    ).toBe(true)
  })
  it('font packet이없거나변조되면 외부CSS를자동다운로드하지않는다', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'kwak-vendor-acquisition-'))
    directories.push(directory)
    const source =
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fixture+Font">',
      fetcher = vi.fn(
        async () => new Response(source, { headers: { 'content-type': 'text/html' } }),
      ),
      r = await acquireAutomaticSnapshot(target, { directory, fetcher })
    expect(r).toMatchObject({ status: 'held', code: 'EXTERNAL_RESOURCE_NOT_BUNDLED' })
    expect(fetcher).toHaveBeenCalledTimes(1)
    const p = fontPacket()
    p.licenses[0]!.sha256 = 'e'.repeat(64)
    const bad = await acquireAutomaticSnapshot(target, { directory, vendorFonts: [p], fetcher })
    expect(bad).toMatchObject({ status: 'held', code: 'EXTERNAL_FONT_LICENSE_INVALID' })
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
})
