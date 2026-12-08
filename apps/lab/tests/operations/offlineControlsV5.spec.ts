// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { repairOfflineControlsV5Html } from '../../scripts/offline-controls-v5.mjs'
const prefix = '/runtime/fixture/version'
describe('외부 서비스 없는 입력/호버 v5', () => {
  it('알 수 없는 소스는 수선 전에 거부한다', () => {
    expect(() =>
      repairOfflineControlsV5Html('<body>changed</body>', { sourceGuard: 'original' }, prefix),
    ).toThrow('OFFLINE_V5_SOURCE_GUARD_CHANGED')
  })
  it('동적 스타일 평가 대신 네이티브 input 검사로 재현하고 eval 없이 실행한다', () => {
    const html =
      '<html><head></head><body><h1>Regex on input value</h1><input id="demo"><style process="load input">${someEvaluation}</style><script src="https://rawgit.com/example/reprocss.js"></script></body></html>'
    const result = repairOfflineControlsV5Html(
      html,
      { sourceGuard: 'Regex on input value', nativeRegex: true },
      prefix,
    )
    expect(result.html).not.toContain('someEvaluation')
    expect(result.html).not.toContain('rawgit.com')
    expect(result.html).toContain("addEventListener('input'")
    expect(result.html).not.toContain('new Function')
  })
  it('검색 전송 버튼을 sandbox allow-forms 없이 로컬 연습으로 전환한다', () => {
    const html =
      '<html><head></head><body><form id="express-form"><input id="express-form-typeahead"><button class="search-btn" type="submit"></button></form></body></html>'
    const result = repairOfflineControlsV5Html(
      html,
      { sourceGuard: 'express-form', nativeSearch: true },
      prefix,
    )
    expect(result.html).toContain('class="search-btn" type="button"')
    expect(result.html).toContain('외부 검색 미연결')
    expect(result.html).toContain('status.textContent')
    expect(result.html).not.toContain('allow-forms')
  })
  it('전역 event 및 innerHTML을 쓰는 메일 제안기를 안전한 DOM 컨트롤러로 교체한다', () => {
    const html =
      '<html><head></head><body><input class="email"><ul class="autosuffix"></ul><script id="rendered-js">window.event; auto.innerHTML="unsafe";</script></body></html>'
    const result = repairOfflineControlsV5Html(
      html,
      { sourceGuard: 'autosuffix', nativeEmail: true },
      prefix,
    )
    expect(result.html).not.toContain('window.event')
    expect(result.html).not.toContain('innerHTML')
    expect(result.html).toContain('item.textContent = value')
    expect(result.html).toContain("event.key === 'Enter'")
  })
})
