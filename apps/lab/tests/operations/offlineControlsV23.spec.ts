// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { repairOfflineControlsV23Html } from '../../scripts/offline-controls-v23.mjs'
const hash = (s: string) => createHash('sha256').update(s).digest('hex'),
  prefix = '/runtime/fixture/version'
describe('source-bound ribbon and fireworks repair v23', () => {
  it('adds related static ribbon edits while preserving original ribbon fold markup', () => {
    const h =
      '<html><head></head><body class="fixture"><div class="badge"><i class="left"></i><i class="right"></i>BETA</div></body></html>'
    const r = repairOfflineControlsV23Html(
      h,
      { sourceGuard: 'fixture', ribbonPractice: true },
      prefix,
    )
    expect(r.html).toContain('<i class="left"></i><i class="right"></i>BETA')
    expect(r.html).toContain('원본은 정적 CSS입니다')
    expect(r.html).toContain('badge.style.backgroundColor = e.target.value')
  })
  it('replaces only the exact fireworks controller with actual collection bound and timer cleanup', () => {
    const code =
      'function f(x){\n  setInterval(function () {\n    if(t<50){\n      t += 1.3;\n    }\n  },50);\n} function Launch(){for(var i=0;i < 150;i++){}}'
    const h =
      '<html><head></head><body class="fixture"><div id="h1"></div><div id="h3"></div><script>' +
      code +
      '</script></body></html>'
    const plan = { sourceGuard: 'fixture', fireworksControllerSha256: hash(code) }
    const r = repairOfflineControlsV23Html(h, plan, prefix)
    expect(r.html).toContain("i < document.getElementsByClassName('div').length")
    expect(r.html).toContain('clearInterval(x.__motionTimer)')
    expect(r.html).not.toContain('i < 150')
    expect(r.html).toContain('local-particle-viewport')
    expect(() =>
      repairOfflineControlsV23Html(h.replace('i < 150', 'i < 200'), plan, prefix),
    ).toThrow('OFFLINE_V23_CONTROLLER_CHANGED')
  })
  it('rejects missing emitter markup before changing a controller', () => {
    expect(() =>
      repairOfflineControlsV23Html(
        '<body class="fixture"></body>',
        { sourceGuard: 'fixture', fireworksControllerSha256: hash('x') },
        prefix,
      ),
    ).toThrow('OFFLINE_V23_EMITTER_MARKUP_CHANGED')
  })
})
