// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { compileVue2StaticTemplates } from '../../scripts/repair-vue2-static-visuals.mjs'
const binding = { version: '2.6.11', managedScriptUrls: ['https://cdn.test/vue.js'] }
describe('Vue2 원본 템플릿의 CSP 안전 정적 컴파일', () => {
  it('Node에서 Function 생성 없이 render 함수를 만들고 원본 메서드를 유지한다', () => {
    const html =
      '<div id="app"><button @click="n++">{{n}}</button><i v-for="i in 3">{{i}}</i></div><script src="https://cdn.test/vue.js"></script><script>new Vue({el:"#app",data:{n:0},mounted(){this.n=1}})</script>'
    const native = globalThis.Function
    globalThis.Function = function () {
      throw Error('UNTRUSTED_NODE_FUNCTION_NOT_ALLOWED')
    }
    try {
      const result = compileVue2StaticTemplates(html, '/runtime/x/v', binding)
      expect(result.observations).toHaveLength(1)
      expect(result.html).toContain('render:function(){')
      expect(result.html).toContain('mounted(){this.n=1}')
      expect(result.html).toContain('/runtime/x/v/__vue2_static__/vue.runtime.min.js')
      expect(result.html).not.toContain('new Function')
    } finally {
      globalThis.Function = native
    }
  })
  it('중복 root와 컴포넌트 내 미컴파일 template을 조용히 통과시키지 않는다', () => {
    expect(() =>
      compileVue2StaticTemplates(
        '<div id="app"></div><div id="app"></div><script src="https://cdn.test/vue.js"></script><script>new Vue({el:"#app"})</script>',
        '/x',
        binding,
      ),
    ).toThrow('ROOT_NOT_UNIQUE')
    expect(() =>
      compileVue2StaticTemplates(
        '<div id="app"></div><script src="https://cdn.test/vue.js"></script><script>Vue.component("example",{template:remoteTemplate});new Vue({el:"#app"})</script>',
        '/x',
        binding,
      ),
    ).toThrow('DYNAMIC_TEMPLATE')
  })
})

it('등록 컴포넌트의 고정 template literal도 미리 컴파일한다', () => {
  const html =
    '<div id="app"><hello></hello></div><script src="https://cdn.test/vue.js"></script><script>Vue.component("hello",{template:`<button @click="n++">{{n}}</button>`,data(){return{n:0}}});new Vue({el:"#app"})</script>'
  const output = compileVue2StaticTemplates(html, '/runtime/x/v', binding)
  expect(output.observations.map((x) => x.selector)).toEqual(['component:hello', '#app'])
  expect(output.html.match(/render:function/g)).toHaveLength(2)
})
