// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { PNG } from 'pngjs'
import { check, resolveConfig } from 'prettier'
import {
  parseAutomaticArguments,
  serializeAutomatedPreviewCatalog,
  assertAutomaticProof,
  runAutomaticSelfHosting,
  publishAutomaticSelfHosting,
  bootstrapAutomaticSelfHosting,
  queryReadyWithRetry,
} from '../../scripts/automatic-self-hosting.mjs'
const sha = (b: string | Buffer) => createHash('sha256').update(b).digest('hex'),
  base = 'c'.repeat(40),
  generated = 'd'.repeat(40)
const target = {
  candidateId: 'candidate-automatic',
  entryId: 'entry-automatic',
  slug: 'automatic-fixture',
  canonicalUrl: 'https://codepen.io/fixture/pen/ABC123',
  title: 'Fixture',
  creatorName: 'fixture',
  licenseCode: 'MIT',
  candidateVersion: 2,
  leaseToken: 'private-fixture-lease-token',
  alreadyPublished: false,
}
async function fixture() {
  const root = await mkdtemp(path.join(tmpdir(), 'kwak-automatic-driver-'))
  await mkdir(path.join(root, 'apps/lab/server'), { recursive: true })
  await writeFile(
    path.join(root, 'apps/lab/server/automatedPreviewCatalog.json'),
    JSON.stringify({ 'keep-existing': { canonicalUrl: 'https://codepen.io/other/pen/Other' } }),
  )
  return root
}
async function cleanup(root: string) {
  if (
    path.dirname(root) !== path.resolve(tmpdir()) ||
    !path.basename(root).startsWith('kwak-automatic-driver-')
  )
    throw Error('BAD_FIXTURE_ROOT')
  await rm(root, { recursive: true, force: true })
}
async function acquire(t: typeof target, { directory }: { directory: string }) {
  expect(t).not.toHaveProperty('leaseToken')
  const runtime = path.join(directory, 'runtime'),
    sources = path.join(directory, 'source'),
    raw = '<html><body>mock source artifact</body></html>',
    sourceFiles = [
      {
        path: '/index.html',
        sha256: sha(raw),
        bytes: Buffer.byteLength(raw),
        url: 'https://compiled.codepenusercontent.com/index.html',
      },
    ],
    sourceSignature = sha(
      JSON.stringify(sourceFiles.map(({ path, sha256 }) => ({ path, sha256 }))),
    ),
    provenance = {
      candidateId: t.candidateId,
      candidateVersion: t.candidateVersion,
      canonicalUrl: t.canonicalUrl,
      sourceKind: 'official-codepen-snapshot',
      sourceCodeCopied: true,
      authoredReconstruction: false,
      sourceFiles,
      fileTransforms: [
        { path: '/index.html', sourceSha256: sha(raw), transformedSha256: sha(raw) },
      ],
    }
  await mkdir(runtime, { recursive: true })
  await mkdir(path.join(sources, 'files'), { recursive: true })
  await writeFile(path.join(sources, 'files/index.html'), raw)
  const bytes = {
      '/index.html': raw,
      '/LICENSE.txt': 'MIT fixture',
      '/SOURCE_MANIFEST.json': JSON.stringify(provenance),
    },
    files = []
  for (const [p, b] of Object.entries(bytes)) {
    await writeFile(path.join(runtime, p), b)
    files.push({ path: p, sha256: sha(b), bytes: Buffer.byteLength(b) })
  }
  return {
    status: 'acquired',
    artifact: {
      slug: t.slug,
      version: 'a'.repeat(20),
      canonicalUrl: t.canonicalUrl,
      origins: [],
      entryDocument: 'index',
      files,
      artifactSha256: sha(JSON.stringify(files)),
      sourceSignature,
      directory: runtime,
      provenance: { ...provenance, sourceDirectory: sources },
      referenceUrl: 'https://compiled.codepenusercontent.com/index.html',
    },
  }
}
async function validate(
  artifact: Awaited<ReturnType<typeof acquire>>['artifact'],
  { outputDirectory }: { outputDirectory: string },
) {
  await mkdir(outputDirectory, { recursive: true })
  const rows = []
  for (const [width, height, run] of [
    [1280, 800, 1],
    [1280, 800, 2],
    [390, 844, 1],
    [390, 844, 2],
  ]) {
    const png = PNG.sync.write(new PNG({ width, height }))
    const sides: Record<
      string,
      {
        automaticMotion: boolean
        samples: Array<{ capture: { path: string; sha256: string; bytes: number } }>
        responseBindings: Array<{
          path: string
          url: string
          status: number
          sha256: string
          expectedSha256: string
        }>
      }
    > = {}
    for (const side of ['local', 'reference']) {
      sides[side] = {
        automaticMotion: true,
        samples: [],
        responseBindings: [
          {
            path: '/index.html',
            url: artifact.referenceUrl,
            status: 200,
            sha256: artifact.provenance.sourceFiles[0].sha256,
            expectedSha256: artifact.provenance.sourceFiles[0].sha256,
          },
        ],
      }
      for (let n = 0; n < 3; n++) {
        const p = path.join(outputDirectory, side + '-' + width + '-' + run + '-' + n + '.png')
        await writeFile(p, png)
        sides[side].samples.push({ capture: { path: p, sha256: sha(png), bytes: png.length } })
      }
    }
    rows.push({
      width,
      height,
      run,
      slug: artifact.slug,
      version: artifact.version,
      sourceSignature: artifact.sourceSignature,
      artifactSha256: artifact.artifactSha256,
      passed: true,
      originalComparison: 'passed',
      sandbox: 'allow-scripts',
      errors: [],
      blockedRequests: [],
      overflow: false,
      ...sides,
      comparisons: [0, 1, 2].map(() => ({
        fraction: 0,
        localCaptureSha256: sha(png),
        referenceCaptureSha256: sha(png),
      })),
    })
  }
  const proof = {
      validator: 'automatic-snapshot-original-comparison-v1',
      complete: true,
      slug: artifact.slug,
      version: artifact.version,
      sourceSignature: artifact.sourceSignature,
      artifactSha256: artifact.artifactSha256,
      rows,
    },
    proofPath = path.join(outputDirectory, 'proof.json'),
    bytes = JSON.stringify(proof, null, 2) + '\n'
  await writeFile(proofPath, bytes)
  return {
    status: 'passed',
    proof,
    proofPath,
    proofSha256: sha(bytes),
    thumbnailPath: rows[0]!.local.samples[0].capture.path,
  }
}
function gitMock(root: string, events: string[], failPush = false) {
  let staged = '',
    head = base
  return async (args: string[], input?: Buffer) => {
    if (args[0] === 'rev-parse') return args[1] === '--show-toplevel' ? root : head
    if (args[0] === 'remote') return 'https://github.com/hoseonkwak/animation-Ex.git'
    if (args[0] === 'symbolic-ref') return 'master'
    if (args[0] === 'status') return ''
    if (args[0] === 'diff') return staged
    if (args[0] === 'add') {
      expect(input!.includes(0)).toBe(true)
      staged = input!.toString()
      return ''
    }
    if (args.includes('commit')) {
      events.push('commit')
      head = generated
      staged = ''
      return ''
    }
    if (args[0] === 'push') {
      events.push('push')
      if (failPush) throw Object.assign(Error('mock'), { code: 'GIT_PUSH_FAILED' })
      return ''
    }
    return ''
  }
}
const env = {
  GITHUB_ACTIONS: 'true',
  GITHUB_REPOSITORY: 'hoseonkwak/animation-Ex',
  GITHUB_TOKEN: 'private-fixture-github-token',
  INGESTION_HMAC_SECRET: 'private-fixture-hmac-secret',
  SELF_HOSTING_DEPLOYMENT_COMMIT: generated,
}
describe('자동 자체실행 coordinator 계약(모든 acquisition/browser/Git/network adapter는 mock)', () => {
  it('읽기 전용 ready 조회만 네트워크·5xx에서 제한 재시도하고 요청 실패를 숨기지 않는다', async () => {
    const calls: string[] = [],
      waits: number[] = [],
      trace: Record<string, unknown> = {}
    const result = await queryReadyWithRetry(
      async (endpoint: string) => {
        calls.push(endpoint)
        if (calls.length === 1) throw new TypeError('fetch failed')
        if (calls.length === 2)
          throw Object.assign(new Error('private-message-must-not-be-exported'), {
            code: 'INGESTION_HTTP_503',
          })
        return { items: [] }
      },
      {
        trace,
        retryWait: async (ms: number) => {
          waits.push(ms)
        },
      },
    )
    expect(result).toEqual({ items: [] })
    expect(calls).toEqual(['/ready', '/ready', '/ready'])
    expect(waits).toEqual([5000, 20000])
    expect(trace).toEqual({
      attempts: 3,
      failures: [
        { attempt: 1, code: 'INGESTION_NETWORK_FAILED' },
        { attempt: 2, code: 'INGESTION_HTTP_503' },
      ],
    })
    expect(JSON.stringify(trace)).not.toContain('private-message')
  })
  it.each([
    'INGESTION_HTTP_403',
    'INGESTION_HTTP_429',
    'INGESTION_UNAUTHORIZED',
    'API_QUOTA_EXCEEDED',
  ])('ready의 %s는 재시도하지 않는다', async (code) => {
    let calls = 0,
      waits = 0
    await expect(
      queryReadyWithRetry(
        async () => {
          calls++
          throw Object.assign(Error('private-response'), { code, status: 503 })
        },
        {
          retryWait: async () => {
            waits++
          },
        },
      ),
    ).rejects.toMatchObject({ code })
    expect(calls).toBe(1)
    expect(waits).toBe(0)
  })
  it('ready 네트워크 오류가 계속되면 3회 후 실패로 종료한다', async () => {
    let calls = 0
    const trace: Record<string, unknown> = {}
    await expect(
      queryReadyWithRetry(
        async () => {
          calls++
          throw new TypeError('fetch failed')
        },
        { trace, retryWait: async () => {} },
      ),
    ).rejects.toMatchObject({ code: 'INGESTION_NETWORK_FAILED' })
    expect(calls).toBe(3)
    expect(trace.attempts).toBe(3)
  })
  it('JSON 오류 코드가 있는 5xx도 ready 조회에서만 제한 재시도한다', async () => {
    let calls = 0
    const trace: Record<string, unknown> = {}
    const r = await queryReadyWithRetry(
      async () => {
        if (++calls === 1)
          throw Object.assign(Error('private-server-detail'), {
            code: 'INTERNAL_ERROR',
            status: 503,
          })
        return { items: [] }
      },
      { trace, retryWait: async () => {} },
    )
    expect(r).toEqual({ items: [] })
    expect(calls).toBe(2)
    expect(trace.failures).toEqual([{ attempt: 1, code: 'INTERNAL_ERROR', status: 503 }])
  })
  it('프로그램 TypeError는 네트워크로 오인해 반복하지 않는다', async () => {
    let calls = 0
    await expect(
      queryReadyWithRetry(
        async () => {
          calls++
          throw new TypeError('private-bug-detail')
        },
        { retryWait: async () => {} },
      ),
    ).rejects.toMatchObject({ code: 'READY_QUERY_FAILED' })
    expect(calls).toBe(1)
  })
  it('명령·limit·CI 경계를 엄격히 제한한다', async () => {
    expect(parseAutomaticArguments(['run'])).toEqual({ command: 'run', limit: 20, push: false })
    expect(parseAutomaticArguments(['--publish']).command).toBe('publish')
    expect(() => parseAutomaticArguments(['run', '--limit', '51'])).toThrow('INVALID_LIMIT')
    const root = await fixture()
    try {
      const report = await runAutomaticSelfHosting(
        { limit: 1, push: true },
        {
          root,
          env: {},
          git: async () => {
            throw Error('must not git')
          },
          api: async () => {
            throw Error('must not api')
          },
        },
      )
      expect(report.complete).toBe(false)
      expect(report.failures[0]?.code).toBe('CI_REPOSITORY_ONLY')
    } finally {
      await cleanup(root)
    }
  })
  it('stage-only는 공용catalog/runtime을 바꾸거나ready로잠그지 않고 안전report만 저장한다', async () => {
    const root = await fixture(),
      calls: Array<[string, Record<string, unknown>]> = []
    try {
      let claimed = false
      const report = await runAutomaticSelfHosting(
        { limit: 1, push: false },
        {
          root,
          env,
          git: gitMock(root, []),
          acquire,
          validate,
          api: async (p: string, b: Record<string, unknown>) => {
            calls.push([p, b])
            if (p === '/claim') {
              if (claimed) return { targets: [] }
              claimed = true
              return { targets: [target] }
            }
            return {
              candidateId: b.candidateId,
              state: b.state === 'failed' ? 'retryable' : b.state,
            }
          },
        },
      )
      expect(report.complete).toBe(true)
      expect(report.counts.prepared).toBe(1)
      expect(calls.find((c) => c[0] === '/report')[1]).toMatchObject({
        state: 'failed',
        failureCode: 'REQUIRES_DEPLOYMENT',
      })
      expect(
        JSON.parse(
          await readFile(path.join(root, 'apps/lab/server/automatedPreviewCatalog.json'), 'utf8'),
        ),
      ).not.toHaveProperty(target.slug)
      const safe = await readFile(
        path.join(root, 'apps/lab/.wrangler/automatic-self-hosting/report.json'),
        'utf8',
      )
      expect(safe).not.toContain(target.leaseToken)
      expect(safe).not.toContain(env.GITHUB_TOKEN)
      expect(safe).not.toContain(root)
    } finally {
      await cleanup(root)
    }
  })
  it('원본비교만 통과시키고 재구성·잘못된hash·누락 fresh-run은 거절한다', async () => {
    const root = await fixture()
    try {
      const cleanTarget = { ...target }
      Reflect.deleteProperty(cleanTarget, 'leaseToken')
      const a = (await acquire(cleanTarget, { directory: path.join(root, 'artifact') })).artifact,
        r = await validate(a, { outputDirectory: path.join(root, 'validation') })
      expect(assertAutomaticProof(a, r.proof, target)).toBe(true)
      expect(() =>
        assertAutomaticProof(
          { ...a, provenance: { ...a.provenance, authoredReconstruction: true } },
          r.proof,
          target,
        ),
      ).toThrow('ORIGINAL_SOURCE')
      const bad = structuredClone(r.proof)
      bad.rows[0]!.originalComparison = 'not-verified'
      expect(() => assertAutomaticProof(a, bad, target)).toThrow('ORIGINAL_COMPARISON')
      const missing = structuredClone(r.proof)
      missing.rows[3] = missing.rows[2]!
      expect(() => assertAutomaticProof(a, missing, target)).toThrow('FRESH_VIEWPORT')
      expect(() =>
        assertAutomaticProof({ ...a, artifactSha256: '0'.repeat(64) }, r.proof, target),
      ).toThrow('ARTIFACT_SHA')
    } finally {
      await cleanup(root)
    }
  })
  it('Git push 이후에만ready를 보고하며 기존catalog를 merge하고 PNG/proof를 실제경로로 보존한다', async () => {
    const root = await fixture(),
      events: string[] = [],
      calls: Array<[string, Record<string, unknown>]> = []
    try {
      const report = await runAutomaticSelfHosting(
        { limit: 1, push: true },
        {
          root,
          env,
          git: gitMock(root, events),
          acquire,
          validate,
          dispatch: async () => {
            events.push('dispatch')
          },
          api: async (p: string, b: Record<string, unknown>) => {
            calls.push([p, b])
            if (p === '/claim') return { targets: [target] }
            events.push('report:' + b.state)
            return {
              candidateId: b.candidateId,
              state: b.state === 'failed' ? 'retryable' : b.state,
            }
          },
        },
      )
      expect(report.complete).toBe(true)
      expect(events).toEqual(['commit', 'push', 'report:ready', 'dispatch'])
      const catalog = JSON.parse(
        await readFile(path.join(root, 'apps/lab/server/automatedPreviewCatalog.json'), 'utf8'),
      )
      expect(catalog).toHaveProperty('keep-existing')
      const p = catalog[target.slug].publicationProof
      expect(p.commit).toBe(base)
      expect(p.sourceCandidateVersion).toBe(2)
      const proofBytes = await readFile(path.join(root, p.proofPath))
      expect(sha(proofBytes)).toBe(p.proofSha256)
      const proof = JSON.parse(proofBytes.toString())
      expect(proof.rows[0].local.samples[0].capture).toMatchObject({
        path: 'local-1280-800-1-0.png',
        storage: 'ephemeral-ci-private',
        dimensions: { width: 1280, height: 800 },
      })
      await expect(
        readFile(
          path.join(
            root,
            'docs/evidence/automatic-previews',
            target.slug,
            proof.version,
            'local-1280-800-1-0.png',
          ),
        ),
      ).rejects.toThrow()
      expect(proofBytes.toString()).not.toContain(root)
      expect(calls.find((c) => c[0] === '/report')[1].leaseToken).toBe(target.leaseToken)
    } finally {
      await cleanup(root)
    }
  })
  it('push실패는ready를 보고하지 않고 lease를failed로복구한다', async () => {
    const root = await fixture(),
      calls: Array<[string, Record<string, unknown>]> = []
    try {
      const report = await runAutomaticSelfHosting(
        { limit: 1, push: true },
        {
          root,
          env,
          git: gitMock(root, [], true),
          acquire,
          validate,
          dispatch: async () => {
            throw Error('must not dispatch')
          },
          api: async (p: string, b: Record<string, unknown>) => {
            calls.push([p, b])
            return p === '/claim'
              ? { targets: [target] }
              : { candidateId: b.candidateId, state: b.state === 'failed' ? 'retryable' : b.state }
          },
        },
      )
      expect(report.complete).toBe(false)
      expect(calls.some((c) => c[1].state === 'ready')).toBe(false)
      expect(calls.some((c) => c[1].state === 'failed')).toBe(true)
    } finally {
      await cleanup(root)
    }
  })
  it('publish는 실제checkout/base조상/proof/PNG/파일을 대조하고 서버를한명씩호출한다', async () => {
    const root = await fixture(),
      events: string[] = []
    try {
      const api = async (p: string, b: Record<string, unknown>) =>
        p === '/claim'
          ? { targets: [target] }
          : { candidateId: b.candidateId, state: b.state === 'failed' ? 'retryable' : b.state }
      await runAutomaticSelfHosting(
        { limit: 1, push: true },
        { root, env, git: gitMock(root, events), acquire, validate, api, dispatch: async () => {} },
      )
      const calls: Array<[string, Record<string, unknown>]> = []
      const git = async (args: string[]) =>
        args[0] === 'rev-parse'
          ? args[1] === '--show-toplevel'
            ? root
            : generated
          : args[0] === 'remote'
            ? 'https://github.com/hoseonkwak/animation-Ex.git'
            : ''
      const result = await publishAutomaticSelfHosting({
        root,
        env,
        git,
        api: async (p: string, b: Record<string, unknown>) => {
          calls.push([p, b])
          return p === '/ready'
            ? {
                items: [
                  {
                    candidateId: target.candidateId,
                    slug: target.slug,
                    version: 'a'.repeat(20),
                    commit: base,
                  },
                ],
              }
            : {
                items: [
                  {
                    candidateId: target.candidateId,
                    version: 'a'.repeat(20),
                    runtimeVerified: true,
                    alreadyPublished: false,
                  },
                ],
              }
        },
      })
      expect(result.complete).toBe(true)
      expect(calls.find((c) => c[0] === '/publish')[1]).toEqual({
        candidateIds: [target.candidateId],
      })
    } finally {
      await cleanup(root)
    }
  })
})

