// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { verifiedAuthoredFeatureRuns } from '../../scripts/authored-feature-proof.mjs'
describe('동일 아티팩트의 병렬 기능 검증 재사용', () => {
  const identity = {
    slug: 'sample',
    version: 'v1',
    sourceSignature: 'source',
    artifactSha256: 'artifact',
  }
  const viewport = { width: 390, height: 844 }
  const base = {
    ...identity,
    ...viewport,
    passed: true,
    errors: [],
    overflow: false,
    sandbox: 'allow-scripts',
    check: 'todo-add-complete-remove',
    firstCaptureSha256: 'a'.repeat(64),
    afterCaptureSha256: 'b'.repeat(64),
  }
  const proof = {
    complete: true,
    items: [
      { ...base, run: 1 },
      { ...base, run: 2 },
    ],
  }
  it('두 번의 실제 입력과 변화 캡처를 정확한 코드·화면 크기에만 연결한다', () => {
    expect(verifiedAuthoredFeatureRuns(proof, identity, viewport)).toHaveLength(2)
    expect(
      verifiedAuthoredFeatureRuns(proof, { ...identity, version: 'different' }, viewport),
    ).toBeNull()
    expect(
      verifiedAuthoredFeatureRuns(proof, { ...identity, artifactSha256: 'changed' }, viewport),
    ).toBeNull()
    expect(verifiedAuthoredFeatureRuns(proof, identity, { width: 1280, height: 800 })).toBeNull()
  })
  it('한 번만 실행·오류·공개 권한 확대·변화 없는 캡처·미완료를 거부한다', () => {
    for (const patch of [
      { errors: ['error'] },
      { overflow: true },
      { sandbox: 'allow-scripts allow-same-origin' },
      { afterCaptureSha256: 'a'.repeat(64) },
    ])
      expect(
        verifiedAuthoredFeatureRuns(
          { complete: true, items: proof.items.map((row) => ({ ...row, ...patch })) },
          identity,
          viewport,
        ),
      ).toBeNull()
    expect(
      verifiedAuthoredFeatureRuns({ complete: true, items: [proof.items[0]] }, identity, viewport),
    ).toBeNull()
    expect(
      verifiedAuthoredFeatureRuns({ ...proof, complete: false }, identity, viewport),
    ).toBeNull()
  })
})
