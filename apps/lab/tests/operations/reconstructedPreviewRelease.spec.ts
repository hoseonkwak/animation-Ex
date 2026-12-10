import { runtimeDocumentMatches } from '../../scripts/runtime-surface-capture.mjs'
// @vitest-environment node
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { describe, it, expect } from 'vitest'
import catalog from '../../server/reconstructedPreviewCatalog.json'
import originals from '../../server/internalPreviewCatalog.json'
import { verifiedAuthoredFeatureRuns } from '../../scripts/authored-feature-proof.mjs'
import { mergeLegacy74FeatureProofs } from '../../scripts/prepare-legacy74-controls.mjs'
import { mergeLegacy74StarsFeatureProofs } from '../../scripts/prepare-legacy74-stars.mjs'
import { mergeLegacy74SecondFeatureProofs } from '../../scripts/prepare-legacy74-controls-v2.mjs'
import { mergeLegacy74ThirdFeatureProofs } from '../../scripts/prepare-legacy74-controls-v3.mjs'
import { mergeLegacy74FourthFeatureProofs } from '../../scripts/prepare-legacy74-controls-v4.mjs'
import { mergeLegacy74FifthFeatureProofs } from '../../scripts/prepare-legacy74-controls-v5.mjs'
import { mergeLegacy74SixthFeatureProofs } from '../../scripts/prepare-legacy74-controls-v6.mjs'
import { mergeLegacy74SeventhFeatureProofs } from '../../scripts/prepare-legacy74-controls-v7.mjs'
import { mergeLegacy74EighthFeatureProofs } from '../../scripts/prepare-legacy74-controls-v8.mjs'
import { mergeLegacy74NinthFeatureProofs } from '../../scripts/prepare-legacy74-controls-v9.mjs'
import { mergeLegacy74TenthFeatureProofs } from '../../scripts/prepare-legacy74-controls-v10.mjs'
import { prepareLegacy74FixedFontStatic } from '../../scripts/prepare-legacy74-fixed-font-static.mjs'
import { auditAdaptedStaticPublicProof } from '../../scripts/adapted-static-public-proof.mjs'

