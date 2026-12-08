// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { assertReconstructionMetadata } from '../../scripts/deployable-assets.mjs'

describe('재구성 출처 메타데이터 발행 계약', () => {
  const canonical = 'https://codepen.io/creator/pen/example'
  const metadata = {
    decision: 'D-080',
    referenceStatus: 'not-verified',
    sourceCanonicalUrl: canonical,
  }
  it('원본 미검증과 정확한 원본 출처를 명시한 패키지만 허용한다', () => {
    expect(() => assertReconstructionMetadata(metadata, canonical)).not.toThrow()
    for (const invalid of [
      null,
      { decision: 'D-080', plan: metadata },
      { ...metadata, referenceStatus: 'verified' },
      { ...metadata, sourceCanonicalUrl: 'https://codepen.io/other/pen/different' },
    ])
      expect(() => assertReconstructionMetadata(invalid, canonical)).toThrow(
        'RECONSTRUCTION_METADATA_CONTRACT_MISMATCH',
      )
  })
})