describe('coordinator 보류/복구 경계(mock만 사용, 실제 외부/Git 실행 없음)', () => {
  it('예상못한확보오류는blocked로숨기지않고failed와nonzero상태로기록한다', async () => {
    const root = await fixture(),
      reports: Record<string, unknown>[] = []
    try {
      const result = await runAutomaticSelfHosting(
        { limit: 1 },
        {
          root,
          env,
          git: gitMock(root, []),
          acquire: async () => {
            throw Object.assign(Error('do not expose private path'), { code: 'EIO' })
          },
          api: async (p: string, b: Record<string, unknown>) => {
            if (p === '/claim') return { targets: [target] }
            reports.push(b)
            return {
              candidateId: b.candidateId,
              state: b.state === 'failed' ? 'retryable' : b.state,
            }
          },
        },
      )
      expect(result.complete).toBe(false)
      expect(reports[0]).toMatchObject({ state: 'failed', failureCode: 'EIO' })
      expect(JSON.stringify(result)).not.toContain('private path')
    } finally {
      await cleanup(root)
    }
  })
  it('retryable항목을같은run에서재claim해도추가source요청없이lease정리후중단한다', async () => {
    const root = await fixture()
    let acquisitions = 0,
      claims = 0
    try {
      const result = await runAutomaticSelfHosting(
        { limit: 5 },
        {
          root,
          env,
          git: gitMock(root, []),
          acquire: async () => {
            acquisitions++
            return { status: 'held', code: 'SOURCE_TIMEOUT' }
          },
          api: async (p: string, b: Record<string, unknown>) => {
            if (p === '/claim') {
              claims++
              return {
                targets: [
                  { ...target, candidateVersion: claims + 1, leaseToken: 'lease-' + claims },
                ],
              }
            }
            return {
              candidateId: b.candidateId,
              state: b.state === 'failed' ? 'retryable' : b.state,
            }
          },
        },
      )
      expect(acquisitions).toBe(1)
      expect(claims).toBe(2)
      expect(result.targets[1]?.state).toBe('not-retried-in-same-run')
    } finally {
      await cleanup(root)
    }
  })
  it.each(['missing', 'crc', 'viewport'] as const)(
    'private PNG %s 오류는 ready·공용파일복사를막는다',
    async (failure) => {
      const root = await fixture(),
        reports: Record<string, unknown>[] = []
      try {
        const result = await runAutomaticSelfHosting(
          { limit: 1 },
          {
            root,
            env,
            git: gitMock(root, []),
            acquire,
            validate: async (
              a: Awaited<ReturnType<typeof acquire>>['artifact'],
              o: { outputDirectory: string },
            ) => {
              const v = await validate(a, o)
              if (failure === 'missing') await rm(v.thumbnailPath)
              else {
                const capture = v.proof.rows[0]!.local.samples[0]!.capture
                const bytes =
                  failure === 'viewport'
                    ? PNG.sync.write(new PNG({ width: 4, height: 4 }))
                    : Buffer.from('89504e470d0a1a0a0000000049454e44ae426082', 'hex')
                await writeFile(capture.path, bytes)
                capture.sha256 = sha(bytes)
                capture.bytes = bytes.length
                v.proof.rows[0]!.comparisons[0]!.localCaptureSha256 = sha(bytes)
                const raw = JSON.stringify(v.proof, null, 2) + '\n'
                await writeFile(v.proofPath, raw)
                v.proofSha256 = sha(raw)
              }
              return v
            },
            api: async (p: string, b: Record<string, unknown>) => {
              if (p === '/claim') return { targets: [target] }
              reports.push(b)
              return {
                candidateId: b.candidateId,
                state: b.state === 'failed' ? 'retryable' : b.state,
              }
            },
          },
        )
        expect(result.complete).toBe(false)
        expect(reports.some((r) => r.state === 'ready')).toBe(false)
        expect(result.counts.prepared).toBe(0)
      } finally {
        await cleanup(root)
      }
    },
  )
  it('새claim이없어도이미ready인배포묶음의실패한CI dispatch를복구한다', async () => {
    const root = await fixture()
    let dispatched = 0
    try {
      await writeFile(
        path.join(root, 'apps/lab/server/automatedPreviewCatalog.json'),
        JSON.stringify({
          [target.slug]: { version: 'a'.repeat(20), publicationProof: { commit: base } },
        }),
      )
      const result = await runAutomaticSelfHosting(
        { limit: 1, push: true },
        {
          root,
          env,
          git: gitMock(root, []),
          dispatch: async () => {
            dispatched++
          },
          api: async (p: string) =>
            p === '/claim'
              ? { targets: [] }
              : { items: [{ slug: target.slug, version: 'a'.repeat(20), commit: base }] },
        },
      )
      expect(result.complete).toBe(true)
      expect(result.ciDispatchForExistingReady).toBe(true)
      expect(dispatched).toBe(1)
    } finally {
      await cleanup(root)
    }
  })
})

