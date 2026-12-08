// @vitest-environment node
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { repairOfflineControlsV9Html } from '../../scripts/offline-controls-v9.mjs'
const prefix = '/runtime/fixture/version',
  hash = (code: string) => createHash('sha256').update(code).digest('hex')
describe('명시적인 로컬 폼 컨트롤러 v9', () => {
  it('기존 컨트롤러의 정확한 바이트만 교체하고 입력이 바뀌면 거부한다', () => {
    const code = 'unavailableOriginalController();',
      html =
        '<html><head></head><body class="fixture"><script id="rendered-js">' +
        code +
        '</script></body></html>'
    const repair = {
      sourceGuard: 'fixture',
      nativePassword: true,
      originalControllerSha256: hash(code),
    }
    const result = repairOfflineControlsV9Html(html, repair, prefix)
    expect(result.html).not.toContain(code)
    expect(result.html).toContain("input.addEventListener('input', update)")
    expect(result.html).not.toContain('new Function')
    expect(() =>
      repairOfflineControlsV9Html(html.replace(code, 'changedController();'), repair, prefix),
    ).toThrow('OFFLINE_V9_CONTROLLER_CHANGED')
  })
  it('미확보 데이터 API를 호출하지 않고 로컬 샘플임을 화면에 명시한다', () => {
    const code = 'fetch("https://unavailable.example/tasks")',
      html =
        '<html><head><script src="https://old.example/angular.min.js"></script></head><body class="fixture"><script id="rendered-js">' +
        code +
        '</script></body></html>'
    const result = repairOfflineControlsV9Html(
      html,
      { sourceGuard: 'fixture', nativeTodo: true, originalControllerSha256: hash(code) },
      prefix,
    )
    expect(result.html).not.toContain('unavailable.example')
    expect(result.html).not.toContain('old.example')
    expect(result.html).toContain('로컬 샘플 할 일')
    expect(result.html).toContain('label.textContent = text')
  })
  it('제품 폼은 네트워크 제출 대신 native HTML 유효성 검사와 로컬 리셋을 사용한다', () => {
    const code = 'oldVue()',
      html =
        '<html><head></head><body class="fixture"><script id="rendered-js">' +
        code +
        '</script></body></html>'
    const result = repairOfflineControlsV9Html(
      html,
      { sourceGuard: 'fixture', nativeProductForm: true, originalControllerSha256: hash(code) },
      prefix,
    )
    expect(result.html).toContain("submit.type = 'button'")
    expect(result.html).toContain('form.reportValidity()')
    expect(result.html).not.toContain('allow-forms')
    expect(result.html).not.toContain('unsafe-eval')
  })
})
