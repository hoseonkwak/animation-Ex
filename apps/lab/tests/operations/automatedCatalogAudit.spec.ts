// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { PNG } from 'pngjs'
import { auditAutomatedCatalog } from '../../scripts/audit-automated-catalog.mjs'
import { runAutomaticSelfHosting } from '../../scripts/automatic-self-hosting.mjs'
const hash = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex'),
  slug = 'audit-original-fixture',
  version = 'a'.repeat(20),
  base = 'b'.repeat(40),
  head = 'c'.repeat(40),
  canonical = 'https://codepen.io/fixture/pen/Audit123'
const pngCache = new Map<string, Buffer>()
function image(width: number, height: number, index: number) {
  const key = [width, height, index].join('-')
  if (!pngCache.has(key)) {
    const p = new PNG({ width, height })
    for (let i = 0; i < p.data.length; i += 4) {
      p.data[i] = 40 + index * 40
      p.data[i + 1] = 100 + index * 20
      p.data[i + 2] = 140
      p.data[i + 3] = 255
    }
    pngCache.set(key, PNG.sync.write(p))
  }
  return pngCache.get(key)!
}
async function removeFixture(root: string) {
  if (
    path.dirname(root) !== path.resolve(tmpdir()) ||
    !path.basename(root).startsWith('kwak-auto-audit-')
  )
    throw Error('INVALID_TEMP_DIRECTORY')
  await rm(root, { recursive: true, force: true })
}
async function packet() {
  const root = await mkdtemp(path.join(tmpdir(), 'kwak-auto-audit-'))
  await mkdir(path.join(root, 'apps/lab/server'), { recursive: true })
  await writeFile(path.join(root, 'apps/lab/server/automatedPreviewCatalog.json'), '{}\n')
  const target = {
    candidateId: 'candidate-audit',
    entryId: 'entry-audit',
    slug,
    title: 'Synthetic packet fixture',
    canonicalUrl: canonical,
    creatorName: 'fixture',
    licenseCode: 'MIT',
    candidateVersion: 2,
    leaseToken: 'never-serialized-fixture-lease',
    alreadyPublished: false,
  }
  let current = base,
    staged = ''
  // Git, HMAC, acquisition and browser adapters are synthetic. No real network, Git mutation or browser proof is produced by this test.
  const report = await runAutomaticSelfHosting(
    { limit: 1, push: true },
    {
      root,
      env: {
        GITHUB_ACTIONS: 'true',
        GITHUB_REPOSITORY: 'hoseonkwak/animation-Ex',
        GITHUB_TOKEN: 'fixture-github-secret',
        INGESTION_HMAC_SECRET: 'fixture-ingestion-secret',
      },
      dispatch: async () => {},
      git: async (args: string[], input?: Buffer) => {
        if (args[0] === 'rev-parse') return args[1] === '--show-toplevel' ? root : current
        if (args[0] === 'remote') return 'https://github.com/hoseonkwak/animation-Ex.git'
        if (args[0] === 'symbolic-ref') return 'master'
        if (args[0] === 'diff') return staged
        if (args[0] === 'add') {
          staged = input!.toString()
          return ''
        }
        if (args.includes('commit')) {
          current = head
          staged = ''
        }
        return ''
      },
      api: async (endpoint: string, b: Record<string, unknown>) =>
        endpoint === '/claim'
          ? { targets: [target] }
          : { candidateId: b.candidateId, state: b.state === 'failed' ? 'retryable' : b.state },
      acquire: async (
        t: { candidateId: string; candidateVersion: number; canonicalUrl: string },
        { directory }: { directory: string },
      ) => {
        const runtime = path.join(directory, 'runtime'),
          sourceDirectory = path.join(directory, 'source'),
          sourceRoot = path.join(sourceDirectory, 'files'),
          originals = {
            '/index.html':
              '<!doctype html><html><head><link rel="stylesheet" href="./main.css"></head><body>Original fixture<script src="./main.js"></script></body></html>',
            '/main.css': 'body{background:#456}.shape{animation:move 2s infinite}',
            '/main.js': 'document.body.dataset.ready="fixture"',
          }
        await mkdir(runtime, { recursive: true })
        await mkdir(sourceRoot, { recursive: true })
        const sourceFiles = Object.entries(originals)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([path, text]) => ({
              path,
              sha256: hash(text),
              bytes: Buffer.byteLength(text),
              url: 'https://fixture.codepenusercontent.com' + path,
            })),
          sourceSignature = hash(
            JSON.stringify(sourceFiles.map(({ path, sha256 }) => ({ path, sha256 }))),
          ),
          manifest = {
            slug,
            version,
            canonicalUrl: canonical,
            candidateId: t.candidateId,
            candidateVersion: t.candidateVersion,
            creatorName: 'fixture',
            licenseCode: 'MIT',
            sourceKind: 'official-codepen-snapshot',
            sourceCodeCopied: true,
            authoredReconstruction: false,
            sourceSignature,
            sourceFiles,
            fileTransforms: sourceFiles.map((f) => ({
              path: f.path,
              sourceSha256: f.sha256,
              transformedSha256: f.sha256,
              offsetUnit: 'utf16-code-units',
              edits: [],
            })),
            referenceStatus: 'not-verified',
            executionValidation: 'not-performed',
            sandbox: 'allow-scripts',
            origins: [],
          }
        for (const [p, text] of Object.entries(originals))
          await writeFile(path.join(sourceRoot, p), text)
        const outputs = {
            ...originals,
            '/LICENSE.txt': 'MIT fixture\nCopyright fixture',
            '/SOURCE_MANIFEST.json': JSON.stringify(manifest, null, 2) + '\n',
          },
          files = []
        for (const [p, text] of Object.entries(outputs).sort(([a], [b]) => a.localeCompare(b))) {
          await writeFile(path.join(runtime, p), text)
          files.push({ path: p, sha256: hash(text), bytes: Buffer.byteLength(text) })
        }
        return {
          status: 'acquired',
          artifact: {
            slug,
            version,
            canonicalUrl: canonical,
            origins: [],
            entryDocument: 'index',
            files,
            artifactSha256: hash(JSON.stringify(files)),
            sourceSignature,
            directory: runtime,
            referenceUrl: 'https://fixture.codepenusercontent.com/index.html',
            provenance: { ...manifest, sourceDirectory },
          },
        }
      },
      validate: async (
        artifact: {
          sourceSignature: string
          artifactSha256: string
          provenance: { sourceFiles: Array<{ path: string; sha256: string }> }
        },
        { outputDirectory }: { outputDirectory: string },
      ) => {
        await mkdir(outputDirectory, { recursive: true })
        const rows = []
        for (const [width, height, run] of [
          [1280, 800, 1],
          [1280, 800, 2],
          [390, 844, 1],
          [390, 844, 2],
        ]) {
          const captures: {
            local: Array<{ capture: { path: string; sha256: string; bytes: number } }>
            reference: Array<{ capture: { path: string; sha256: string; bytes: number } }>
          } = { local: [], reference: [] }
          for (const side of ['local', 'reference'] as const)
            for (let n = 0; n < 3; n++) {
              const bytes = image(width!, height!, n),
                p = path.join(outputDirectory, `${side}-${width}-${run}-${n}.png`)
              await writeFile(p, bytes)
              captures[side].push({
                capture: { path: p, sha256: hash(bytes), bytes: bytes.length },
              })
            }
          rows.push({
            slug,
            version,
            sourceSignature: artifact.sourceSignature,
            artifactSha256: artifact.artifactSha256,
            width,
            height,
            run,
            passed: true,
            originalComparison: 'passed',
            sandbox: 'allow-scripts',
            errors: [],
            blockedRequests: [],
            overflow: false,
            local: { automaticMotion: true, samples: captures.local },
            reference: {
              samples: captures.reference,
              responseBindings: artifact.provenance.sourceFiles.map((f) => ({
                path: f.path,
                url: 'https://fixture.codepenusercontent.com' + f.path,
                status: 200,
                sha256: f.sha256,
                expectedSha256: f.sha256,
              })),
            },
            comparisons: [0, 1, 2].map((i) => ({
              fraction: 0,
              localCaptureSha256: captures.local[i]!.capture.sha256,
              referenceCaptureSha256: captures.reference[i]!.capture.sha256,
            })),
          })
        }
        const proof = {
            schemaVersion: 1,
            validator: 'automatic-snapshot-original-comparison-v1',
            slug,
            version,
            sourceSignature: artifact.sourceSignature,
            artifactSha256: artifact.artifactSha256,
            complete: true,
            rows,
          },
          proofPath = path.join(outputDirectory, 'proof.json'),
          bytes = JSON.stringify(proof, null, 2) + '\n'
        await writeFile(proofPath, bytes)
        return {
          status: 'passed',
          proof,
          proofPath,
          proofSha256: hash(bytes),
          thumbnailPath: rows[0]!.local.samples[0]!.capture.path,
        }
      },
    },
  )
  expect(report.complete).toBe(true)
  expect(report.counts.ready).toBe(1)
  const catalogPath = path.join(root, 'apps/lab/server/automatedPreviewCatalog.json'),
    catalog = JSON.parse(await readFile(catalogPath, 'utf8')),
    record = catalog[slug],
    proofPath = path.join(root, record.publicationProof.proofPath),
    proof = JSON.parse(await readFile(proofPath, 'utf8'))
  return {
    root,
    catalog,
    catalogPath,
    record,
    proof,
    proofPath,
    prefix: path.join(root, 'apps/lab/public/runtime', slug, version),
    async rewriteProof() {
      const bytes = JSON.stringify(this.proof, null, 2) + '\n'
      await writeFile(this.proofPath, bytes)
      this.record.publicationProof.proofSha256 = hash(bytes)
      await writeFile(this.catalogPath, JSON.stringify(this.catalog, null, 2) + '\n')
    },
  }
}
describe('실제 coordinator가 포장한 자동 카탈로그의 배포 전 정적 검사', () => {
  it('source provenance/입력version/4행24PNG/thumbnail의완전한packet을통과시킨다', async () => {
    const p = await packet()
    try {
      expect(await auditAutomatedCatalog(p.root)).toEqual({ snapshots: 1, files: 5, captures: 24 })
      expect(p.record.publicationProof.sourceCandidateVersion).toBe(2)
      expect(p.proof.acquisition).toMatchObject({
        candidateId: 'candidate-audit',
        candidateVersion: 2,
        sourceCodeCopied: true,
        authoredReconstruction: false,
      })
      expect(
        new Set(
          p.proof.rows.flatMap(
            (r: {
              local: { samples: Array<{ capture: { path: string } }> }
              reference: { samples: Array<{ capture: { path: string } }> }
            }) => [...r.local.samples, ...r.reference.samples].map((s) => s.capture.path),
          ),
        ).size,
      ).toBe(24)
    } finally {
      await removeFixture(p.root)
    }
  })
  it.each(['runtime', 'proof', 'thumbnail'] as const)(
    '%s 실제바이트변조를실패시킨다',
    async (kind) => {
      const p = await packet()
      try {
        const filename =
          kind === 'runtime'
            ? path.join(p.prefix, 'main.js')
            : kind === 'proof'
              ? p.proofPath
              : path.join(p.root, `apps/lab/public/self-hosted-thumbnails/${slug}-${version}.png`)
        await writeFile(filename, 'tampered bytes')
        await expect(auditAutomatedCatalog(p.root)).rejects.toThrow(
          /AUTOMATIC_AUDIT_(RUNTIME_HASH_CHANGED|CAPTURE_CHANGED|PROOF_HASH_CHANGED|THUMBNAIL_CHANGED)/,
        )
      } finally {
        await removeFixture(p.root)
      }
    },
  )
  it('proof파일SHA를다시맞춰도candidate/source버전위조는거절한다', async () => {
    const p = await packet()
    try {
      p.proof.acquisition.candidateVersion = 999
      await p.rewriteProof()
      await expect(auditAutomatedCatalog(p.root)).rejects.toThrow('SOURCE_BINDING_CHANGED')
    } finally {
      await removeFixture(p.root)
    }
  })
  it('포장파일SHA와proofSHA를모두다시맞춰도SOURCE_MANIFEST provenance위조를거절한다', async () => {
    const p = await packet()
    try {
      const file = path.join(p.prefix, 'SOURCE_MANIFEST.json'),
        manifest = JSON.parse(await readFile(file, 'utf8'))
      manifest.sourceCodeCopied = false
      const bytes = JSON.stringify(manifest, null, 2) + '\n'
      await writeFile(file, bytes)
      const entry = p.record.publicationProof.files.find(
        (f: { path: string }) => f.path === '/SOURCE_MANIFEST.json',
      )
      entry.sha256 = hash(bytes)
      entry.bytes = Buffer.byteLength(bytes)
      const next = hash(JSON.stringify(p.record.publicationProof.files))
      p.record.publicationProof.artifactSha256 = next
      p.proof.artifactSha256 = next
      for (const row of p.proof.rows) row.artifactSha256 = next
      await p.rewriteProof()
      await expect(auditAutomatedCatalog(p.root)).rejects.toThrow(
        'ORIGINAL_SOURCE_PROVENANCE_REQUIRED',
      )
    } finally {
      await removeFixture(p.root)
    }
  })
  it('행렬24회모두같은PNG경로로재사용한가짜freshcapture를거절한다', async () => {
    const p = await packet()
    try {
      p.proof.rows[1].local.samples[0].capture = p.proof.rows[0].local.samples[0].capture
      await p.rewriteProof()
      await expect(auditAutomatedCatalog(p.root)).rejects.toThrow(
        'PRIVATE_CAPTURE_OUTSIDE_OR_REUSED',
      )
    } finally {
      await removeFixture(p.root)
    }
  })
  it('공개 PNG 파일 없이도 캡처 크기 메타데이터의 변조를 거절한다', async () => {
    const p = await packet()
    try {
      p.proof.rows[0].local.samples[1].capture.dimensions.width = 4
      await p.rewriteProof()
      await expect(auditAutomatedCatalog(p.root)).rejects.toThrow(
        'PRIVATE_CAPTURE_METADATA_INVALID',
      )
    } finally {
      await removeFixture(p.root)
    }
  })
  it('비교 PNG는 Git 패킷에 없고 private 캡처 식별자만 공개한다', async () => {
    const p = await packet()
    try {
      const c = p.proof.rows[0].local.samples[0].capture
      expect(c.storage).toBe('ephemeral-ci-private')
      expect(c.path).toBe('local-1280-800-1-0.png')
      await expect(readFile(path.join(p.root, c.path))).rejects.toThrow()
      await expect(
        readFile(path.join(p.root, 'docs/evidence/automatic-previews', slug, version, c.path)),
      ).rejects.toThrow()
      expect(await auditAutomatedCatalog(p.root)).toMatchObject({ captures: 24 })
    } finally {
      await removeFixture(p.root)
    }
  })
})

