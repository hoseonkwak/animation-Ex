// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { mkdtemp, readFile, writeFile, cp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  prepareAutomaticExternalResources,
  inspectAutomaticExternalResources,
  verifyAutomaticExternalPackage,
  verifyAutomaticExternalFonts,
  loadApprovedAutomaticVendorPackets,
  automaticExternalResourceEdits,
} from '../../scripts/automatic-external-resources.mjs'
const sha = (b: string | Buffer) => createHash('sha256').update(b).digest('hex'),
  origin = 'https://fixture.codepenusercontent.com'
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
function sources() {
  return [
    {
      path: '/index.html',
      url: origin + '/index.html',
      data: Buffer.from(
        '<html><head><script type="importmap">{"imports":{"fixture-package":"https://esm.sh/fixture-package@^1.0.0","unused":"https://unrequested.invalid/x.js"}}</script></head><body><a href="https://unrequested.invalid/page">link</a><script type="module">import Thing from "fixture-package"; console.log(Thing)</script></body></html>',
      ),
    },
  ]
}
describe('원본과 별도 라이선스가 결합된 외부 module 오프라인 계획', () => {
  it('선언된 실제 CDN 그래프만 원본bytes로 보존하고 bare import를 정확한 경로로 바꾼다', async () => {
    const input = sources(),
      before = Buffer.from(input[0]!.data),
      p = packet(),
      result = await prepareAutomaticExternalResources({
        sourceFiles: input,
        sourceOrigin: origin,
        packages: [p],
      })
    expect(result.status).toBe('planned')
    expect(result.origins).toEqual([])
    expect(result.vendorFiles).toHaveLength(2)
    expect(result.licenses[0].data.toString()).toContain('Apache-2.0')
    expect(result.references).toHaveLength(2)
    expect(input[0]!.data.equals(before)).toBe(true)
    expect(result.vendorFiles[1].sha256).toBe(p.resources[1]!.sha256)
    expect(JSON.stringify(result.missing)).not.toContain('unrequested')
    expect(result.packages[0]).toMatchObject({
      name: 'fixture-package',
      version: '1.0.0',
      licenseCode: 'Apache-2.0',
    })
    const edits = automaticExternalResourceEdits(result, '/runtime/fixture/' + 'a'.repeat(20))
    expect(
      edits.some((e: { replacement: string }) =>
        e.replacement.includes('/vendor/fixture-package-1.0.0/'),
      ),
    ).toBe(true)
    expect(
      edits.find((e: { reason: string }) => e.reason === 'external-import-map-resolved')
        .replacement,
    ).toBe('')
  })
  it('未확보 외부 리소스와 미완료 module graph를 성공으로 바꾸지 않는다', async () => {
    const p = packet()
    p.resources.pop()
    const result = await prepareAutomaticExternalResources({
      sourceFiles: sources(),
      sourceOrigin: origin,
      packages: [p],
    })
    expect(result.status).toBe('held')
    expect(result.missing).toHaveLength(1)
  })
  it('로컬 source graph가 빠져 있어도 완성된 계획으로 표시하지 않는다', async () => {
    const source = [
        {
          path: '/index.html',
          url: origin + '/index.html',
          data: Buffer.from('<script src="/missing.js"></script>'),
        },
      ],
      r = await prepareAutomaticExternalResources({ sourceFiles: source, sourceOrigin: origin })
    expect(r.status).toBe('held')
    expect(r.missingLocal).toHaveLength(1)
  })
  it('알 수 없는 bare specifier는 명시적 보류로 남긴다', async () => {
    const f = [
        {
          path: '/main.js',
          url: origin + '/main.js',
          data: Buffer.from('import x from "not-configured";'),
        },
      ],
      r = await prepareAutomaticExternalResources({ sourceFiles: f, sourceOrigin: origin })
    expect(r.status).toBe('held')
    expect(r.unresolvedBare[0].specifier).toBe('not-configured')
  })
  it.each(['resource', 'archive', 'license', 'version', 'origin'] as const)(
    '%s 변조 또는 버전 바꿔치기를 거절한다',
    (kind) => {
      const p = packet()
      if (kind === 'resource') p.resources[0]!.data = Buffer.from('different')
      if (kind === 'archive') p.archive.data = Buffer.from('different')
      if (kind === 'license') p.license.sha256 = 'f'.repeat(64)
      if (kind === 'version') p.resources[0]!.url = 'https://esm.sh/fixture-package@2.0.0'
      if (kind === 'origin') p.resources[0]!.url = 'https://evil.invalid/fixture-package@1.0.0'
      expect(() => verifyAutomaticExternalPackage(p)).toThrow(/EXTERNAL_/)
    },
  )
  it('원본버전과 맞아도 비상업 라이선스를 허용하지 않는다', () =>
    expect(() => verifyAutomaticExternalPackage(packet('1.0.0', 'CC-BY-NC-4.0'))).toThrow(
      'LICENSE_UNSUPPORTED',
    ))
  it('scope importmap 및 계산 import를 우회하지 않는다', () => {
    const f = sources()
    f[0]!.data = Buffer.from(
      '<script type="importmap">{"imports":{},"scopes":{"/x/":{"a":"b"}}}</script>',
    )
    expect(() => inspectAutomaticExternalResources(f, { sourceOrigin: origin })).toThrow(
      'SCOPES_UNSUPPORTED',
    )
    expect(() =>
      inspectAutomaticExternalResources(
        [
          {
            path: '/main.js',
            url: origin + '/main.js',
            data: Buffer.from('import(location.hash)'),
          },
        ],
        { sourceOrigin: origin },
      ),
    ).toThrow('DYNAMIC_IMPORT_UNCERTAIN')
  })
  it('sourceSignature는 대소문자와 문장부호의 ASCII순서를 사용한다', () => {
    const f = ['/a.js', '/A.js', '/_.js'].map((path) => ({
        path,
        url: origin + path,
        data: Buffer.from('export {}'),
      })),
      r = inspectAutomaticExternalResources(f, { sourceOrigin: origin })
    expect(r.sourceSignature).toBe(
      sha(
        JSON.stringify(
          [...f]
            .sort((a, b) => (a.path < b.path ? -1 : 1))
            .map((f) => ({ path: f.path, sha256: sha(f.data) })),
        ),
      ),
    )
  })
})

