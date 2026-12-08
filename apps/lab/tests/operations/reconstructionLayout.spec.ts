// @vitest-environment node
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { injectReconstructionLayout } from '../../scripts/reconstruction-layout.mjs'

describe('재구성 고정 폭 아트워크의 모바일 맞춤', () => {
  it('검사 후보를 원본 파일 서명과 수선 코드 및 실제 경계에 결합한다', () => {
    const plan = JSON.parse(
      readFileSync(
        path.resolve('../../docs/evidence/SELF_HOSTED_PARALLEL_RESPONSIVE_PLAN.json'),
        'utf8',
      ),
    )
    const sources = JSON.parse(
      readFileSync(
        path.resolve('../../docs/evidence/SELF_HOSTED_CATALOG_ACQUISITION.json'),
        'utf8',
      ),
    )
    const moduleBytes = readFileSync(
      path.resolve('scripts/reconstruction-layout.mjs'),
      'utf8',
    ).replaceAll('\r\n', '\n')
    const hash = (text: string) => createHash('sha256').update(text).digest('hex')
    expect(plan.complete).toBe(true)
    expect(plan.inspectionOnly).toBe(true)
    expect(plan.moduleSha256).toBe(hash(moduleBytes))
    expect(plan.items.length).toBe(plan.eligibleForRootVerification)
    expect(new Set(plan.items.map((item: { slug: string }) => item.slug)).size).toBe(
      plan.items.length,
    )
    for (const item of plan.items) {
      const source = sources.items.find((entry: { slug: string }) => entry.slug === item.slug)
      expect(item.sourceSignature).toBe(
        hash(
          JSON.stringify(
            source.files.map(({ path, sha256 }: { path: string; sha256: string }) => ({
              path,
              sha256,
            })),
          ),
        ),
      )
      expect(item.layoutRepair).toEqual({
        strategy: 'fit-design-canvas-v1',
        moduleSha256: plan.moduleSha256,
      })
      expect(item.referenceStatus).toBe('not-verified')
      expect(item.inspection.fit.errors).toEqual([])
      expect(item.inspection.fit.blockedCodepen).toEqual([])
      expect(item.inspection.fit.brokenImages).toEqual([])
      expect(item.inspection.fit.scrollWidth).toBeLessThanOrEqual(392)
      expect(item.inspection.fit.left).toBeGreaterThanOrEqual(-2)
      expect(item.inspection.fit.right).toBeLessThanOrEqual(392)
    }
  })

  it('본문 순서·원본 스타일·스크립트를 유지하고 head에만 수선 코드를 추가한다', () => {
    const body =
      '<body><main class="scene"><button>Play</button><div>Artwork</div></main><script>document.body.dataset.original="yes"</script></body>'
    const head = '<head><style>.scene>:last-child{color:purple}</style></head>'
    const source = '<!doctype html><html>' + head + body + '</html>'
    const output = injectReconstructionLayout(source)
    expect(output.slice(output.indexOf('<body>'))).toBe(body + '</html>')
    expect(output).toContain('<style>.scene>:last-child{color:purple}</style>')
    expect(output.indexOf('data-motion-layout=')).toBeLessThan(output.indexOf('</head>'))
    expect(output).toContain("addEventListener('DOMContentLoaded'")
    expect(output).not.toMatch(/setProperty\(['"]overflow/)
    expect(output).not.toContain('allow-same-origin')
    expect(output).not.toContain('unsafe-eval')
  })
  it('허용하지 않은 배치 전략은 조용히 적용하지 않는다', () => {
    expect(() => injectReconstructionLayout('<html></html>', 'hide-overflow')).toThrow(
      'UNSUPPORTED_RECONSTRUCTION_LAYOUT',
    )
  })
})