describe('현재 저장소의 실제 배포 카탈로그', () => {
  it('CI가 실제 catalog·코드·증거·비교 메타데이터·제품 썸네일을 대조한다', async () => {
    const actual = await auditAutomatedCatalog()
    expect(actual.snapshots).toBeGreaterThanOrEqual(0)
    expect(actual.captures).toBeGreaterThanOrEqual(actual.snapshots * 24)
    expect(actual.files).toBeGreaterThanOrEqual(actual.snapshots)
  })
})

function officialEnvelopeProof(input: unknown, rawSha: string) {
  const proof = JSON.parse(JSON.stringify(input)),
    url = 'https://helper.codepen.dev/cpe/helper/' + 'a'.repeat(30) + '/index.js',
    sdk = { url, sha256: 'b'.repeat(64), bytes: 100, status: 200 }
  for (const row of proof.rows) {
    const removedNodes = [
      ['codepen-helper', 'script'],
      ['og-description', 'meta'],
      ['og-image', 'meta'],
      ['twitter-card', 'meta'],
      ['favicon', 'link'],
    ].map(([kind, tagName]) => ({
      kind,
      tagName,
      sha256: 'c'.repeat(64),
      bytes: 10,
      ...(kind === 'codepen-helper'
        ? { resourceUrl: url }
        : kind === 'favicon'
          ? { resourceUrl: 'https://public.codepenassets.com/favicon/favicon.ico' }
          : {}),
    }))
    Object.assign(row.reference.responseBindings[0], {
      sha256: 'd'.repeat(64),
      expectedSha256: rawSha,
      normalizedSha256: rawSha,
      normalization: {
        policy: 'official-codepen-head-envelope-v1',
        actualSha256: 'd'.repeat(64),
        normalizedActualSha256: rawSha,
        normalizedRawSha256: rawSha,
        exactAuthorBytes: true,
        insertion: { start: 50, end: 150, offsetUnit: 'utf16-code-units', bytes: 100 },
        removedNodes,
        sdk,
      },
    })
    row.reference.platformResponses = [{ kind: 'codepen-helper', ...sdk }]
  }
  return proof
}