describe('기존102개 bootstrap coordinator(mock API만)', () => {
  it('기록된102개의slug/canonical만50/50/2배치로보내며source·lease·원문필드는제외한다', async () => {
    const root = await fixture(),
      batches: Array<Array<Record<string, unknown>>> = []
    try {
      const relative = 'docs/evidence/DISCOVERY_PUBLICATION_2026-12-09.json'
      await mkdir(path.join(root, 'docs/evidence'), { recursive: true })
      await writeFile(
        path.join(root, relative),
        JSON.stringify({
          complete: true,
          newPublicEntriesVerified: 102,
          items: Array.from({ length: 102 }, (_, i) => ({
            slug: 'bootstrap-fixture-' + i,
            canonicalUrl: 'https://codepen.io/fixture/pen/ABC' + i,
            api: 200,
            previewKind: 'codepen',
            runtimeVerified: false,
            source: 'not-sent',
            externalId: 'not-sent',
            leaseToken: 'not-sent',
          })),
        }),
      )
      expect(parseAutomaticArguments(['bootstrap', '--file', relative]).command).toBe('bootstrap')
      const report = await bootstrapAutomaticSelfHosting(
        { file: relative },
        {
          root,
          env,
          git: async () => {
            throw Error('must not git')
          },
          api: async (p: string, b: { items: Array<{ slug: string; canonicalUrl: string }> }) => {
            expect(p).toBe('/bootstrap')
            batches.push(b.items)
            return { items: b.items.map((i) => ({ slug: i.slug, queued: true, reason: 'QUEUED' })) }
          },
        },
      )
      expect(report.complete).toBe(true)
      expect(batches.map((b) => b.length)).toEqual([50, 50, 2])
      expect(Object.keys(batches[0]![0]!)).toEqual(['slug', 'canonicalUrl'])
      expect(report.counts.bootstrapQueued).toBe(102)
      expect(report.counts.published).toBe(0)
      expect(JSON.stringify(report)).not.toContain('not-sent')
    } finally {
      await cleanup(root)
    }
  })
})

