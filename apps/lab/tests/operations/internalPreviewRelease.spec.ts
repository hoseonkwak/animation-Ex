// @vitest-environment node
import { readFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { describe, it, expect } from 'vitest'
import catalog from '../../server/internalPreviewCatalog.json'
import { mediaCapturesMatch } from '../../scripts/preview-media.mjs'

describe('공개 자체 실행 배포물의 검증 게이트', () => {
  it('실행·화면 비교를 통과한 버전의 실제 파일 해시와 라이선스를 보존한다', () => {
    const report = JSON.parse(
      readFileSync(path.resolve('../../docs/evidence/SELF_HOSTED_RELEASE_2026-11-18.json'), 'utf8'),
    )
    expect(report.complete).toBe(true)
    const expansionPath = path.resolve('../../docs/evidence/SELF_HOSTED_CATALOG_RELEASE.json')
    const expansion = existsSync(expansionPath)
      ? JSON.parse(readFileSync(expansionPath, 'utf8'))
      : { complete: false, items: [] }
    const quarantine = JSON.parse(
      readFileSync(path.resolve('../../docs/evidence/SELF_HOSTED_TRIAL_QUARANTINE.json'), 'utf8'),
    )
    const legacyQuarantine = JSON.parse(
      readFileSync(
        path.resolve(
          '../../docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_QUARANTINE_2026-12-09.json',
        ),
        'utf8',
      ),
    )
    expect(legacyQuarantine.complete).toBe(true)
    const blockedVersions = [...quarantine.items, ...legacyQuarantine.items]
    const reports = [report, ...(expansion.complete ? [expansion] : [])]
    const allPassed = reports
      .flatMap((proof) => proof.items)
      .filter(
        (item: { slug: string; version: string; runtime: string; visual: string }) =>
          item.runtime === 'passed' && item.visual === 'passed',
      )
    // Preserve exact correspondence: every approved slug must be in the catalog,
    // and every catalog file must match the newest passed proof for that slug.
    const ready = [
      ...new Map(allPassed.map((item: { slug: string }) => [item.slug, item])).values(),
    ].filter(
      (item: { slug: string; version: string }) =>
        !blockedVersions.some(
          (entry: { slug: string; version: string }) =>
            entry.slug === item.slug && entry.version === item.version,
        ),
    )
    expect(Object.keys(catalog).sort()).toEqual(
      ready.map((item: { slug: string }) => item.slug).sort(),
    )
    expect(ready.length).toBeGreaterThan(0)
    for (const [slug, record] of Object.entries(catalog)) {
      const proof = ready.find((item: { slug: string }) => item.slug === slug)
      expect(record.version).toBe(proof.version)
      for (const view of proof.views) {
        if (proof.mediaValidator) {
          expect(proof.repeatValidation?.passed, slug).toBe(true)
          expect(proof.repeatValidation.version).toBe(proof.version)
          expect(proof.repeatValidation.clockMode).toBe(proof.clockMode ?? 'fast-forward')
          expect(proof.repeatValidation.artifactSha256).toBe(proof.artifactSha256)
          expect(view.mediaMatched, slug).toBe(true)
          expect(Object.keys(view.mediaFrames.local).sort()).toEqual(['2500', '3000'])
          expect(mediaCapturesMatch(view.mediaFrames.local, view.mediaFrames.original), slug).toBe(
            true,
          )
        }
        if (!view.horizontalPan) continue
        expect(view.horizontalPan.passed, slug).toBe(true)
        if (view.horizontalPan.local.maximum > 2) {
          expect(view.horizontalPan.local.after).toBeGreaterThan(view.horizontalPan.local.before)
          expect(view.horizontalPan.differingPixelRatio).toBeLessThanOrEqual(0.05)
          expect(view.captureSha256.localPanned).toMatch(/^[a-f0-9]{64}$/)
          expect(view.captureSha256.originalPanned).toMatch(/^[a-f0-9]{64}$/)
        }
      }
      for (const file of proof.files) {
        const bytes = readFileSync(path.join('public/runtime', slug, record.version, file.path))
        expect(createHash('sha256').update(bytes).digest('hex'), slug + file.path).toBe(file.sha256)
      }
      const license = readFileSync(
        path.join('public/runtime', slug, record.version, 'LICENSE.txt'),
        'utf8',
      )
      expect(license).toContain(record.canonicalUrl)
      expect(license).toContain('MIT License')
      const thumbnail = readFileSync(
        path.join('public/self-hosted-thumbnails', `${slug}-${record.version}.png`),
      )
      expect(createHash('sha256').update(thumbnail).digest('hex')).toBe(
        proof.views.find((view: { width: number }) => view.width === 1280).captureSha256.local,
      )
    }
  }, 120_000)
})
