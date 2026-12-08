// @vitest-environment node
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  extractNativeTableData,
  repairOfflineControlsV13Html,
} from '../../scripts/offline-controls-v13.mjs'
const hash = (value: string) => createHash('sha256').update(value).digest('hex'),
  prefix = '/runtime/fixture/version'
describe('동적 평가 없는 고정 literal 테이블/코드탭 v13', () => {
  it('원본 고정 배열/객체만 해석하고 실행 표현식·prototype 키를 거부한다', () => {
    const code =
      'function datatables(){return {headings:[{key:"name",value:"Name"}],users:[{userId:1,name:"Sample"}],someMethod(){neverRun()}}}'
    expect(extractNativeTableData(code).users).toEqual([{ userId: 1, name: 'Sample' }])
    expect(() => extractNativeTableData(code.replace('"Sample"', 'dangerous()'))).toThrow(
      'OFFLINE_V13_NON_LITERAL_TABLE_DATA',
    )
    expect(() =>
      extractNativeTableData(code.replace('name:"Sample"', '__proto__:{name:"Sample"}')),
    ).toThrow('OFFLINE_V13_NON_LITERAL_TABLE_DATA')
  })
  it('정적 데이터의 HTML 닫기 문자열을 안전하게 직렬화하고 다시 읽으면 정확히 보존한다', () => {
    const code =
        'function datatables(){return {headings:[{key:"name",value:"Name"}],users:[{userId:1,name:"<\\/script><img src=x>"}]}}',
      data = extractNativeTableData(code),
      html =
        '<html><head><script src="https://old.example/alpine.js"></script></head><body class="fixture"><script>' +
        code +
        '</script></body></html>'
    const result = repairOfflineControlsV13Html(
      html,
      {
        sourceGuard: 'fixture',
        nativeDatatable: true,
        originalControllerSha256: hash(code),
        tableLiteralSha256: hash(JSON.stringify(data)),
      },
      prefix,
    )
    const serialized = result.html.match(
      /<script type="application\/json" id="offline-table-data">([\s\S]*?)<\/script>/,
    )?.[1]
    expect(serialized).toBeTruthy()
    expect(serialized).not.toContain('</script>')
    expect(JSON.parse(serialized!).users[0].name).toBe('</script><img src=x>')
    expect(result.html).not.toContain('old.example')
    expect(result.html).not.toContain('new Function')
  })
  it('원본 컨트롤러·데이터 해시가 바뀌면 묵시적으로 교체하지 않는다', () => {
    const code = 'oldController()',
      html = '<html><head></head><body class="fixture"><script>' + code + '</script></body></html>'
    expect(() =>
      repairOfflineControlsV13Html(
        html,
        { sourceGuard: 'fixture', nativeCodeTabs: true, originalControllerSha256: hash('changed') },
        prefix,
      ),
    ).toThrow('OFFLINE_V13_CONTROLLER_CHANGED')
  })
})