describe('sourceSignature의실행환경독립ASCII순서', () => {
  it('mixedcase와punctuation경로를locale순서가아닌codepoint순서로결합한다', async () => {
    const root = await fixture()
    try {
      const clean = { ...target }
      Reflect.deleteProperty(clean, 'leaseToken')
      const a = (await acquire(clean, { directory: path.join(root, 'artifact') })).artifact,
        r = await validate(a, { outputDirectory: path.join(root, 'validation') }),
        extra = ['/a.css', '/A.css', '/_.css', '/-a.css'].map((p) => ({
          path: p,
          sha256: sha(p),
          bytes: Buffer.byteLength(p),
          url: 'https://compiled.codepenusercontent.com' + p,
        }))
      a.provenance.sourceFiles.push(...extra)
      a.files.push(...extra.map(({ path, sha256, bytes }) => ({ path, sha256, bytes })))
      a.provenance.fileTransforms.push(
        ...extra.map((f) => ({
          path: f.path,
          sourceSha256: f.sha256,
          transformedSha256: f.sha256,
        })),
      )
      const ordered = [...a.provenance.sourceFiles].sort((l, q) =>
        l.path < q.path ? -1 : l.path > q.path ? 1 : 0,
      )
      expect(ordered.map((f) => f.path)).toEqual([
        '/-a.css',
        '/A.css',
        '/_.css',
        '/a.css',
        '/index.html',
      ])
      a.sourceSignature = sha(JSON.stringify(ordered.map(({ path, sha256 }) => ({ path, sha256 }))))
      a.artifactSha256 = sha(JSON.stringify(a.files))
      r.proof.sourceSignature = a.sourceSignature
      r.proof.artifactSha256 = a.artifactSha256
      for (const row of r.proof.rows) {
        row.sourceSignature = a.sourceSignature
        row.artifactSha256 = a.artifactSha256
        row.reference.responseBindings = ordered.map((f) => ({
          path: f.path,
          status: 200,
          url: f.url,
          sha256: f.sha256,
          expectedSha256: f.sha256,
        }))
      }
      expect(assertAutomaticProof(a, r.proof, target)).toBe(true)
      const localeSignature = sha(
        JSON.stringify(
          [...a.provenance.sourceFiles]
            .sort((l, q) => l.path.localeCompare(q.path, 'en'))
            .map(({ path, sha256 }) => ({ path, sha256 })),
        ),
      )
      expect(localeSignature).not.toBe(a.sourceSignature)
      expect(() =>
        assertAutomaticProof({ ...a, sourceSignature: localeSignature }, r.proof, target),
      ).toThrow('SOURCE_SIGNATURE_MISMATCH')
    } finally {
      await cleanup(root)
    }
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

describe('공식 index head envelope만 identity 비교에서 제외', () => {
  it('정확5개 플랫폼 노드와 실제 SDK hash가 결합된 원본 HTML만 허용한다', async () => {
    const root = await fixture()
    try {
      const clean = { ...target }
      Reflect.deleteProperty(clean, 'leaseToken')
      const a = (await acquire(clean, { directory: path.join(root, 'artifact') })).artifact,
        r = await validate(a, { outputDirectory: path.join(root, 'validation') }),
        proof = officialEnvelopeProof(r.proof, a.provenance.sourceFiles[0].sha256)
      expect(assertAutomaticProof(a, proof, target)).toBe(true)
      const iframe = structuredClone(proof)
      for (const row of iframe.rows) {
        const n = row.reference.responseBindings[0].normalization
        n.policy = 'official-codepen-iframe-head-envelope-v1'
        n.removedNodes = n.removedNodes.filter((x: { kind: string }) => x.kind === 'codepen-helper')
      }
      expect(assertAutomaticProof(a, iframe, target)).toBe(true)
      const two = structuredClone(iframe)
      two.rows[0].reference.responseBindings[0].normalization.removedNodes.push(
        proof.rows[0].reference.responseBindings[0].normalization.removedNodes[1],
      )
      expect(() => assertAutomaticProof(a, two, target)).toThrow(
        'REFERENCE_RESPONSE_HASH_BINDINGS_REQUIRED',
      )
      const body = structuredClone(iframe)
      body.rows[0].reference.responseBindings[0].normalization.normalizedActualSha256 = 'e'.repeat(
        64,
      )
      expect(() => assertAutomaticProof(a, body, target)).toThrow(
        'REFERENCE_RESPONSE_HASH_BINDINGS_REQUIRED',
      )
      const partialFive = structuredClone(iframe)
      partialFive.rows[0].reference.responseBindings[0].normalization.policy =
        'official-codepen-head-envelope-v1'
      expect(() => assertAutomaticProof(a, partialFive, target)).toThrow(
        'REFERENCE_RESPONSE_HASH_BINDINGS_REQUIRED',
      )

      for (const mutation of [
        'author-body',
        'sdk',
        'unknown-node',
        'css-normalization',
        'actual-sha',
      ]) {
        const bad = structuredClone(proof),
          row = bad.rows[0],
          binding = row.reference.responseBindings[0]
        if (mutation === 'author-body')
          binding.normalization.normalizedActualSha256 = 'e'.repeat(64)
        if (mutation === 'sdk') row.reference.platformResponses[0].sha256 = 'e'.repeat(64)
        if (mutation === 'unknown-node') binding.normalization.removedNodes[1].kind = 'author-meta'
        if (mutation === 'css-normalization')
          row.reference.responseBindings.push({ ...binding, path: '/main.css' })
        if (mutation === 'actual-sha') binding.sha256 = 'e'.repeat(64)
        expect(() => assertAutomaticProof(a, bad, target), mutation).toThrow(
          'REFERENCE_RESPONSE_HASH_BINDINGS_REQUIRED',
        )
      }
    } finally {
      await cleanup(root)
    }
  })
})

it('rejects unbound static/native display claims and extra native captures on legacy motion proof', async () => {
  const root = await fixture()
  try {
    const cleanTarget = { ...target }
    Reflect.deleteProperty(cleanTarget, 'leaseToken')
    const { artifact: a } = await acquire(cleanTarget, { directory: root })
    const r = await validate(a, { outputDirectory: path.join(root, 'validation') })
    for (const mutation of ['static', 'interactive', 'row-kind', 'extra-native']) {
      const bad = structuredClone(r.proof) as typeof r.proof & {
        displayKind?: string
        interactionProfile?: unknown
      }
      if (mutation === 'static' || mutation === 'interactive') bad.displayKind = mutation
      if (mutation === 'row-kind') Object.assign(bad.rows[0], { displayKind: 'static' })
      if (mutation === 'extra-native')
        Object.assign(bad.rows[0].local, {
          native: { captures: [{ path: 'extra.png', sha256: 'a'.repeat(64) }] },
        })
      expect(() => assertAutomaticProof(a, bad, target), mutation).toThrow(
        'UNBOUND_NATIVE_OR_STATIC_PROFILE',
      )
    }
  } finally {
    await cleanup(root)
  }
})

it('serializes catalog metadata with repository Prettier configuration and preserves parsed data', async () => {
  const catalog = {
    example: {
      version: 'a'.repeat(20),
      canonicalUrl: 'https://codepen.io/fixture/pen/ABC123',
      origins: [],
      entryDocument: 'index',
      files: ['/index.html', '/main.css', '/main.js'],
      publicationProof: {
        artifactSha256: 'b'.repeat(64),
        proofSha256: 'c'.repeat(64),
        sourceSignature: 'd'.repeat(64),
        files: [{ path: '/index.html', sha256: 'e'.repeat(64), bytes: 140 }],
      },
    },
  }
  const before = JSON.stringify(catalog),
    filepath = path.resolve('server/automatedPreviewCatalog.json'),
    configuration = await resolveConfig(filepath)
  const serialized = await serializeAutomatedPreviewCatalog(catalog)
  expect(await check(serialized.toString(), { ...configuration, filepath, parser: 'json' })).toBe(
    true,
  )
  expect(
    await check(JSON.stringify(catalog, null, 2) + '\n', {
      ...configuration,
      filepath,
      parser: 'json',
    }),
  ).toBe(false)
  expect(JSON.parse(serialized.toString())).toEqual(catalog)
  expect(JSON.stringify(catalog)).toBe(before)
})

it('formats the real push-path catalog without reformatting copied runtime or normalized proof bytes', async () => {
  const root = await fixture()
  try {
    const report = await runAutomaticSelfHosting(
      { limit: 1, push: true },
      {
        root,
        env,
        git: gitMock(root, []),
        acquire,
        validate: async (a, options) => {
          const result = await validate(a, options),
            proof = { ...result.proof, serializationProbe: ['keep', 'lines'] },
            bytes = JSON.stringify(proof, null, 2) + '\n'
          await writeFile(result.proofPath, bytes)
          return { ...result, proof, proofSha256: sha(bytes) }
        },
        dispatch: async () => {},
        api: async (endpoint: string, body: Record<string, unknown>) =>
          endpoint === '/claim'
            ? { targets: [target] }
            : { candidateId: body.candidateId, state: body.state },
      },
    )
    expect(report.counts.ready).toBe(1)
    const filepath = path.resolve('server/automatedPreviewCatalog.json'),
      configuration = await resolveConfig(filepath),
      catalog = await readFile(
        path.join(root, 'apps/lab/server/automatedPreviewCatalog.json'),
        'utf8',
      )
    expect(await check(catalog, { ...configuration, filepath, parser: 'json' })).toBe(true)
    const record = JSON.parse(catalog)[target.slug],
      runtime = await readFile(
        path.join(root, 'apps/lab/public/runtime', target.slug, record.version, 'index.html'),
      )
    expect(runtime.toString()).toBe('<html><body>mock source artifact</body></html>')
    expect(sha(runtime)).toBe(
      record.publicationProof.files.find((f: { path: string }) => f.path === '/index.html').sha256,
    )
    const proof = await readFile(path.join(root, record.publicationProof.proofPath))
    expect(sha(proof)).toBe(record.publicationProof.proofSha256)
    expect(await check(proof.toString(), { ...configuration, filepath, parser: 'json' })).toBe(
      false,
    )
  } finally {
    await cleanup(root)
  }
})
