// @vitest-environment node
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mkdtemp, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
const loader = vi.hoisted(() => vi.fn())
vi.mock('../../scripts/automatic-external-resources.mjs', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../scripts/automatic-external-resources.mjs')>()),
  loadApprovedAutomaticVendorPackets: loader,
}))
import { acquireAutomaticSnapshot } from '../../scripts/automatic-snapshot-acquisition.mjs'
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
  target = {
    slug: 'registry-fixture',
    canonicalUrl: 'https://codepen.io/editor/example/pen/' + uuid,
    creatorName: 'Fixture',
    licenseCode: 'MIT',
    candidateId: 'fixture',
    candidateVersion: 1,
  },
  source =
    '<script type="importmap">{"imports":{"fixture-package":"https://esm.sh/fixture-package@^1.0.0"}}</script><script type="module">import Thing from "fixture-package"; console.log(Thing)</script>',
  directories: string[] = []
afterEach(async () => {
  loader.mockReset()
  for (const d of directories.splice(0)) {
    if (path.dirname(d) !== tmpdir() || !path.basename(d).startsWith('kwak-auto-registry-'))
      throw Error('UNSAFE_CLEANUP')
    await rm(d, { recursive: true, force: true })
  }
})
async function run(stale = false, manual = false) {
  const directory = await mkdtemp(path.join(tmpdir(), 'kwak-auto-registry-'))
  directories.push(directory)
  const p = packet(),
    signature = sha(JSON.stringify([{ path: '/index.html', sha256: sha(source) }]))
  loader.mockResolvedValue({
    vendorPackages: [p],
    vendorFonts: [],
    binding: {
      registrySha256: 'a'.repeat(64),
      canonicalUrl: target.canonicalUrl,
      entrySha256: sha(source),
      sourceSignature: stale ? 'f'.repeat(64) : signature,
      packets: [{ directory: 'fixture-package-1.0.0', descriptorSha256: 'b'.repeat(64) }],
    },
  })
  const fetcher = vi.fn(
      async () => new Response(source, { headers: { 'content-type': 'text/html' } }),
    ),
    result = await acquireAutomaticSnapshot(target, {
      directory,
      fetcher,
      ...(manual ? { vendorPackages: [p] } : {}),
    })
  return { directory, result, fetcher, signature }
}
describe('acquisition 내부 고정 registry 자동재사용', () => {
  it('별도vendor옵션없이 canonical+index SHA로만자동load하고전체원문서명검증뒤포장한다', async () => {
    const r = await run()
    expect(r.result.status).toBe('acquired')
    expect(loader).toHaveBeenCalledWith({
      canonicalUrl: target.canonicalUrl,
      entrySha256: sha(source),
    })
    expect(r.fetcher).toHaveBeenCalledTimes(1)
    if (r.result.status !== 'acquired') throw Error('NOT_ACQUIRED')
    expect(r.result.artifact.provenance.approvedVendorRegistry.sourceSignature).toBe(r.signature)
    expect(r.result.artifact.sourceSignature).toBe(r.signature)
    expect(r.result.artifact.origins).toEqual([])
  })
  it('index가맞아도완성된source graph SHA가달라지면 runtime출력전에중단한다', async () => {
    const r = await run(true)
    expect(r.result).toMatchObject({
      status: 'held',
      code: 'EXTERNAL_REGISTRY_FULL_SOURCE_CHANGED',
    })
    await expect(readdir(path.join(r.directory, 'runtime'))).rejects.toThrow()
  })
  it('명시적수동packet옵션은기존동결검증경로를유지하고자동registry와섞지않는다', async () => {
    const r = await run(false, true)
    expect(r.result.status).toBe('acquired')
    expect(loader).not.toHaveBeenCalled()
  })
})
