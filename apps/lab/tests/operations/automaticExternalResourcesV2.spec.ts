// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { readFile, mkdtemp, writeFile, cp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  verifyAutomaticExternalFontsV2,
  loadApprovedAutomaticVendorPacketsV2,
  automaticExternalResourcesV2ModuleSha256,
} from '../../scripts/automatic-external-resources-v2.mjs'
import { acquireAutomaticSnapshot } from '../../scripts/automatic-snapshot-acquisition.mjs'
const sha = (b: string | Buffer) => createHash('sha256').update(b).digest('hex'),
  directory = fileURLToPath(new URL('../../content/automatic-vendors/', import.meta.url)),
  expectedV1Sha = 'ebd7cb35d3bab12b295d3e05e664a30d30ff0bd936192ed7f91d115f3363143d'
async function actual() {
  const r = JSON.parse(await readFile(path.join(directory, 'registry-v2.json'), 'utf8')),
    e = r.entries[0],
    loaded = await loadApprovedAutomaticVendorPacketsV2({
      canonicalUrl: e.canonicalUrl,
      entrySha256: e.entrySha256,
    })
  return { entry: e, loaded, packet: loaded.vendorFontsV2[0] }
}
async function temp() {
  const d = await mkdtemp(path.join(tmpdir(), 'kwak-fonts-v2-'))
  await cp(directory, d, { recursive: true })
  return d
}
async function cleanup(d: string) {
  if (path.dirname(d) !== tmpdir() || !path.basename(d).startsWith('kwak-fonts-v2-'))
    throw Error('UNSAFE_CLEANUP')
  await rm(d, { recursive: true, force: true })
}
describe('Mermaid exact 3family 별도 v2 정책', () => {
  it('v1 helper bytes를 보존하고 세 family의 CSS/font/OFL을 각각 결합한다', async () => {
    expect(
      sha(
        await readFile(
          fileURLToPath(new URL('../../scripts/automatic-external-resources.mjs', import.meta.url)),
        ),
      ),
    ).toBe(expectedV1Sha)
    const { packet } = await actual(),
      p = verifyAutomaticExternalFontsV2(packet)
    expect(p.kind).toBe('google-fonts-v2')
    expect(p.moduleSha256).toBe(automaticExternalResourcesV2ModuleSha256())
    expect(p.familyBindings.map((f: { family: string }) => f.family)).toEqual([
      'Bricolage Grotesque',
      'JetBrains Mono',
      'Public Sans',
    ])
    expect(p.familyBindingsSignature).toBe(sha(JSON.stringify(p.familyBindings)))
    expect(p.familyBindings.flatMap((f: { fontFiles: unknown[] }) => f.fontFiles)).toHaveLength(15)
    expect(p.licenseFiles).toHaveLength(3)
    for (const f of p.familyBindings) {
      expect(
        f.fontFiles.every((font: { url: string }) =>
          new URL(font.url).pathname.startsWith(
            '/s/' + f.family.toLowerCase().replace(/[^a-z0-9]/g, '') + '/',
          ),
        ),
      ).toBe(true)
      expect(p.licenseFiles.find((l: { family: string }) => l.family === f.family)?.sha256).toBe(
        f.licenseSha256,
      )
    }
  })
  it.each(['family', 'missing-license', 'font-body', 'css-family', 'extra-font'] as const)(
    '%s 변조를명시적으로거절한다',
    async (mutation) => {
      const { packet } = await actual(),
        p = structuredClone(packet)
      if (mutation === 'family') p.declaredFamilies[0] = 'Unknown'
      if (mutation === 'missing-license') p.licenses.pop()
      if (mutation === 'font-body') p.resources[1].data = Buffer.from('changed')
      if (mutation === 'css-family') {
        const r = p.resources.find((r: { contentType: string }) =>
          r.contentType.startsWith('text/css'),
        )
        r.data = Buffer.from(
          Buffer.from(r.data).toString().replaceAll('Public Sans', 'Unlicensed Family'),
        )
        r.sha256 = sha(r.data)
      }
      if (mutation === 'extra-font')
        p.resources.push({
          ...p.resources[1],
          url: 'https://fonts.gstatic.com/s/unknown/v1/font.woff2',
        })
      expect(() => verifyAutomaticExternalFontsV2(p)).toThrow(/EXTERNAL_FONT_/)
    },
  )
  it('v2registry는 indexSHA 변경 또는 unknowncanonical을우회하지 않는다', async () => {
    const { entry } = await actual()
    await expect(
      loadApprovedAutomaticVendorPacketsV2({
        canonicalUrl: entry.canonicalUrl,
        entrySha256: 'f'.repeat(64),
      }),
    ).rejects.toThrow('ENTRY_SOURCE_CHANGED')
    expect(
      await loadApprovedAutomaticVendorPacketsV2({
        canonicalUrl: entry.canonicalUrl + '-other',
        entrySha256: entry.entrySha256,
      }),
    ).toBeNull()
  })
  it('v2descriptor·font·경로 변조는 SHA를 다시맞춰도 원문/경로 게이트에서거절한다', async () => {
    const d = await temp()
    try {
      const r = JSON.parse(await readFile(path.join(d, 'registry-v2.json'), 'utf8')),
        e = r.entries[0],
        folder = path.join(d, e.packets[0].directory),
        desc = JSON.parse(await readFile(path.join(folder, 'packet.json'), 'utf8'))
      desc.resources[0].path = '../escape.css'
      const b = JSON.stringify(desc)
      await writeFile(path.join(folder, 'packet.json'), b)
      e.packets[0].descriptorSha256 = sha(b)
      await writeFile(path.join(d, 'registry-v2.json'), JSON.stringify(r))
      await expect(
        loadApprovedAutomaticVendorPacketsV2({
          directory: d,
          canonicalUrl: e.canonicalUrl,
          entrySha256: e.entrySha256,
        }),
      ).rejects.toThrow('ASSET_PATH_INVALID')
    } finally {
      await cleanup(d)
    }
  })
  it('standalone v1 단일family gate는 여전히 다중font패킷을거절한다', async () => {
    const { packet } = await actual(),
      d = await temp()
    try {
      const result = await acquireAutomaticSnapshot(
        {
          slug: 'font-v2-fixture',
          canonicalUrl:
            'https://codepen.io/editor/example/pen/01a187ae-e212-756d-8f6c-a76c594987bf',
          creatorName: 'Fixture',
          licenseCode: 'MIT',
          candidateId: 'fixture',
          candidateVersion: 1,
        },
        {
          directory: path.join(d, 'stage'),
          vendorFonts: [packet],
          fetcher: async () => {
            throw Error('MUST_NOT_FETCH')
          },
        },
      )
      expect(result).toMatchObject({
        status: 'held',
        code: 'EXTERNAL_FONT_PACKET_REQUIRES_SEPARATE_APPROVAL',
      })
    } finally {
      await cleanup(d)
    }
  })
})

