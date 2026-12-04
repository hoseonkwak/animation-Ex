import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import {
  buildEditorFiles,
  bareModuleSpecifiers,
  unresolvedEditorImports,
} from '../../scripts/public-editor-build.mjs'
const file = (name: string, content: string) => ({
  name,
  path: '/',
  content,
  sha256: createHash('sha256').update(content).digest('hex'),
})
describe('공개 편집기 빌드', () => {
  it('실제 HTML importmap으로 해석되는 bare import를 빌드 누락으로 오인하지 않는다', () => {
    const js = file('scripts.js', 'import gsap from "gsap"; import("missing")')
    const html = file(
      'index.html',
      '<script type="importmap">{"imports":{"gsap":"https://esm.sh/gsap@3.15.0"}}</script>',
    )
    expect(unresolvedEditorImports([html, js])).toEqual(['missing'])
    const unsafe = file(
      'index.html',
      '<script type="importmap">{"imports":{"gsap":"https://127.0.0.1/lib.js"}}</script>',
    )
    expect(unresolvedEditorImports([unsafe, js])).toEqual(['gsap', 'missing'])
  })
  it('주석의 from 문구를 import로 오인하지 않고 실제 정적·동적 bare import를 찾는다', () => {
    expect(
      bareModuleSpecifiers('// schedules come from "retime" jobs\nconst text = `from "worker"`'),
    ).toEqual([])
    expect(
      bareModuleSpecifiers(
        'import { x } from "gsap"; import("tweakpane"); export { y } from "./local.js"',
      ),
    ).toEqual(['gsap', 'tweakpane'])
  })
  it('classic 설정의 실제 파일만 연결하고 원본 조각을 HTML 문서로 구성한다', () => {
    const files = [
      file('index.pen.html', '<div class="clock"></div>'),
      file('style.css', '.clock{color:red}'),
      file(
        'classic.config.json',
        JSON.stringify({
          scripts: ['/missing.js'],
          styles: ['/style.css'],
          head: '<meta name="viewport" content="width=device-width">',
        }),
      ),
    ]
    const output = buildEditorFiles(files).find((x: { name: string }) => x.name === 'index.html')!
    expect(output.content).toContain('<!doctype html>')
    expect(output.content).toContain('href="/style.css"')
    expect(output.content).not.toContain('/missing.js')
    expect(output.clientSha256).toBe(files[0]!.sha256)
  })
  it('Sass 내장 모듈을 컴파일하고 로컬 파일 import와 변조된 소스는 거절한다', () => {
    const output = buildEditorFiles([
      file('style.scss', '@use "sass:math"; .x { width: math.div(20px, 2); }'),
    ])[0]!
    expect(output.name).toBe('style.css')
    expect(output.content).toContain('width: 10px')
    expect(() => buildEditorFiles([file('style.scss', '@use "../../private";')])).toThrow(
      'CAPTURE_IMPORT_NOT_AVAILABLE',
    )
    expect(() =>
      buildEditorFiles([{ ...file('style.css', 'body{}'), content: 'tampered' }]),
    ).toThrow('PUBLIC_FILE_HASH_MISMATCH')
  })
})
