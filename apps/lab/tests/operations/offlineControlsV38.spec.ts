// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import {
  extractNativeMaterialTabData,
  repairOfflineControlsV38Html,
} from '../../scripts/offline-controls-v38.mjs'
const hash = (s: string) => createHash('sha256').update(s).digest('hex'),
  prefix = '/runtime/fixture/version'
describe('sourcebound native angular interaction reconstruction v38', () => {
  it('extracts only original literal tab records and initial selected index', () => {
    const code =
      "function AppCtrl($scope){var tabs=[{title:'One',content:'First'},{title:'Two',content:'Second',disabled:true}];$scope.selectedIndex=0;}"
    expect(extractNativeMaterialTabData(code)).toEqual({
      tabs: [
        { title: 'One', content: 'First', disabled: false },
        { title: 'Two', content: 'Second', disabled: true },
      ],
      selectedIndex: 0,
    })
  })
  it('rejects executable or computed record values without running original code', () => {
    for (const record of [
      "{title:dangerous(),content:'Text'}",
      "{['title']:'One',content:'Text'}",
      "{title:'One',content:'Text',__proto__:'bad'}",
    ]) {
      expect(() =>
        extractNativeMaterialTabData(
          'function AppCtrl($scope){var tabs=[' + record + '];$scope.selectedIndex=0;}',
        ),
      ).toThrow('OFFLINE_V38_NON_LITERAL_TAB')
    }
  })
  it('retains literal content as safe script data and removes the legacy runtime/controller', () => {
    const close = '<' + String.fromCharCode(92) + '/script>',
      code =
        "function AppCtrl($scope){var tabs=[{title:'One',content:'" +
        close +
        '<script>bad()' +
        close +
        "'}];$scope.selectedIndex=0;}",
      data = extractNativeMaterialTabData(code),
      html =
        '<html><head></head><body class="fixture"><div class="tabsdemoDynamicTabs"></div><script src="https://example.test/angular.js"></script><script>' +
        code +
        '</script></body></html>',
      repair = {
        sourceGuard: 'fixture',
        nativeMaterialTabs: true,
        originalControllerSha256: hash(code),
        initialTabDataSha256: hash(JSON.stringify(data)),
      }
    const r = repairOfflineControlsV38Html(html, repair, prefix)
    expect(r.html).not.toContain('</script><script>bad()')
    expect(r.html).not.toContain('https://example.test/angular.js')
    expect(r.html).toContain('nativeMaterialTabs')
    expect(() =>
      repairOfflineControlsV38Html(html, { ...repair, initialTabDataSha256: 'changed' }, prefix),
    ).toThrow('OFFLINE_V38_TAB_DATA_CHANGED')
    expect(() =>
      repairOfflineControlsV38Html(
        html,
        { ...repair, originalControllerSha256: 'changed' },
        prefix,
      ),
    ).toThrow('OFFLINE_V38_CONTROLLER_CHANGED')
  })
})
