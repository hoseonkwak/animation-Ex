// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { offlineControlsV21Metadata } from '../../scripts/offline-controls-v21.mjs'
import { assertOfflineReconstructionMetadata } from '../../scripts/audit-offline-controls-metadata.mjs'

const canonicalUrl = 'https://codepen.io/example/pen/fixture'
const plan = {
  slug: 'fixture',
  kind: 'adapted-original',
  referenceStatus: 'not-verified',
  sourceCanonicalUrl: canonicalUrl,
  sourceSignature: 'a'.repeat(64),
}

describe('offline v21 메타데이터 공개 계약', () => {
  it('실행 성공과 독립적으로 필수 provenance 키를 최상위에 기록한다', () => {
    const metadata = offlineControlsV21Metadata(plan, canonicalUrl, { removedScripts: [] })
    expect(metadata).toMatchObject({
      decision: 'D-080',
      kind: 'adapted-original',
      referenceStatus: 'not-verified',
      sourceCanonicalUrl: canonicalUrl,
      sourceSignature: plan.sourceSignature,
      contributionAuthor: 'Kwak Motion Lab',
      contributionLicense: 'MIT',
    })
    expect(() => assertOfflineReconstructionMetadata(metadata, plan, canonicalUrl)).not.toThrow()
  })

  it('plan 내부에만 provenance가 있는 종전 형식은 공개 계약을 통과시키지 않는다', () => {
    expect(() =>
      assertOfflineReconstructionMetadata({ decision: 'D-080', plan }, plan, canonicalUrl),
    ).toThrow('OFFLINE_TOP_LEVEL_METADATA_CONTRACT_FAILED')
  })

  it('원본 canonical 또는 source signature가 일치하지 않으면 생성/감사를 거부한다', () => {
    expect(() => offlineControlsV21Metadata(plan, 'https://example.com/changed', {})).toThrow(
      'OFFLINE_V21_METADATA_CONTRACT',
    )
    const metadata = offlineControlsV21Metadata(plan, canonicalUrl, {})
    expect(() =>
      assertOfflineReconstructionMetadata(
        { ...metadata, sourceSignature: 'b'.repeat(64) },
        plan,
        canonicalUrl,
      ),
    ).toThrow('OFFLINE_TOP_LEVEL_METADATA_CONTRACT_FAILED')
    expect(() =>
      assertOfflineReconstructionMetadata(
        { ...metadata, sourceSignature: undefined },
        { ...plan, sourceSignature: undefined },
        canonicalUrl,
      ),
    ).toThrow('OFFLINE_TOP_LEVEL_METADATA_CONTRACT_FAILED')
  })
})
