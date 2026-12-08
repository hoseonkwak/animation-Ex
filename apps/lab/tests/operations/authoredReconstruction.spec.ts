// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { createHash } from 'node:crypto'
import { prepareAuthoredReconstructions } from '../../scripts/prepare-authored-reconstructions.mjs'

describe('독립 제작 재구성 패키지', () => {
  it('새 저작을 원본 확보와 구분하고 해시·경로·라이선스 경계를 지킨다', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'kwak-authored-test-'))
    const absolute = path.resolve(root)
    if (
      path.dirname(absolute) !== path.resolve(tmpdir()) ||
      !path.basename(absolute).startsWith('kwak-authored-test-')
    )
      throw new Error('UNEXPECTED_TEST_DIRECTORY')
    try {
      const slug = 'fixture-authored'
      const directory = path.join(root, 'content/reconstructions', slug)
      const stage = path.join(root, 'stage')
      await mkdir(directory, { recursive: true })
      const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')
      const inputs = [
        { path: '/index.html', text: '<html><head></head><body>New animation</body></html>' },
        { path: '/main.css', text: 'body{color:purple}' },
        { path: '/main.js', text: 'document.body.dataset.loaded="true"' },
      ]
      for (const file of inputs) await writeFile(path.join(directory, file.path), file.text)
      const files = inputs.map((file) => ({
        path: file.path,
        sha256: hash(file.text),
        bytes: Buffer.byteLength(file.text),
      }))
      const plan = {
        slug,
        title: '독립 제작',
        kind: 'authored',
        author: 'Kwak Motion Lab',
        sourceCanonicalUrl: 'https://codepen.io/example/pen/fixture',
        referenceCreator: 'example',
        sourceCodeCopied: false,
        referenceStatus: 'not-verified',
        basis: '제목의 버튼 상호작용을 독립 제작',
        files,
        sourceSignature: hash(JSON.stringify(files.map(({ path, sha256 }) => ({ path, sha256 })))),
      }
      const output = await prepareAuthoredReconstructions({ root, stage, plans: [plan] })
      const item = output[slug]
      expect(item.origins).toEqual([])
      expect(item.referenceUnavailable).toBe('RECONSTRUCTED_NOT_ORIGINAL_COMPARISON')
      expect(item.provenance.sourceCodeCopied).toBe(false)
      const prefix = path.join(stage, 'runtime', slug, item.version)
      expect(await readFile(path.join(prefix, 'index.html'), 'utf8')).toContain(
        `/runtime/${slug}/${item.version}/index.html`,
      )
      expect(await readFile(path.join(prefix, 'LICENSE.txt'), 'utf8')).toContain(
        'Copyright (c) 2026 Kwak Motion Lab',
      )
      expect(
        JSON.parse(await readFile(path.join(prefix, 'RECONSTRUCTION.json'), 'utf8')),
      ).toMatchObject({
        kind: 'authored',
        sourceCodeCopied: false,
        referenceStatus: 'not-verified',
      })
      for (const file of item.hashes)
        expect(hash(await readFile(path.join(prefix, file.path)))).toBe(file.sha256)
      await expect(
        prepareAuthoredReconstructions({
          root,
          stage,
          plans: [{ ...plan, files: [{ path: '/../secret.txt', sha256: 'x' }] }],
        }),
      ).rejects.toThrow('INVALID_AUTHORED_FILE')
      await writeFile(path.join(directory, 'main.js'), 'changed without proof')
      await expect(prepareAuthoredReconstructions({ root, stage, plans: [plan] })).rejects.toThrow(
        'AUTHORED_SOURCE_HASH_MISMATCH',
      )
    } finally {
      await rm(absolute, { recursive: true, force: true })
    }
  })
})
