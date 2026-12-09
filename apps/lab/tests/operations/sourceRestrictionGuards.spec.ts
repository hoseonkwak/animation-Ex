import { describe, expect, it } from 'vitest'
import {
  assertRestrictedSourcePlan,
  assertRestrictedRuntime,
  restrictedSources,
} from '../../scripts/source-restriction-guards.mjs'
const restriction = restrictedSources[0]!
function independent() {
  return {
    slug: restriction.slug,
    sourceCanonicalUrl: restriction.sourceCanonicalUrl,
    kind: 'authored',
    author: 'Kwak Motion Lab',
    sourceCodeCopied: false,
    referenceStatus: 'not-verified',
    files: ['/index.html', '/main.css', '/main.js'].map((path, index) => ({
      path,
      sha256: String(index + 1).repeat(64),
    })),
  }
}
describe('명시적 비상업 원문의 포트와 독립 저작 분리', () => {
  it('일반 소스를 임의로 차단하지 않는다', () =>
    expect(() => assertRestrictedSourcePlan({ slug: 'ordinary' })).not.toThrow())
  it('일반 MIT 추정보다 원문의 제한을 우선한다', () =>
    expect(() =>
      assertRestrictedSourcePlan({ ...independent(), kind: 'adapted-original' }),
    ).toThrow('INDEPENDENT_AUTHORSHIP'))
  it('독립 저작이라고 표시해도 원문 포장기를 섞으면 거절한다', () =>
    expect(() =>
      assertRestrictedSourcePlan({ ...independent(), existingVisualRepair: {} }),
    ).toThrow('INDEPENDENT_AUTHORSHIP'))
  it('복사하지 않은 별도 3파일 저작만 허용한다', () =>
    expect(() => assertRestrictedSourcePlan(independent())).not.toThrow())
  it('canonical URL을 다른 slug로 우회해도 포트를 막는다', () =>
    expect(() =>
      assertRestrictedSourcePlan({ ...independent(), slug: 'alias', kind: 'adapted-original' }),
    ).toThrow('INDEPENDENT_AUTHORSHIP'))
  it('원문 코드 해시 재사용을 막는다', () => {
    const p = independent()
    p.files[0]!.sha256 = restriction.excludedHashes[0]!
    expect(() => assertRestrictedSourcePlan(p)).toThrow('INDEPENDENT_FILES_REQUIRED')
  })
  it('미등록 예제라도 실행 HTML의 명시적 비상업 header는 거절한다', () =>
    expect(() =>
      assertRestrictedRuntime(
        'new-source',
        {},
        '<script>/* License: You can remix, adapt, and build upon my code non-commercially. */</script>',
      ),
    ).toThrow('RESTRICTIVE_SOURCE_HEADER'))
  it('새 파일 사이에 제한 원본 에셋을 재유입하면 거절한다', () =>
    expect(() =>
      assertRestrictedRuntime(
        restriction.slug,
        {
          reconstruction: independent(),
          provenance: { sourceCodeCopied: false },
          hashes: [{ sha256: restriction.excludedHashes[2] }],
        },
        '<html>independent</html>',
      ),
    ).toThrow('SOURCE_OR_ASSET_REINTRODUCED'))
  it('자체 실행 출력을 허용하면서 원본 비교 성공으로 바꾸지 않는다', () =>
    expect(() =>
      assertRestrictedRuntime(
        restriction.slug,
        { reconstruction: independent(), provenance: { sourceCodeCopied: false }, hashes: [] },
        '<html>independent</html>',
      ),
    ).not.toThrow())
})