describe('공개 proof의 공식 head envelope 정적 감사', () => {
  it('카탈로그 표시 종류를 proof와 다르게 바꾸면 거절한다', async () => {
    const p = await packet()
    try {
      p.record.displayKind = 'static'
      await writeFile(p.catalogPath, JSON.stringify(p.catalog, null, 2) + '\n')
      await expect(auditAutomatedCatalog(p.root)).rejects.toThrow('DISPLAY_KIND_MISMATCH')
    } finally {
      await removeFixture(p.root)
    }
  })
  it('SDK·저작HTML hash결합을 검사하며 저작본문 hash 변경은 거절한다', async () => {
    const p = await packet()
    try {
      p.proof = officialEnvelopeProof(p.proof, p.proof.acquisition.sourceFiles[0].sha256)
      await p.rewriteProof()
      expect(await auditAutomatedCatalog(p.root)).toMatchObject({ snapshots: 1, captures: 24 })
      for (const row of p.proof.rows) {
        const n = row.reference.responseBindings[0].normalization
        n.policy = 'official-codepen-iframe-head-envelope-v1'
        n.removedNodes = n.removedNodes.filter((x: { kind: string }) => x.kind === 'codepen-helper')
      }
      await p.rewriteProof()
      expect(await auditAutomatedCatalog(p.root)).toMatchObject({ snapshots: 1, captures: 24 })
      p.proof.rows[0].reference.responseBindings[0].normalization.normalizedActualSha256 =
        'e'.repeat(64)
      await p.rewriteProof()
      await expect(auditAutomatedCatalog(p.root)).rejects.toThrow(
        'REFERENCE_RESPONSE_HASH_BINDINGS_REQUIRED',
      )
    } finally {
      await removeFixture(p.root)
    }
  })
})
