// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { createHash } from 'node:crypto'
import { prepareIndependentAuthoredReconstructionsV2 } from '../../scripts/prepare-independent-authored-v2.mjs'
const sha = (b: string | Buffer) => createHash('sha256').update(b).digest('hex')
describe('독립 저작 v2의 사용하지 않은 확보 원문 경계', () => {
  it('정확한 availability를 고지하고 원문 코드 없음이라고 오기하지 않으며 marker/파일/출처를 fail closed한다', async () => {
    const fixture = await mkdtemp(path.join(tmpdir(), 'kwak-independent-v2-'))
    if (
      path.dirname(path.resolve(fixture)) !== path.resolve(tmpdir()) ||
      !path.basename(fixture).startsWith('kwak-independent-v2-')
    )
      throw Error('UNEXPECTED_FIXTURE')
    try {
      const root = path.join(fixture, 'apps/lab'),
        stage = path.join(fixture, 'stage'),
        slug = 'fixture-independent',
        canonical = 'https://codepen.io/fixture/pen/AbC123',
        dir = path.join(root, 'content/reconstructions', slug)
      await mkdir(dir, { recursive: true })
      await mkdir(path.join(fixture, 'docs/evidence'), { recursive: true })
      await writeFile(
        path.join(fixture, 'docs/evidence/SELF_HOSTED_CATALOG_ACQUISITION.json'),
        JSON.stringify({
          items: [{ slug, status: 'acquired', source: { canonicalUrl: canonical } }],
        }),
      )
      const inputs = [
        {
          path: '/index.html',
          text: '<!doctype html><html><head></head><body><script src="./main.js"></script></body></html>',
        },
        { path: '/main.css', text: 'body { color: teal }' },
        { path: '/main.js', text: 'document.body.dataset.ready="new-authorship"' },
      ]
      for (const f of inputs) await writeFile(path.join(dir, f.path), f.text)
      const files = inputs.map((f) => ({
          path: f.path,
          sha256: sha(f.text),
          bytes: Buffer.byteLength(f.text),
        })),
        moduleSha256 = sha(
          (
            await readFile(
              fileURLToPath(
                new URL('../../scripts/prepare-independent-authored-v2.mjs', import.meta.url),
              ),
              'utf8',
            )
          ).replaceAll('\r\n', '\n'),
        )
      const plan = {
        slug,
        title: '독립 제작 fixture',
        kind: 'authored',
        author: 'Kwak Motion Lab',
        sourceCanonicalUrl: canonical,
        referenceCreator: 'fixture',
        sourceCodeCopied: false,
        referenceStatus: 'not-verified',
        sourceCodeAvailability: 'available-not-used',
        basis: '새 그림과 새 입력 원리의 독립 제작',
        files,
        sourceSignature: sha(JSON.stringify(files.map(({ path, sha256 }) => ({ path, sha256 })))),
        authoredIndependentV2: { strategy: 'independent-authored-v2', moduleSha256 },
      }
      const pack = () =>
          prepareIndependentAuthoredReconstructionsV2({ root, stage, plans: [plan] }),
        out = await pack(),
        item = out[slug],
        runtime = path.join(stage, 'runtime', slug, item.version),
        license = await readFile(path.join(runtime, 'LICENSE.txt'), 'utf8'),
        metadata = JSON.parse(await readFile(path.join(runtime, 'RECONSTRUCTION.json'), 'utf8'))
      expect(license).toContain('available for analysis but was not used or copied')
      expect(license).not.toContain('was unavailable')
      expect(license).toContain('Copyright (c) 2026 Kwak Motion Lab')
      expect(metadata).toMatchObject({
        decision: 'D-080',
        kind: 'authored',
        referenceStatus: 'not-verified',
        sourceCodeAvailability: 'available-not-used',
        sourceCodeCopied: false,
        sourceAssetsCopied: false,
        originalFrameworkCodeCopied: false,
        sourceCanonicalUrl: canonical,
      })
      expect(item.origins).toEqual([])
      expect(item.entryDocument).toBe('index')
      expect(item.version).toBe((await pack())[slug].version)
      for (const f of item.hashes)
        expect(sha(await readFile(path.join(runtime, f.path)))).toBe(f.sha256)
      const reject = (change: object, message: string) =>
        expect(
          prepareIndependentAuthoredReconstructionsV2({
            root,
            stage,
            plans: [{ ...plan, ...change }],
          }),
        ).rejects.toThrow(message)
      await reject({ authoredIndependentV2: undefined }, 'MARKER_OR_MODULE_MISMATCH')
      await reject(
        {
          authoredIndependentV2: {
            strategy: 'independent-authored-v2',
            moduleSha256: '0'.repeat(64),
          },
        },
        'MARKER_OR_MODULE_MISMATCH',
      )
      await reject({ sourceCodeAvailability: undefined }, 'INVALID_INDEPENDENT')
      await reject({ sourceCodeAvailability: 'unavailable' }, 'INVALID_INDEPENDENT')
      await reject({ sourceCodeCopied: true }, 'INVALID_INDEPENDENT')
      await reject({ author: 'original creator' }, 'INVALID_INDEPENDENT')
      await reject(
        { sourceCanonicalUrl: 'https://codepen.io/other/pen/AbC123' },
        'UNKNOWN_CANONICAL',
      )
      await reject({ files: files.slice(0, 2) }, 'THREE_FILES_REQUIRED')
      await reject(
        { files: [files[0], files[1], { ...files[2], path: '/../secret' }] },
        'THREE_FILES_REQUIRED',
      )
      await reject({ sourceSignature: '0'.repeat(64) }, 'MANIFEST_MISMATCH')
      await writeFile(path.join(dir, 'main.js'), 'changed without updated source hash')
      await expect(pack()).rejects.toThrow('SOURCE_HASH_MISMATCH')
    } finally {
      await rm(fixture, { recursive: true, force: true })
    }
  })
})
