// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { prepareLocalExistingVisualsV3 } from '../../scripts/repair-existing-visuals-local-v3.mjs'
const digest = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex')
async function fixture() {
  const taskRoot = await mkdtemp(path.join(os.tmpdir(), 'motion-local-v3-'))
  const root = path.join(taskRoot, 'apps/lab'),
    baseStage = path.join(taskRoot, 'base'),
    stage = path.join(taskRoot, 'stage'),
    slug = 'source-fixture',
    version = '00000000000000000000'
  const canonicalUrl = 'https://codepen.io/fixture/pen/reference'
  const html = '<!doctype html><html><head></head><body><h1>Source fixture</h1></body></html>'
  const license = 'Fixture author, MIT. Original notice must survive adaptation.\n'
  const files = [{ path: '/index.html', sha256: digest(html), bytes: Buffer.byteLength(html) }]
  const hashes = [
    ...files,
    { path: '/LICENSE.txt', sha256: digest(license), bytes: Buffer.byteLength(license) },
  ]
  const raw = path.join(root, '.wrangler/self-hosted-raw-pilot', slug, 'files')
  await mkdir(raw, { recursive: true })
  await writeFile(path.join(raw, 'index.html'), html)
  const original = path.join(baseStage, 'runtime', slug, version)
  await mkdir(original, { recursive: true })
  await writeFile(path.join(original, 'index.html'), html)
  await writeFile(path.join(original, 'LICENSE.txt'), license)
  const evidence = path.join(taskRoot, 'docs/evidence')
  await mkdir(evidence, { recursive: true })
  await writeFile(
    path.join(evidence, 'SELF_HOSTED_CATALOG_ACQUISITION.json'),
    JSON.stringify({ items: [{ slug, status: 'acquired', files }] }),
  )
  const input = { canonicalUrl, version, files: hashes.map((x) => x.path), hashes, origins: [] }
  await writeFile(path.join(baseStage, 'catalog.json'), JSON.stringify({ [slug]: input }))
  const transformer = await readFile(
    path.resolve(import.meta.dirname, '../../scripts/repair-existing-visuals-local-v3.mjs'),
    'utf8',
  )
  const plan = {
    slug,
    title: 'source fixture',
    kind: 'adapted-original',
    sourceSignature: digest(JSON.stringify(files.map(({ path, sha256 }) => ({ path, sha256 })))),
    baseVersion: version,
    baseArtifactSha256: digest(JSON.stringify(hashes)),
    referenceStatus: 'not-verified',
    label: '재구성 예제',
    notice: 'source-preserving test',
    existingVisualRepair: {
      method: 'observe-original-runtime-v1',
      removeScriptUrls: [],
      removeAssetPaths: [],
      localExecution: {
        strategy: 'source-visual-local-dependencies-v3',
        transformerSha256: digest(transformer.replaceAll('\r\n', '\n')),
        stylesheetUrls: [],
        vendors: [],
        baselineCss: 'body{margin:0}',
      },
    },
  }
  return { taskRoot, root, baseStage, stage, slug, canonicalUrl, raw, original, plan }
}
async function cleanup(taskRoot: string) {
  const target = path.resolve(taskRoot),
    parent = path.resolve(os.tmpdir()) + path.sep
  if (!target.startsWith(parent) || !path.basename(target).startsWith('motion-local-v3-'))
    throw Error('UNSAFE_TEMP_CLEANUP')
  await rm(target, { recursive: true, force: true })
}
describe('외부 요청 없는 시각 수선의 정적 공개 계약', () => {
  it('계획에 canonical URL이 없어도 실제 원본의 D-080/상태/출처/서명을 top-level metadata로 유지한다', async () => {
    const f = await fixture()
    try {
      const catalog = await prepareLocalExistingVisualsV3({
        root: f.root,
        stage: f.stage,
        baseStage: f.baseStage,
        plans: [f.plan],
      })
      const item = catalog[f.slug],
        folder = path.join(f.stage, 'runtime', f.slug, item.version)
      const metadata = JSON.parse(await readFile(path.join(folder, 'RECONSTRUCTION.json'), 'utf8'))
      expect(metadata).toMatchObject({
        decision: 'D-080',
        referenceStatus: 'not-verified',
        sourceCanonicalUrl: f.canonicalUrl,
        kind: 'adapted-original',
        sourceSignature: f.plan.sourceSignature,
      })
      expect(await readFile(path.join(folder, 'LICENSE.txt'), 'utf8')).toContain(
        'Fixture author, MIT',
      )
      expect(item.origins).toEqual([])
      for (const file of item.hashes)
        expect(digest(await readFile(path.join(folder, file.path)))).toBe(file.sha256)
    } finally {
      await cleanup(f.taskRoot)
    }
  })
  it('원본 코드와 기준 실행 파일 중 하나라도 바뀌면 기존 증거로 새 결과를 만들지 않는다', async () => {
    const f = await fixture()
    try {
      await writeFile(path.join(f.raw, 'index.html'), 'changed raw source')
      await expect(
        prepareLocalExistingVisualsV3({
          root: f.root,
          stage: f.stage,
          baseStage: f.baseStage,
          plans: [f.plan],
        }),
      ).rejects.toThrow('SOURCE_FILE_CHANGED')
      await writeFile(
        path.join(f.raw, 'index.html'),
        await readFile(path.join(f.original, 'index.html')),
      )
      await writeFile(path.join(f.original, 'index.html'), 'changed baseline artifact')
      await expect(
        prepareLocalExistingVisualsV3({
          root: f.root,
          stage: f.stage,
          baseStage: f.baseStage,
          plans: [f.plan],
        }),
      ).rejects.toThrow('BASE_FILE_CHANGED')
    } finally {
      await cleanup(f.taskRoot)
    }
  })
})