describe('외부 응답과 공식 archive 실패 추적', () => {
  it('호출자가archive SHA를갱신해도 npm integrity는 우회하지 않는다', () => {
    const p = packet()
    p.archive.data = Buffer.from(p.archive.data)
    p.archive.data[9] = p.archive.data[9]! ^ 1
    p.archive.sha256 = sha(p.archive.data)
    expect(() => verifyAutomaticExternalPackage(p)).toThrow('INTEGRITY_CHANGED')
  })
  it('403/429 응답 바이트를정상 library로포장하지 않는다', () => {
    const p = packet()
    p.resources[0]!.status = 403
    expect(() => verifyAutomaticExternalPackage(p)).toThrow('RESPONSE_INVALID')
  })
  it('실제선언에서도달하지않는추가패키지는출력하지않는다', async () => {
    await expect(
      prepareAutomaticExternalResources({
        sourceFiles: [
          {
            path: '/index.html',
            url: origin + '/index.html',
            data: Buffer.from('<body>No dependency</body>'),
          },
        ],
        sourceOrigin: origin,
        packages: [packet()],
      }),
    ).rejects.toThrow('UNUSED_VENDOR_RESOURCE')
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
describe('JS 허용표와 분리한 OFL 폰트 패킷', () => {
  it('공식family OFL·CSS UA·font 원문SHA로 전체선언graph를 결합한다', async () => {
    const f = fontPacket(),
      r = await prepareAutomaticExternalResources({
        sourceFiles: [
          {
            path: '/index.html',
            url: origin + '/index.html',
            data: Buffer.from(
              '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fixture+Font">',
            ),
          },
        ],
        sourceOrigin: origin,
        fonts: [f],
      })
    expect(r.status).toBe('planned')
    expect(r.vendorFiles).toHaveLength(2)
    expect(r.packages[0].licenseCode).toBe('OFL-1.1')
    expect(r.packages[0].stylesheetRecords[0].browserUserAgent).toBe(f.browserUserAgent)
    expect(r.licenses[0].data.equals(f.licenses[0]!.data)).toBe(true)
  })
  it.each(['family', 'license', 'font', 'ua'] as const)('font %s mismatch를보류한다', (kind) => {
    const f = fontPacket()
    if (kind === 'family') f.licenses[0]!.family = 'Other Font'
    if (kind === 'license') f.licenses[0]!.sha256 = 'f'.repeat(64)
    if (kind === 'font') {
      f.resources[1]!.data = Buffer.from('not font')
      f.resources[1]!.sha256 = sha(f.resources[1]!.data)
    }
    if (kind === 'ua') f.browserUserAgent = 'node'
    expect(() => verifyAutomaticExternalFonts(f)).toThrow(/EXTERNAL_FONT_/)
  })
})

const publicVendorDirectory = fileURLToPath(
  new URL('../../content/automatic-vendors/', import.meta.url),
)
async function registryFixture() {
  const directory = await mkdtemp(path.join(tmpdir(), 'kwak-vendor-registry-'))
  await cp(publicVendorDirectory, directory, { recursive: true })
  const registry = JSON.parse(await readFile(path.join(directory, 'registry.json'), 'utf8'))
  return {
    directory,
    registry,
    async write() {
      await writeFile(path.join(directory, 'registry.json'), JSON.stringify(registry))
    },
    async updateDescriptor(descriptor: unknown) {
      const packetPath = path.join(
          directory,
          registry.entries[0].packets[0].directory,
          'packet.json',
        ),
        bytes = JSON.stringify(descriptor)
      await writeFile(packetPath, bytes)
      registry.entries[0].packets[0].descriptorSha256 = sha(bytes)
      await this.write()
    },
    async cleanup() {
      if (
        path.dirname(directory) !== tmpdir() ||
        !path.basename(directory).startsWith('kwak-vendor-registry-')
      )
        throw Error('UNSAFE_CLEANUP')
      await rm(directory, { recursive: true, force: true })
    },
  }
}
describe('Git 고정 canonical·원본 SHA·라이선스 registry', () => {
  it('실제 등록된 패킷을 복원하며 npm계정필드는공개하지않는다', async () => {
    const registry = JSON.parse(
      await readFile(path.join(publicVendorDirectory, 'registry.json'), 'utf8'),
    )
    for (const entry of registry.entries) {
      const result = await loadApprovedAutomaticVendorPackets({
        canonicalUrl: entry.canonicalUrl,
        entrySha256: entry.entrySha256,
      })
      expect(result.binding.sourceSignature).toBe(entry.sourceSignature)
      expect(result.binding.registrySha256).toMatch(/^[a-f0-9]{64}$/)
      if (result.vendorPackages.length) {
        const m = result.vendorPackages[0].metadata
        expect(Object.keys(JSON.parse(m.data))).toEqual(['name', 'version', 'license', 'dist'])
        expect(m.projection.policy).toBe('npm-registry-identity-projection-v1')
        expect(m.projection.originalResponseSha256).not.toBe(m.sha256)
        expect(m.data.toString()).not.toMatch(/maintainers|_npmUser|email/)
      } else
        expect(result.vendorFonts[0].licenses[0].family).toBe(
          entry.canonicalUrl.endsWith('01a0491c-a395-70aa-94d1-3470ca6318fa') ? 'Roboto' : 'Sora',
        )
    }
  })
  it('등록되지않은canonical은패킷없음으로반환한다', async () =>
    expect(
      await loadApprovedAutomaticVendorPackets({
        canonicalUrl: 'https://codepen.io/editor/other/pen/01a187ae-e212-756d-8f6c-a76c594987bf',
        entrySha256: 'a'.repeat(64),
      }),
    ).toBeNull())
  it('등록canonical이어도 index원문SHA가다르면거절한다', async () => {
    const f = await registryFixture()
    try {
      await expect(
        loadApprovedAutomaticVendorPackets({
          directory: f.directory,
          canonicalUrl: f.registry.entries[0].canonicalUrl,
          entrySha256: 'f'.repeat(64),
        }),
      ).rejects.toThrow('ENTRY_SOURCE_CHANGED')
    } finally {
      await f.cleanup()
    }
  })
  it.each(['descriptor', 'resource', 'path', 'account-metadata'] as const)(
    '공개 registry %s 변조를 거절한다',
    async (kind) => {
      const f = await registryFixture()
      try {
        const entry = f.registry.entries[0],
          folder = path.join(f.directory, entry.packets[0].directory),
          packet = JSON.parse(await readFile(path.join(folder, 'packet.json'), 'utf8'))
        if (kind === 'descriptor') await writeFile(path.join(folder, 'packet.json'), '{}')
        if (kind === 'resource')
          await writeFile(path.join(folder, packet.resources[0].path), 'tampered')
        if (kind === 'path') {
          packet.resources[0].path = '../outside.mjs'
          await f.updateDescriptor(packet)
        }
        if (kind === 'account-metadata') {
          const file = path.join(folder, packet.metadata.path),
            metadata = JSON.parse(await readFile(file, 'utf8'))
          metadata._npmUser = { name: 'excluded-account' }
          const bytes = JSON.stringify(metadata)
          await writeFile(file, bytes)
          packet.metadata.sha256 = sha(bytes)
          packet.metadata.bytes = Buffer.byteLength(bytes)
          await f.updateDescriptor(packet)
        }
        await expect(
          loadApprovedAutomaticVendorPackets({
            directory: f.directory,
            canonicalUrl: entry.canonicalUrl,
            entrySha256: entry.entrySha256,
          }),
        ).rejects.toThrow(/EXTERNAL_(?:REGISTRY_|METADATA_PROJECTION_INVALID)/)
      } finally {
        await f.cleanup()
      }
    },
  )
  it('registry directory 이동과 중복canonical을거절한다', async () => {
    const f = await registryFixture()
    try {
      const entry = f.registry.entries[0]
      entry.packets[0].directory = '../outside'
      await f.write()
      await expect(
        loadApprovedAutomaticVendorPackets({
          directory: f.directory,
          canonicalUrl: entry.canonicalUrl,
          entrySha256: entry.entrySha256,
        }),
      ).rejects.toThrow('DESCRIPTOR_INVALID')
      f.registry.entries.push({ ...entry })
      await f.write()
      await expect(
        loadApprovedAutomaticVendorPackets({
          directory: f.directory,
          canonicalUrl: entry.canonicalUrl,
          entrySha256: entry.entrySha256,
        }),
      ).rejects.toThrow('REGISTRY_INVALID')
    } finally {
      await f.cleanup()
    }
  })
})
