// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { repairOfflineControlsV4Html } from '../../scripts/offline-controls-v4.mjs'

const prefix = '/runtime/fixture/version'
const jquery = {
  package: 'jquery',
  version: '3.3.1',
  sourceUrls: ['https://cdn.example/jquery-3.3.1.min.js'],
  runtimePath: '/__offline_controls_v4__/jquery-3.3.1/jquery.min.js',
  mode: 'script',
  expectedMatches: 1,
  licenseCode: 'MIT',
}

describe('기존 controls 수선을 보존하는 offline 공식 vendor v4', () => {
  it('라이브러리 순서·원본 핸들러를 유지하고 실제 URL만 명시한 로컬 파일로 바꾼다', () => {
    const html =
      '<html><head><script src="https://cdn.example/jquery-3.3.1.min.js"></script></head><body class="fixture"><script>$(".fixture").on("click",originalHandler);</script></body></html>'
    const output = repairOfflineControlsV4Html(
      html,
      { sourceGuard: 'fixture', dependencyBindings: [jquery] },
      prefix,
    )
    expect(output.html).toContain(`src="${prefix}${jquery.runtimePath}"`)
    expect(output.html).not.toContain('https://cdn.example')
    expect(output.html).toContain('$(".fixture").on("click",originalHandler)')
    expect(output.jqueryRequired).toBe(false)
    expect(output.observations.localVendors[0]).toMatchObject({
      package: 'jquery',
      version: '3.3.1',
      licenseCode: 'MIT',
      matches: 1,
    })
  })

  it('예상 URL이 없으면 라이브러리를 묵시적으로 버리거나 다른 버전으로 대체하지 않는다', () => {
    const html =
      '<html><head><script src="https://cdn.example/jquery-3.3.2.min.js"></script></head><body class="fixture"></body></html>'
    expect(() =>
      repairOfflineControlsV4Html(
        html,
        { sourceGuard: 'fixture', dependencyBindings: [jquery] },
        prefix,
      ),
    ).toThrow('OFFLINE_V4_DEPENDENCY_SOURCE_CHANGED')
    expect(() => repairOfflineControlsV4Html(html, { sourceGuard: 'fixture' }, prefix)).toThrow(
      'OFFLINE_V4_UNBOUND_JQUERY',
    )
  })

  it('ESM의 named GUI import를 보존하며 Apache 라이선스를 MIT로 오기하지 않는다', () => {
    const html =
      '<html><head></head><body class="fixture"><script type="module">import { GUI } from \'https://esm.sh/dat.gui\'; new GUI();</script></body></html>'
    const binding = {
      package: 'dat.gui',
      version: '0.7.9',
      sourceUrls: ['https://esm.sh/dat.gui'],
      runtimePath: '/__offline_controls_v4__/dat.gui-0.7.9/dat.gui.module.js',
      mode: 'module-import',
      expectedMatches: 1,
      licenseCode: 'Apache-2.0',
    }
    const output = repairOfflineControlsV4Html(
      html,
      { sourceGuard: 'fixture', dependencyBindings: [binding] },
      prefix,
    )
    expect(output.html).toContain(`import { GUI } from '${prefix}${binding.runtimePath}'`)
    expect(output.html).toContain('new GUI()')
    expect(output.observations.localVendors[0].licenseCode).toBe('Apache-2.0')
  })

  it('주석에만 jQuery가 있는 native 소스에서는 제거하고 실제 참조가 있으면 거부한다', () => {
    const html =
      '<html><head><script src="https://cdn.example/jquery.min.js"></script></head><body class="fixture"><script>// $("old").focus();\ndocument.addEventListener("input",onInput);</script></body></html>'
    const output = repairOfflineControlsV4Html(
      html,
      { sourceGuard: 'fixture', removeUnusedJQuery: true },
      prefix,
    )
    expect(output.html).not.toContain('src="https://cdn.example')
    expect(output.html).toContain('document.addEventListener("input",onInput)')
    expect(() =>
      repairOfflineControlsV4Html(
        html.replace('// $("old").focus();', '$("old").focus();'),
        { sourceGuard: 'fixture', removeUnusedJQuery: true },
        prefix,
      ),
    ).toThrow('OFFLINE_V4_JQUERY_IS_REFERENCED')
  })

  it('이미 자체 제작된 data/local 그림은 관계없는 기본 그림으로 다시 바꾸지 않는다', () => {
    const data = 'data:image/svg+xml,%3Csvg%3Ecat%3C%2Fsvg%3E'
    const html = `<html><head></head><body class="fixture"><img src="${data}" alt="own cat"><img src="${prefix}/own.svg" alt="own local"></body></html>`
    const output = repairOfflineControlsV4Html(html, { sourceGuard: 'fixture' }, prefix, [
      '/own.svg',
    ])
    expect(output.html).toContain(`src="${data}" alt="own cat"`)
    expect(output.html).toContain(`src="${prefix}/own.svg" alt="own local"`)
    expect(output.observations.preservedDataOrLocalImages).toBe(2)
  })
})
