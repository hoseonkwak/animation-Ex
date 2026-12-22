// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { classifyCode } from '../../src/shared/codeClassification'
import {
  applyReviewedCodeMetadata,
  applyReviewedReconstructionMetadata,
} from '../../server/reviewedCodeMetadata'
import reconstructionMetadata from '../../server/reviewedReconstructionMetadata.json'
import tooltip from '../../server/reviewedTooltip.json'
import { resolveAutomaticProfileForValidation } from '../../scripts/automatic-interaction-profile-registry.mjs'
import reconstructedCatalog from '../../server/reconstructedPreviewCatalog.json'
import { readFileSync } from 'node:fs'
import path from 'node:path'
const target = {
  slug: 'pen-01m9csrb80xcptz0wg6688h5yy',
  canonicalUrl: 'https://codepen.io/editor/chriscoyier/pen/019f0216-9cdd-7bc3-8ecd-1934f4a3edd8',
  sourceSignature: 'dbc5ea5b4d5a353f7433245ee909ab3f4fb6486d67e38f44c346480b18330a04',
}
describe('개별 코드 검수의 분류·제목 결합', () => {
  it('툴팁은 원본 서명, 표시 순서와 닫힌 상태를 검증한다', () => {
    const base = classifyCode([])
    expect(applyReviewedCodeMetadata(base, tooltip)).toMatchObject({
      section: 'button',
      suggestedTitle: '첫 호버에만 지연을 주는 CSS 버튼 툴팁',
    })
    const changed = { ...tooltip, sourceSignature: '0'.repeat(64) }
    expect(applyReviewedCodeMetadata(base, changed)).toBe(base)
    expect(resolveAutomaticProfileForValidation(changed).status).toBe('held')
    const result = resolveAutomaticProfileForValidation(tooltip)
    expect(result.policyId).toBe(tooltip.policyId)
    const rows = ['rest', 'first', 'neighbour', 'leave'].map((name, i) => ({
      name,
      visible: true,
      labels: [[], ['Bright Anvil Forge'], ['Nornir'], []][i],
    }))
    const verify = () => result.handler.assertObservations(result.profile.id, rows)
    expect(verify()).toBe(true)
    rows[3]!.labels = ['Nornir']
    expect(verify).toThrow('TOOLTIP_BEHAVIOR_MISMATCH')
  })
  it('재구성 분류 목록은 실제 배포 카탈로그의 동일 canonical·버전·저작 서명에만 연결된다', () => {
    const release = JSON.parse(
      readFileSync(
        path.resolve('../../docs/evidence/SELF_HOSTED_RECONSTRUCTION_RELEASE.json'),
        'utf8',
      ),
    )
    const staticRelease = JSON.parse(
      readFileSync(
        path.resolve('../../docs/evidence/SELF_HOSTED_ADAPTED_STATIC_RELEASE.json'),
        'utf8',
      ),
    )
    for (const [slug, entry] of Object.entries(reconstructionMetadata)) {
      const snapshot = (
        reconstructedCatalog as Record<string, { canonicalUrl: string; version: string }>
      )[slug]
      expect(snapshot).toBeDefined()
      expect(snapshot).toMatchObject({ canonicalUrl: entry.canonicalUrl, version: entry.version })
      const staticProof = staticRelease.items.find((item: { slug: string }) => item.slug === slug)
      if (staticProof)
        expect(staticProof).toMatchObject({
          version: entry.version,
          sourceSignature: entry.sourceSignature,
          displayKind: 'static',
          staticRenderPassed: true,
          originalComparison: 'not-verified',
        })
      else
        expect(release.items.find((item: { slug: string }) => item.slug === slug)).toMatchObject({
          version: entry.version,
          reconstruction: { sourceSignature: entry.sourceSignature },
          runtime: 'passed',
          reconstructionPassed: true,
          repeatValidation: { passed: true },
        })
      const base = classifyCode([])
      expect(
        applyReviewedReconstructionMetadata(base, {
          slug,
          canonicalUrl: entry.canonicalUrl,
          version: entry.version,
        }),
      ).toMatchObject({ section: entry.section, suggestedTitle: entry.title })
      expect(
        applyReviewedReconstructionMetadata(base, {
          slug,
          canonicalUrl: entry.canonicalUrl,
          version: 'changed',
        }),
      ).toBe(base)
    }
  })
  it('확인한 정확한 소스에만 코드 검수한 제목과 카테고리를 부여한다', () => {
    const result = applyReviewedCodeMetadata(classifyCode([]), target)
    expect(result).toMatchObject({
      section: 'graphics',
      suggestedTitle: 'CSS 레이어 우선순위 비교',
      basis: 'source-bound-reviewed-code',
      unresolvedReason: null,
    })
    expect(result.tags).toContainEqual(
      expect.objectContaining({ axis: 'section', key: 'graphics' }),
    )
  })
  it.each(['slug', 'canonicalUrl', 'sourceSignature'] as const)(
    '%s 불일치면 검수한 다른 코드를 오분류하지 않는다',
    (field) => {
      const base = classifyCode([])
      expect(applyReviewedCodeMetadata(base, { ...target, [field]: 'changed' })).toBe(base)
    },
  )
})
