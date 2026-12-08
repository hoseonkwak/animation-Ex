// @vitest-environment node
import { describe, it, expect, vi } from 'vitest'
import { createHash } from 'node:crypto'
import { repairOfflineControlsV30Html } from '../../scripts/offline-controls-v30.mjs'
const hash = (s: string) => createHash('sha256').update(s).digest('hex'),
  code =
    "Vue.component('sample-progress',{props:['text'],template:'<button>{{this.text}}</button>'});new Vue({el:'#app'});",
  html =
    '<html><head></head><body class="fixture"><div id="app"><sample-progress text="Upload"></sample-progress></div><script src="https://example.test/vue.min.js"></script><script>' +
    code +
    '</script></body></html>',
  repair = {
    sourceGuard: 'fixture',
    originalControllerSha256: hash(code),
    vue2OfflineTemplate: {
      version: '2.6.11',
      managedScriptUrls: ['https://example.test/vue.min.js'],
    },
  }
describe('Vue2 source-preserved static progress compilation v30', () => {
  it('compiles root and fixed component with Function constructor prohibited, preserving template expressions', () => {
    vi.stubGlobal('Function', function () {
      throw Error('RUNTIME_EVAL_FORBIDDEN')
    })
    try {
      const r = repairOfflineControlsV30Html(html, repair, '/runtime/fixture/version', [
        '/__vue2_static__/vue.runtime.min.js',
        '/__vue2_static__/LICENSE.txt',
      ])
      expect(r.observations.vue2Static.templates).toHaveLength(2)
      expect(r.html).toContain("template:'<button>{{this.text}}</button>'")
      expect(r.html).toContain('/__vue2_static__/vue.runtime.min.js')
      expect(r.html).not.toContain('https://example.test/vue.min.js')
      expect(r.observations.vue2Static.unsafeEvalAdded).toBe(false)
    } finally {
      vi.unstubAllGlobals()
    }
  })
  it('rejects altered original controller before compiling', () => {
    expect(() =>
      repairOfflineControlsV30Html(
        html.replace('Upload', 'Changed'),
        { ...repair, originalControllerSha256: hash('unrelated') },
        '/runtime/fixture/version',
      ),
    ).toThrow('OFFLINE_V30_ORIGINAL_CONTROLLER_CHANGED')
  })
})