describe('v2 acquisition의 family별 원문·OFL 보관', () => {
  it('세OFL을합치지않고 CSS와각binary의정확한family/license배열로포장한다', async () => {
    const { packet } = await actual(),
      d = await temp()
    try {
      const stylesheet = packet.resources.find((r: { contentType: string }) =>
          r.contentType.startsWith('text/css'),
        ).url,
        source =
          '<html><head><link rel="stylesheet" href="' +
          stylesheet +
          '"></head><body><h1>Independent fixture</h1></body></html>',
        fetcher = async () => new Response(source, { headers: { 'content-type': 'text/html' } }),
        result = await acquireAutomaticSnapshot(
          {
            slug: 'font-v2-fixture',
            canonicalUrl:
              'https://codepen.io/editor/example/pen/01a187ae-e212-756d-8f6c-a76c594987bf',
            creatorName: 'Fixture',
            licenseCode: 'MIT',
            candidateId: 'fixture',
            candidateVersion: 1,
          },
          { directory: path.join(d, 'stage'), vendorFontsV2: [packet], fetcher },
        )
      expect(result.status).toBe('acquired')
      if (result.status !== 'acquired') throw Error(result.code)
      const a = result.artifact,
        m = a.provenance,
        pkg = m.thirdPartyPackages[0],
        root = path.join(m.sourceDirectory, 'third-party/packages', pkg.name + '-' + pkg.version)
      expect(a.origins).toEqual([])
      expect(a.files).toHaveLength(22)
      expect(a.files.length).toBeLessThanOrEqual(40)
      expect(
        a.files.reduce((n: number, f: { bytes: number }) => n + f.bytes, 0),
      ).toBeLessThanOrEqual(10 * 1024 * 1024)
      expect(m.licenseCode).toBe('MIT')
      expect(m.sourceFiles).toHaveLength(1)
      expect(pkg.licenseCode).toBe('OFL-1.1')
      expect(m.thirdPartyLicenses).toHaveLength(3)
      for (const l of pkg.licenseFiles) {
        expect(sha(await readFile(path.join(root, l.privateFilename)))).toBe(l.sha256)
        expect(sha(await readFile(path.join(a.directory, l.path)))).toBe(l.sha256)
      }
      const css = m.thirdPartySources.find((f: { format: string }) => f.format === 'stylesheet')
      expect(css.fontFamilies).toEqual(['Bricolage Grotesque', 'JetBrains Mono', 'Public Sans'])
      expect(css.licenseSha256s).toHaveLength(3)
      expect(css.licenseSha256).toBeUndefined()
      for (const f of m.thirdPartySources.filter((f: { format: string }) => f.format === 'font')) {
        expect(f.fontFamilies).toHaveLength(1)
        expect(f.licenseSha256s).toEqual([
          pkg.familyBindings.find((b: { family: string }) => b.family === f.fontFamilies[0])
            .licenseSha256,
        ])
      }
      expect(m.transformerPolicy.externalResourceHelperV2Sha256).toBe(
        automaticExternalResourcesV2ModuleSha256(),
      )
    } finally {
      await cleanup(d)
    }
  })
})