describe('재구성 예제의 독립 실행 검증', () => {
  it('원본 비교 성공으로 오인하지 않고 반복 통과한 동일 파일만 제공한다', async () => {
    const report = JSON.parse(
      readFileSync(
        path.resolve('../../docs/evidence/SELF_HOSTED_RECONSTRUCTION_RELEASE.json'),
        'utf8',
      ),
    )
    const previousSemantic = await mergeLegacy74SecondFeatureProofs(
      await mergeLegacy74StarsFeatureProofs(
        await mergeLegacy74FeatureProofs(
          JSON.parse(
            readFileSync(
              path.resolve('../../docs/evidence/SELF_HOSTED_AUTHORED_BEHAVIOR_2026-12-08.json'),
              'utf8',
            ),
          ),
          path.resolve('.'),
        ),
        path.resolve('.'),
      ),
      path.resolve('.'),
    )
    const fourthSemantic = await mergeLegacy74FourthFeatureProofs(
      await mergeLegacy74ThirdFeatureProofs(previousSemantic, path.resolve('.')),
      path.resolve('.'),
    )
    const sixthSemantic = await mergeLegacy74SixthFeatureProofs(
      await mergeLegacy74FifthFeatureProofs(fourthSemantic, path.resolve('.')),
      path.resolve('.'),
    )
    const seventhSemantic = await mergeLegacy74SeventhFeatureProofs(
      sixthSemantic,
      path.resolve('.'),
    )
    const ninthSemantic = await mergeLegacy74NinthFeatureProofs(
      await mergeLegacy74EighthFeatureProofs(seventhSemantic, path.resolve('.')),
      path.resolve('.'),
    )
    const semantic = await mergeLegacy74TenthFeatureProofs(ninthSemantic, path.resolve('.'))
    const staticRelease = JSON.parse(
      readFileSync(
        path.resolve('../../docs/evidence/SELF_HOSTED_ADAPTED_STATIC_RELEASE.json'),
        'utf8',
      ),
    )
    expect(staticRelease).toMatchObject({
      complete: true,
      decision: 'D-088',
      motionValidationPerformed: false,
      pngBytesRecheckedByCI: false,
      originalComparison: 'not-verified',
    })
    const { artifacts: staticArtifacts } = await prepareLegacy74FixedFontStatic({
      root: path.resolve('.'),
      stage: path.resolve('.wrangler/adapted-static-ci-audit'),
    })
    expect(report.complete).toBe(true)
    const approved = report.items.filter(
      (item: {
        runtime: string
        reconstructionPassed?: boolean
        repeatValidation?: { passed: boolean }
      }) => item.runtime === 'passed' && item.reconstructionPassed && item.repeatValidation?.passed,
    )
    expect(Object.keys(catalog).sort()).toEqual(
      [...approved, ...staticRelease.items].map((item: { slug: string }) => item.slug).sort(),
    )
    for (const [slug, record] of Object.entries(catalog)) {
      expect(Object.hasOwn(originals, slug)).toBe(false)
      const staticRow = staticRelease.items.find((item: { slug: string }) => item.slug === slug)
      if (staticRow) {
        const artifact = staticArtifacts.find((item: { slug: string }) => item.slug === slug)
        expect(artifact).toBeDefined()
        const bytes = readFileSync(path.resolve('../..', staticRow.publicProofPath))
        expect(createHash('sha256').update(bytes).digest('hex')).toBe(staticRow.publicProofSha256)
        const publicProof = JSON.parse(bytes.toString('utf8'))
        expect(record).toMatchObject({
          version: staticRow.version,
          displayKind: 'static',
          origins: [],
          reconstruction: {
            kind: 'adapted-original',
            referenceStatus: 'not-verified',
            sourceCodeCopied: true,
          },
        })
        expect(staticRow).toMatchObject({
          staticRenderPassed: true,
          originalComparison: 'not-verified',
        })
        expect(staticRow).not.toHaveProperty('activityObserved')
        const audited = await auditAdaptedStaticPublicProof(
          { ...artifact, directory: path.resolve('public/runtime', slug, record.version) },
          publicProof,
          { preparedProofSha256: staticRow.preparedProofSha256 },
        )
        expect(audited).toMatchObject({
          status: 'audited',
          rows: 4,
          captures: 12,
          publishedFileBytesVerified: true,
          privateCaptureBytesVerified: false,
        })
        const thumbnail = readFileSync(path.join('public', staticRow.thumbnail.path))
        expect(createHash('sha256').update(thumbnail).digest('hex')).toBe(
          staticRow.thumbnail.sha256,
        )
        continue
      }
      const proof = approved.find((item: { slug: string }) => item.slug === slug)
      expect([
        'reconstruction-dual-viewport-activity-v4',
        'reconstruction-dual-viewport-activity-v7',
        'reconstruction-dual-viewport-activity-v8',
        'authored-feature-probe-real-clock-v1',
        'reconstruction-feature-probe-real-clock-v2',
        'reconstruction-feature-probe-real-clock-v3',
        'reconstruction-feature-probe-real-clock-v4',
        'reconstruction-feature-probe-real-clock-v5',
        'reconstruction-feature-probe-real-clock-v6',
      ]).toContain(proof.validator)
      expect(proof.referenceComparison).toBe('not-verified')
      expect(proof.visual).toBe('not-applicable')
      expect(record.version).toBe(proof.version)
      expect(record.reconstruction.referenceStatus).toBe('not-verified')
      expect(record.reconstruction.label).toBe('재구성 예제')
      expect(proof.repeatValidation).toMatchObject({
        passed: true,
        version: proof.version,
        artifactSha256: proof.artifactSha256,
      })
      expect(proof.views.map((v: { width: number }) => v.width).sort()).toEqual([1280, 390].sort())
      for (const view of proof.views) {
        expect(view.runtimePassed).toBe(true)
        expect(view.visualPassed).toBe(false)
        expect(view.localErrors).toEqual([])
        expect(view.blockedCodepen).toEqual([])
        expect(view.activityObserved).toBe(true)
        if (proof.validator === 'reconstruction-feature-probe-real-clock-v6') {
          expect(runtimeDocumentMatches(view.documentUrl, view.expectedDocumentUrl)).toBe(true)
          expect(new URL(view.expectedDocumentUrl).pathname).toBe(
            '/runtime/' +
              slug +
              '/' +
              record.version +
              '/' +
              (Reflect.get(record, 'entryDocument') === 'directory' ? '' : 'index.html'),
          )
        }
        if (
          [
            'reconstruction-feature-probe-real-clock-v5',
            'reconstruction-feature-probe-real-clock-v6',
          ].includes(proof.validator)
        ) {
          expect(proof.maximumAdditionalSurfaceWaitMs).toBe(1400)
          expect(view.surfaceCaptures.length).toBeGreaterThan(0)
          expect(view.surfaceCaptures.length).toBeLessThanOrEqual(5)
          expect(view.surfaceCaptures.at(-1).foregroundPixelsAtLeast).toBeGreaterThanOrEqual(32)
          expect(view.surfaceCaptures.at(-1).captureSha256).toBe(view.captureSha256.local)
        }
        if (
          [
            'authored-feature-probe-real-clock-v1',
            'reconstruction-feature-probe-real-clock-v2',
            'reconstruction-feature-probe-real-clock-v3',
            'reconstruction-feature-probe-real-clock-v4',
            'reconstruction-feature-probe-real-clock-v5',
            'reconstruction-feature-probe-real-clock-v6',
          ].includes(proof.validator)
        ) {
          expect(proof.clockMode).toBe('real-clock')
          expect(proof.repeatValidation.independentRuns).toEqual([1, 2])
          expect(view.featureRuns).toEqual(
            verifiedAuthoredFeatureRuns(
              semantic,
              {
                slug,
                version: proof.version,
                artifactSha256: proof.artifactSha256,
                sourceSignature: proof.reconstruction.sourceSignature,
              },
              view,
            ),
          )
          expect(view.featureRuns).toHaveLength(2)
          expect(view.captureSha256.featureBefore).toMatch(/^[a-f0-9]{64}$/)
          expect(view.captureSha256.featureAfter).not.toBe(view.captureSha256.featureBefore)
        } else {
          expect(
            Math.max(view.activity, view.inputActivity, view.scrollActivity ?? 0),
          ).toBeGreaterThanOrEqual(0.00002)
          expect(view.captureSha256.localSecond).toMatch(/^[a-f0-9]{64}$/)
          expect(view.captureSha256.localInput).toMatch(/^[a-f0-9]{64}$/)
        }
      }
      for (const file of proof.files) {
        const bytes = readFileSync(path.join('public/runtime', slug, record.version, file.path))
        expect(createHash('sha256').update(bytes).digest('hex'), slug + file.path).toBe(file.sha256)
      }
      if (record.reconstruction.kind === 'authored') {
        const behavior = semantic
        expect(behavior.complete).toBe(true)
        for (const width of [1280, 390])
          expect(
            behavior.items.find(
              (item: { slug: string; version: string; width: number }) =>
                item.slug === slug && item.version === record.version && item.width === width,
            ),
          ).toMatchObject({
            passed: true,
            sourceSignature: proof.reconstruction.sourceSignature,
            errors: [],
          })
      }
      const directory = path.join('public/runtime', slug, record.version)
      const reconstruction = JSON.parse(
        readFileSync(path.join(directory, 'RECONSTRUCTION.json'), 'utf8'),
      )
      expect(reconstruction).toMatchObject({
        decision: 'D-080',
        referenceStatus: 'not-verified',
        sourceCanonicalUrl: record.canonicalUrl,
      })
      expect(readFileSync(path.join(directory, 'LICENSE.txt'), 'utf8')).toContain(
        record.canonicalUrl,
      )
      const thumbnail = readFileSync(
        path.join('public/self-hosted-thumbnails', `${slug}-${record.version}.png`),
      )
      expect(createHash('sha256').update(thumbnail).digest('hex')).toBe(
        proof.views.find((v: { width: number }) => v.width === 1280).captureSha256.local,
      )
    }
  }, 120000)
})
