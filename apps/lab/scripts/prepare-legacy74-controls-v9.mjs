/* global document, window, getComputedStyle, console */
import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { URL, fileURLToPath } from 'node:url'
import { format, resolveConfig } from 'prettier'
import { chromium, expect } from '@playwright/test'
import { internalPreviewPolicy } from '../src/shared/internalPreviewPolicy.ts'
import { auditOfflineControlsMetadata } from './audit-offline-controls-metadata.mjs'
import { prepareLegacy74Controls } from './prepare-legacy74-controls.mjs'

const sourceRoot = 'content/legacy74-reconstructions'
const proofName = 'SELF_HOSTED_LEGACY74_CONTROLS_NINTH_BEHAVIOR_2026-12-10.json'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const shellCss = `*{box-sizing:border-box}html,body{margin:0;min-height:100%;font-family:Arial,'Malgun Gothic',sans-serif}body{padding:clamp(16px,4vw,36px);background:#eff3f7;color:#25384b}main{max-width:870px;margin:auto}header{margin-bottom:22px}header small{color:#6253aa;font-size:11px}h1{font-size:clamp(24px,4vw,36px);line-height:1.3;margin:9px 0;word-break:keep-all;overflow-wrap:anywhere}header p{font-size:13px;color:#5c7182;line-height:1.6;margin:6px 0}.scene{position:relative;padding:clamp(16px,4vw,28px);border:1px solid #d4dde6;border-radius:18px;background:white;overflow:hidden}p{line-height:1.7}button,input,textarea,select{font:inherit}button{cursor:pointer;border:1px solid #b3c2d2;border-radius:9px;padding:10px 14px;background:white;color:#263b50}button:hover{background:#e7edf7}button:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #e7a758;outline-offset:3px}.caption{font-size:12px;color:#5c7182}footer{font-size:12px;line-height:1.7;color:#687b8c;margin-top:22px}footer a{color:#5c4e99}svg{display:block;max-width:100%}`

const specs = {
  highlight: {
    slug: 'pen-01m9csqsh1gw39ebr5byhtad4n',
    title: 'CSS Highlight로 살펴보는 제한 구문 강조',
    section: 'text',
    basis:
      '확보 controller는 HTML/CSS/JavaScript preset·테마/명암·줄번호·plaintext 편집/Tab/reset·CSS.highlights Range 통계를 제공합니다. 새 코드는 이 중 핵심 직접 편집과 CSS Custom Highlight 표시를 독립 구현하며 키워드/문자열/숫자/주석만 분류하는 제한 tokenizer입니다. Microlighter/TextMate grammar·10종 원본 테마·원문 코드·외부 라이브러리 전체를 복구한 것이 아니며 원문 저장소 지속설정도 사용하지 않습니다.',
    html: '<section class="scene"><div class="toolbar"><label>샘플 언어<select id="language"><option value="javascript">JavaScript</option><option value="css">CSS</option><option value="html">HTML</option></select></label><label>새 테마<select id="theme"><option value="violet">Violet</option><option value="ocean">Ocean</option></select></label><label>명암<select id="scheme"><option value="light">밝게</option><option value="dark">어둡게</option></select></label><label><input id="numbers" type="checkbox" checked>줄번호</label><button id="reset" type="button">샘플 초기화</button></div><div class="playground" data-theme="violet" data-scheme="light"><pre class="gutter" aria-hidden="true"></pre><pre class="code"><code contenteditable="plaintext-only" spellcheck="false" aria-label="제한 구문 강조 편집"></code></pre></div><output aria-live="polite"></output><p class="caption">키워드·문자열·숫자·주석만 구분하는 새 제한 예제입니다. 전체 언어 문법이나 원문 Microlighter를 지원한다고 보장하지 않습니다. HTML은 실행하지 않는 일반 텍스트이며, Tab은 공백 두 칸을 넣습니다.</p></section>',
    css: '.toolbar{display:flex;flex-wrap:wrap;gap:12px;align-items:end;margin-bottom:18px}.toolbar label{display:flex;gap:6px;flex-direction:column;font-size:12px}.toolbar select{padding:8px;border:1px solid #b5c3d4;border-radius:6px}.playground{display:flex;border:1px solid #b7c6da;border-radius:10px;overflow:hidden;background:#f5f6fc;color:#26354c;--kw:#7943ab;--str:#277742;--num:#a25a18;--comment:#727f91}.playground[data-theme=ocean]{--kw:#005fc7;--str:#007a83;--num:#b43569;--comment:#747f93}.playground[data-scheme=dark]{background:#1b2435;color:#e8eef8;--kw:#cba4ff;--str:#9bd8ac;--num:#ffc788;--comment:#aab7cf}.playground[data-theme=ocean][data-scheme=dark]{--kw:#87c9ff;--str:#90e3df;--num:#ffaaca}.playground pre{margin:0;padding:18px 14px;line-height:1.7;font:14px/1.7 Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;tab-size:2}.gutter{color:#8794a5;background:#65758a12;flex:none;text-align:right}.code{flex:1;min-width:0}code{display:block;min-height:190px;outline:none}code:focus{box-shadow:inset 0 -3px #d2a265}code::highlight(kml-keyword){color:var(--kw)}code::highlight(kml-string){color:var(--str)}code::highlight(kml-number){color:var(--num)}code::highlight(kml-comment){color:var(--comment)}output{display:block;margin-top:12px;font-size:13px;color:#66798d}',
    js: "const editor=document.querySelector('code'),language=document.querySelector('#language'),theme=document.querySelector('#theme'),scheme=document.querySelector('#scheme'),numbers=document.querySelector('#numbers'),gutter=document.querySelector('.gutter'),stats=document.querySelector('output');const presets={javascript:['const count = 12;','// A small independent sample','function greet(name) {','  return \"Hello \" + name;','}'].join(String.fromCharCode(10)),css:['/* A small independent sample */','.card {','  color: \"violet\";','  padding: 12px;','}'].join(String.fromCharCode(10)),html:['<!-- A small independent sample -->','<section class=\"card\">','  <h2>Sample heading</h2>','</section>'].join(String.fromCharCode(10))};const keywordSet=new Set(['const','let','var','return','function','if','else','for','new','class','true','false','null','async','await']);function letter(char){return !!char&&'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_$-'.includes(char)}function digit(char){return !!char&&'0123456789'.includes(char)}function tokenize(value){const tokens=[];let i=0;while(i<value.length){const start=i;let type;if(value.startsWith('/*',i)){const end=value.indexOf('*/',i+2);i=end<0?value.length:end+2;type='comment'}else if(language.value==='javascript'&&value.startsWith('//',i)){const end=value.indexOf(String.fromCharCode(10),i);i=end<0?value.length:end;type='comment'}else if(language.value==='html'&&value.startsWith('<!--',i)){const end=value.indexOf('-->',i+4);i=end<0?value.length:end+3;type='comment'}else if(value[i]==='\"'||value[i]===\"'\"){const quote=value[i++];while(i<value.length){if(value[i]===String.fromCharCode(92)){i+=2;continue}if(value[i++]===quote)break}type='string'}else if(digit(value[i])){while(digit(value[i])||value[i]==='.')i++;type='number'}else if(letter(value[i])){while(letter(value[i])||digit(value[i]))i++;const word=value.slice(start,i),rest=value.slice(i).trimStart();if(keywordSet.has(word)||(language.value==='css'&&rest.startsWith(':'))||(language.value==='html'&&start>0&&('< /'.includes(value[start-1]))))type='keyword'}else i++;if(type)tokens.push({type,start,end:Math.min(i,value.length)})}return tokens}function update(){const value=editor.textContent,tokens=tokenize(value),groups={keyword:[],string:[],number:[],comment:[]};if(editor.childNodes.length!==1){editor.textContent=value;editor.append(document.createTextNode(''))}const node=editor.firstChild;for(const token of tokens){const range=document.createRange();range.setStart(node,token.start);range.setEnd(node,token.end);groups[token.type].push(range)}for(const[type,ranges]of Object.entries(groups))window.CSS.highlights.set('kml-'+type,new window.Highlight(...ranges));const lines=value.split(String.fromCharCode(10)).length;gutter.textContent=Array.from({length:lines},(_,index)=>index+1).join(String.fromCharCode(10));stats.textContent=lines+'줄 · '+value.length+'자 · '+tokens.length+'개 제한 토큰';}function seed(){editor.textContent=presets[language.value];update()}function insertPlain(value){const selection=window.getSelection();if(!selection.rangeCount)return;const range=selection.getRangeAt(0),prefix=range.cloneRange();prefix.selectNodeContents(editor);prefix.setEnd(range.startContainer,range.startOffset);const start=prefix.toString().length;range.deleteContents();range.insertNode(document.createTextNode(value));editor.normalize();const next=document.createRange();next.setStart(editor.firstChild,Math.min(start+value.length,editor.textContent.length));next.collapse(true);selection.removeAllRanges();selection.addRange(next);update()}editor.addEventListener('input',()=>{if([...editor.childNodes].some(node=>node.nodeType!==3))editor.textContent=editor.innerText;update()});editor.addEventListener('paste',event=>{event.preventDefault();insertPlain(event.clipboardData.getData('text/plain'))});editor.addEventListener('keydown',event=>{if(event.key==='Tab'){event.preventDefault();insertPlain('  ')}});language.addEventListener('change',seed);theme.addEventListener('change',()=>document.querySelector('.playground').dataset.theme=theme.value);scheme.addEventListener('change',()=>document.querySelector('.playground').dataset.scheme=scheme.value);numbers.addEventListener('change',()=>gutter.hidden=!numbers.checked);document.querySelector('#reset').addEventListener('click',()=>{seed();editor.focus()});if(!window.CSS?.highlights||!window.Highlight)throw Error('CSS_CUSTOM_HIGHLIGHT_UNSUPPORTED');seed();",
    check:
      'Actual plaintext editing creates CSS.highlights Ranges over real source tokens; native language/theme/scheme/line-number controls affect rendered source; Tab inserts two spaces and reset restores own sample. No execution of HTML/script text and no full grammar claim.',
  },
  card: {
    slug: 'pen-01m9csqr14wn0yty6kdvkqtz7c',
    title: '제목과 설명 속성에 반응하는 커스텀 카드',
    section: 'card',
    originalStatic: true,
    basis:
      '확보 Lit component는 heading/description String 속성을 article/h2/p로 렌더하고 세 custom-card가 원문 HTML에 존재합니다. CSS module은 미확보 processed CSS를 참조하므로 원문 디자인을 복원하지 않고 새 native custom element와 새 스타일로 동일한 두 속성의 직접 변화만 구현합니다. 연습용 제목/설명 입력은 새로 추가했으며 Lit 라이브러리 전체 복구나 원문에 편집 UI가 있었다고 주장하지 않습니다.',
    html: '<section class="scene"><div class="editor"><label>편집할 카드<select id="target"><option value="0">카드 1</option><option value="1">카드 2</option><option value="2">카드 3</option></select></label><label>제목<input id="heading" maxlength="70"></label><label>설명<textarea id="description" rows="3" maxlength="300"></textarea></label></div><div class="cards"><sample-card heading="아침의 기록" description="하루를 시작하며 떠오른 생각을 짧게 정리합니다."></sample-card><sample-card heading="작은 변화" description="어제보다 달라진 풍경을 새 문장으로 남겨봅니다."></sample-card><sample-card heading="다음의 계획" description="다음에 시도할 움직임과 색을 골라둡니다."></sample-card></div><p class="caption">원문은 정적 카드 세 개입니다. 위 입력은 두 속성이 실제 카드에 반영되는 과정을 연습하도록 새로 추가했습니다. 원문 Lit·CSS Modules를 가져오지 않았으며 새 디자인입니다.</p></section>',
    css: '.editor{display:grid;gap:12px;margin-bottom:22px}.editor label{display:grid;gap:8px;font-size:13px;font-weight:700}.editor input,.editor textarea,.editor select{padding:10px 12px;border:1px solid #b8c6d8;border-radius:8px;background:white;max-width:100%;width:100%;min-width:0}.cards{display:grid;gap:16px;grid-template-columns:repeat(3,minmax(0,1fr))}sample-card{min-width:0}.card{padding:22px;background:#f1eef9;border:1px solid #d6cde8;border-radius:14px;height:100%;overflow-wrap:anywhere}.card h2{font-size:19px;line-height:1.4;color:#5e4788}.card p{font-size:14px;color:#667287}.editor :focus{outline:3px solid #d2a265;outline-offset:3px}@media(max-width:640px){.cards{grid-template-columns:1fr}}',
    js: "class SampleCard extends window.HTMLElement{static observedAttributes=['heading','description'];connectedCallback(){this.render()}attributeChangedCallback(){if(this.isConnected)this.render()}render(){const article=document.createElement('article'),heading=document.createElement('h2'),description=document.createElement('p');article.className='card';heading.textContent=this.getAttribute('heading')||'';description.textContent=this.getAttribute('description')||'';article.append(heading,description);this.replaceChildren(article)}}window.customElements.define('sample-card',SampleCard);const cards=[...document.querySelectorAll('sample-card')],target=document.querySelector('#target'),heading=document.querySelector('#heading'),description=document.querySelector('#description');function read(){const card=cards[Number(target.value)];heading.value=card.getAttribute('heading');description.value=card.getAttribute('description')}target.addEventListener('change',read);heading.addEventListener('input',()=>cards[Number(target.value)].setAttribute('heading',heading.value));description.addEventListener('input',()=>cards[Number(target.value)].setAttribute('description',description.value));read();",
    check:
      'New related title/description inputs change actual native custom-element attributes and corresponding h2/p per target card; edits remain independent; markup is text, not executable HTML; source static and new input are explicitly distinguished.',
  },
}

export async function authorLegacy74ControlsV9(root) {
  const base = path.join(root, '.wrangler/conversion-74-2026-12-10'),
    inventory = JSON.parse(await fs.readFile(path.join(base, 'inventory.json'), 'utf8')).items,
    cache = []
  for (const file of await fs.readdir(path.join(base, 'cache'))) {
    if (file.endsWith('.json'))
      cache.push({ file, ...JSON.parse(await fs.readFile(path.join(base, 'cache', file), 'utf8')) })
  }
  const plans = []
  for (const [key, spec] of Object.entries(specs)) {
    const item = inventory.find((row) => row.slug === spec.slug),
      references = []
    for (const meta of cache.filter(
      (meta) =>
        meta.status === 200 &&
        meta.url.includes(item.preview.penId) &&
        /(html|css|javascript)/.test(meta.contentType),
    )) {
      const bytes = await fs.readFile(path.join(base, 'cache', meta.file.replace('.json', '.bin')))
      references.push({
        sourceUrl: meta.url,
        sourceSha256: hash(bytes),
        observedPenUrl: item.source.canonicalUrl,
        title: meta.contentType.includes('css')
          ? key === 'highlight'
            ? '원문 구문 강조 화면 CSS 근거'
            : '원문 CSS Modules 연결 근거'
          : spec.title,
        summary: spec.basis,
        referenceOnly: true,
        serviceAssetReuse: false,
      })
    }

    const gapReport = JSON.parse(
      await fs.readFile(
        path.join(base, 'controls/source-gap-fetch-2026-12-10/SOURCE_GAP_FETCH_REPORT.json'),
        'utf8',
      ),
    )
    for (const row of gapReport.rows.filter(
      (row) =>
        row.slug === spec.slug &&
        row.status === 'read' &&
        row.httpStatus === 200 &&
        /(css|javascript)/.test(row.contentType),
    )) {
      const bytes = await fs.readFile(
        path.join(base, 'controls/source-gap-fetch-2026-12-10', row.privateFile),
      )
      if (hash(bytes) !== row.sha256) throw Error('SOURCE_REFERENCE_SHA_MISMATCH')
      if (
        references.some(
          (reference) => reference.sourceUrl === row.url && reference.sourceSha256 === row.sha256,
        )
      )
        continue
      references.push({
        sourceUrl: row.url,
        sourceSha256: row.sha256,
        observedPenUrl: item.source.canonicalUrl,
        title: row.contentType.includes('javascript')
          ? key === 'highlight'
            ? '원문 구문 강조 편집 controller 근거'
            : '원문 커스텀 카드 속성 렌더 근거'
          : key === 'highlight'
            ? '원문 구문 강조 화면 CSS 근거'
            : '원문 CSS Modules 연결 근거',
        summary: spec.basis,
        referenceOnly: true,
        serviceAssetReuse: false,
      })
    }
    if (!references.some((reference) => reference.sourceUrl.endsWith('/index.html')))
      throw Error('SOURCE_HTML_REFERENCE_REQUIRED')
    if (key === 'blob') {
      const bytes = await fs.readFile(path.join(base, 'controls/random-css-shapes.html'))
      references.push({
        sourceUrl: 'https://css-tricks.com/random-css-shapes/',
        sourceSha256: hash(bytes),
        observedPenUrl: item.source.canonicalUrl,
        title: '두 이미지 blob hover 설명',
        summary: '확보된 글이 해당 두 이미지 Pen을 CSS blob hover 효과로 소개합니다.',
        referenceOnly: true,
        serviceAssetReuse: false,
      })
    }
    const directory = path.join(root, sourceRoot, spec.slug)
    await fs.mkdir(directory, { recursive: true })
    const label = spec.originalStatic ? '정적 재구성 예제 · 카드 속성 입력 추가' : '재구성 예제'
    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${spec.title}</title><link rel="stylesheet" href="main.css"></head><body><main><header><small>${label}</small><h1>${spec.title}</h1><p>확인한 핵심 동작을 새 코드와 샘플로 재제작했습니다.</p></header>${spec.html}<footer>독립 제작: Kwak Motion Lab · MIT<br>원본 화면과의 동일성은 확인하지 않았습니다. 원본 코드와 외부 이미지는 복사하지 않았습니다.<br><a href="${item.source.canonicalUrl}" target="_blank" rel="noreferrer noopener">원본 CodePen</a></footer></main><script src="main.js"></script></body></html>`
    const globals = ['document', 'window', 'setInterval', 'clearInterval', 'URL'].filter((name) =>
        spec.js.includes(name),
      ),
      files = []
    for (const [file, content, parser] of [
      ['/index.html', html, 'html'],
      ['/main.css', shellCss + String.fromCharCode(10) + spec.css, 'css'],
      [
        '/main.js',
        (globals.length
          ? '/* global ' + globals.join(', ') + ' */' + String.fromCharCode(10)
          : '') + spec.js,
        'babel',
      ],
    ]) {
      const formatted = await format(content, {
          ...(await resolveConfig(path.join(directory, file))),
          parser,
          endOfLine: 'lf',
        }),
        bytes = Buffer.from(formatted)
      await fs.writeFile(path.join(directory, file), bytes)
      files.push({ path: file, sha256: hash(bytes), bytes: bytes.length })
    }
    plans.push({
      slug: spec.slug,
      penId: item.preview.penId,
      title: spec.title,
      kind: 'authored',
      author: 'Kwak Motion Lab',
      sourceCodeCopied: false,
      sourceCanonicalUrl: item.source.canonicalUrl,
      referenceCreator:
        item.source.creatorName === 'anon'
          ? '미확인 (기존 수집 표기: anon)'
          : item.source.creatorName,
      licenseCode: 'MIT',
      label: '재구성 예제',
      referenceStatus: 'not-verified',
      notice:
        (spec.originalStatic
          ? '정적 카드 속성 렌더링을 새 코드로 만들고 직접 관련된 연습 입력을 추가했습니다. '
          : '확인된 핵심 동작을 새 코드와 샘플로 재제작했습니다. ') +
        '원본 코드·외부 이미지는 복사하지 않았으며 원본 화면과의 동일성은 검증하지 않았습니다.',
      basis: spec.basis,
      sourceMaterials: references,
      runtimeOrigins: [],
      legacy74ControlsV9: { behaviorKey: key, suggestedSection: spec.section },
      ...(spec.originalStatic
        ? {
            originalStatic: true,
            proofBasis: 'static-card-property-renderer-with-related-practice-input',
            sourceOnlyActivity: false,
          }
        : {}),
      ...(spec.timedOnly ? { timedOnly: true, originalInput: 'none' } : {}),
      semanticCheck: spec.check,
      files,
      sourceSignature: hash(JSON.stringify(files.map(({ path, sha256 }) => ({ path, sha256 })))),
    })
  }
  await fs.writeFile(
    path.join(root, sourceRoot, 'NINTH_PLAN.json'),
    JSON.stringify(
      {
        decision: 'D-080',
        items: plans,
        holds: [],
      },
      null,
      2,
    ) + String.fromCharCode(10),
  )
  return plans
}

export async function prepareLegacy74ControlsV9({ root, stage }) {
  const plans = JSON.parse(
    await fs.readFile(path.join(root, sourceRoot, 'NINTH_PLAN.json'), 'utf8'),
  ).items
  return prepareLegacy74Controls({ root, stage, plans })
}

export async function mergeLegacy74NinthFeatureProofs(base, root) {
  const additional = JSON.parse(
      await fs.readFile(path.join(root, '../../docs/evidence', proofName), 'utf8'),
    ),
    plans = JSON.parse(
      await fs.readFile(path.join(root, sourceRoot, 'NINTH_PLAN.json'), 'utf8'),
    ).items,
    newSlugs = new Set(plans.map((plan) => plan.slug)),
    oldSlugs = new Set(base.items.map((row) => row.slug))
  if (
    !base.complete ||
    !additional.complete ||
    additional.items.length !== plans.length * 4 ||
    additional.items.some((row) => oldSlugs.has(row.slug) || !newSlugs.has(row.slug))
  )
    throw Error('INVALID_LEGACY74_NINTH_FEATURE_PROOF')
  return { ...base, items: [...base.items, ...additional.items] }
}

async function semantic(page, frame, key) {
  if (key === 'highlight') {
    const editor = frame.locator('code'),
      state = () =>
        editor.evaluate((el) => ({
          text: el.textContent,
          children: el.childNodes.length,
          types: [...window.CSS.highlights].map(([name, ranges]) => ({
            name,
            count: ranges.size,
            texts: [...ranges].map((range) => range.toString()),
          })),
        }))
    await editor.fill('const value = 42; // sample')
    let before = await state()
    expect(before.children).toBe(1)
    expect(before.types.find((x) => x.name === 'kml-keyword').texts).toContain('const')
    expect(before.types.find((x) => x.name === 'kml-number').texts).toContain('42')
    expect(before.types.find((x) => x.name === 'kml-comment').texts).toContain('// sample')
    await editor.press('End')
    await editor.press('Tab')
    expect((await state()).text.endsWith('  ')).toBe(true)
    await frame.locator('#theme').selectOption('ocean')
    await frame.locator('#scheme').selectOption('dark')
    const highlightColor = await editor.evaluate(
      (el) => getComputedStyle(el, '::highlight(kml-keyword)').color,
    )
    expect(highlightColor).toBe('rgb(135, 201, 255)')
    expect(
      await frame.locator('.playground').evaluate((el) => getComputedStyle(el).backgroundColor),
    ).toBe('rgb(27, 36, 53)')
    await frame.locator('#numbers').uncheck()
    await expect(frame.locator('.gutter')).toBeHidden()
    await frame.locator('#numbers').check()
    await expect(frame.locator('.gutter')).toBeVisible()
    for (const lang of ['html', 'css', 'javascript']) {
      await frame.locator('#language').selectOption(lang)
      await expect(editor).not.toBeEmpty()
      expect((await state()).types.some((t) => t.count > 0)).toBe(true)
    }
    await editor.fill('<img src=x onerror=alert(1)>')
    expect(await editor.locator('img').count()).toBe(0)
    await frame.locator('#reset').click()
    await expect(editor).toContainText('function greet')
    await editor.fill('let greeting = "own sample";')
    const after = await state()
    expect(after.types.find((x) => x.name === 'kml-string').texts).toContain('"own sample"')
    return {
      actualHighlightRanges: after,
      languagePresets: 3,
      themeAndScheme: true,
      actualKeywordHighlightColor: highlightColor,
      numbersToggle: true,
      tabTwoSpaces: true,
      resetOwnSample: true,
      unsafeHtmlRemainsText: true,
    }
  }
  const cards = frame.locator('sample-card'),
    title = frame.locator('#heading'),
    description = frame.locator('#description')
  await expect(cards).toHaveCount(3)
  const initial = await cards.locator('h2').allTextContents()
  await title.fill('직접 바꾼 제목')
  await description.fill('입력한 설명이 카드 속성과 본문에 동시에 반영됩니다.')
  await expect(cards.nth(0).locator('h2')).toHaveText('직접 바꾼 제목')
  await expect(cards.nth(0)).toHaveAttribute('heading', '직접 바꾼 제목')
  await expect(cards.nth(0).locator('p')).toHaveText(
    '입력한 설명이 카드 속성과 본문에 동시에 반영됩니다.',
  )
  await expect(cards.nth(1).locator('h2')).toHaveText(initial[1])
  await frame.locator('#target').selectOption('1')
  await title.fill('<img src=x onerror=alert(1)>')
  await expect(cards.nth(1).locator('h2')).toHaveText('<img src=x onerror=alert(1)>')
  expect(await cards.nth(1).locator('img').count()).toBe(0)
  await frame.locator('#target').selectOption('0')
  await expect(title).toHaveValue('직접 바꾼 제목')
  return {
    attributeHeading: await cards.nth(0).getAttribute('heading'),
    actualHeading: await cards.nth(0).locator('h2').textContent(),
    description: await cards.nth(0).locator('p').textContent(),
    independentTargets: true,
    unsafeMarkupRemainsText: true,
    originalStatic: true,
    newRelatedInput: true,
  }
}

export async function verifyLegacy74ControlsV9({ root, stage, catalog }) {
  const origin = 'http://127.0.0.1:5177',
    plans = JSON.parse(
      await fs.readFile(path.join(root, sourceRoot, 'NINTH_PLAN.json'), 'utf8'),
    ).items
  const report = {
    checkedAt: new Date().toISOString(),
    validator: 'legacy74-source-specific-ninth-native-v1',
    referenceStatus: 'not-verified',
    visual: 'not-applicable',
    publication: 'not-published-awaiting-parent-common-gate',
    complete: false,
    networkPolicy: {
      allowedOrigin: origin,
      allowedMethods: ['GET', 'HEAD'],
      allOtherNetworkBlocked: true,
    },
    metadataContracts: await auditOfflineControlsMetadata(stage, catalog, plans),
    items: [],
  }
  for (const plan of plans) {
    const item = catalog[plan.slug]
    for (const file of plan.files) {
      const bytes = await fs.readFile(path.join(root, sourceRoot, plan.slug, file.path))
      expect(hash(bytes)).toBe(file.sha256)
      expect(bytes.length).toBe(file.bytes)
    }
    for (const file of item.hashes) {
      const bytes = await fs.readFile(
        path.join(stage, 'runtime', plan.slug, item.version, file.path),
      )
      expect(hash(bytes)).toBe(file.sha256)
      expect(bytes.length).toBe(file.bytes)
    }
  }
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, origin)
      if (url.pathname.startsWith('/host/')) {
        const slug = url.pathname.slice(6),
          item = catalog[slug]
        if (!item) throw Error('UNKNOWN_HOST')
        res.setHeader('content-type', 'text/html')
        res.end(
          `<style>body{margin:0}iframe{width:100%;height:100vh;border:0;display:block}</style><iframe sandbox="allow-scripts" src="/runtime/${slug}/${item.version}/index.html"></iframe>`,
        )
        return
      }
      const [, , slug, version, ...parts] = url.pathname.split('/'),
        item = catalog[slug],
        file = '/' + parts.join('/')
      if (!item || item.version !== version || !item.files.includes(file))
        throw Error('NOT_ALLOWED')
      res.setHeader(
        'content-type',
        file.endsWith('.js')
          ? 'text/javascript'
          : file.endsWith('.css')
            ? 'text/css'
            : file.endsWith('.html')
              ? 'text/html'
              : 'text/plain',
      )
      res.setHeader(
        'content-security-policy',
        internalPreviewPolicy(`${origin}/runtime/${slug}/${version}/`, []),
      )
      res.setHeader('access-control-allow-origin', '*')
      res.end(await fs.readFile(path.join(stage, url.pathname)))
    } catch {
      res.writeHead(404)
      res.end()
    }
  })
  await new Promise((resolve) => server.listen(5177, '127.0.0.1', resolve))
  const browser = await chromium.launch({ headless: true })
  try {
    for (const plan of plans)
      for (const [width, height] of [
        [1280, 800],
        [390, 844],
      ])
        for (const run of [1, 2]) {
          const item = catalog[plan.slug],
            errors = [],
            blockedRequests = [],
            context = await browser.newContext({ viewport: { width, height } }),
            page = await context.newPage()
          page.on('pageerror', (e) => errors.push(e.message))
          page.on('console', (m) => {
            if (m.type() === 'error') errors.push(m.text())
          })
          await page.route('**/*', (route) => {
            const request = route.request()
            if (
              new URL(request.url()).origin === origin &&
              ['GET', 'HEAD'].includes(request.method())
            )
              return route.continue()
            blockedRequests.push({ url: request.url(), method: request.method() })
            return route.abort()
          })
          const row = {
            slug: plan.slug,
            version: item.version,
            sourceSignature: plan.sourceSignature,
            artifactSha256: hash(JSON.stringify(item.hashes)),
            sourceCheckedAt: report.checkedAt,
            width,
            height,
            run,
            sandbox: 'allow-scripts',
            check: plan.semanticCheck,
            errors,
            blockedRequests,
            passed: false,
          }
          try {
            await page.goto(origin + '/host/' + plan.slug)
            const frame = page.frameLocator('iframe')
            await expect(frame.locator('header>h1')).toBeVisible()
            const first = await page.locator('iframe').screenshot()
            row.firstCaptureSha256 = hash(first)
            row.observation = await semantic(page, frame, plan.legacy74ControlsV9.behaviorKey)
            await page.waitForTimeout(300)
            const after = await page.locator('iframe').screenshot()
            row.afterCaptureSha256 = hash(after)
            expect(row.afterCaptureSha256).not.toBe(row.firstCaptureSha256)
            row.geometry = await frame.locator('body').evaluate((el) => ({
              documentWidth: document.documentElement.scrollWidth,
              bodyWidth: el.scrollWidth,
              viewport: window.innerWidth,
              scene: (() => {
                const rect = document.querySelector('.scene').getBoundingClientRect()
                return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
              })(),
            }))
            row.overflow =
              row.geometry.documentWidth > width + 1 || row.geometry.bodyWidth > width + 1
            expect(row.overflow).toBe(false)
            expect(errors).toEqual([])
            expect(blockedRequests).toEqual([])
            if (plan.originalStatic) {
              row.originalStatic = true
              row.proofBasis = plan.proofBasis
              row.sourceOnlyActivity = false
            }
            if (plan.timedOnly) {
              row.timedOnly = true
              row.originalInput = 'none'
            }
            const evidence = path.join(stage, 'evidence')
            await fs.mkdir(evidence, { recursive: true })
            await fs.writeFile(path.join(evidence, `${plan.slug}-${width}-${run}-first.png`), first)
            await fs.writeFile(path.join(evidence, `${plan.slug}-${width}-${run}-after.png`), after)
            row.passed = true
          } catch (error) {
            row.failure = error.message
          }
          report.items.push(row)
          await context.close()
          await fs.writeFile(
            path.join(stage, 'BEHAVIOR.json'),
            JSON.stringify(report, null, 2) + String.fromCharCode(10),
          )
        }
    report.complete =
      report.items.length === plans.length * 4 && report.items.every((row) => row.passed)
    await fs.writeFile(
      path.join(stage, 'BEHAVIOR.json'),
      JSON.stringify(report, null, 2) + String.fromCharCode(10),
    )
    return report
  } finally {
    await browser.close()
    await new Promise((resolve) => server.close(resolve))
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve('apps/lab'),
    stage = path.join(root, '.wrangler/conversion-74-2026-12-10/controls/ninth-stage')
  if (process.argv.includes('author')) await authorLegacy74ControlsV9(root)
  const catalog = await prepareLegacy74ControlsV9({ root, stage })
  await fs.writeFile(
    path.join(stage, 'catalog.json'),
    JSON.stringify(catalog, null, 2) + String.fromCharCode(10),
  )
  if (process.argv.includes('verify')) {
    const report = await verifyLegacy74ControlsV9({ root, stage, catalog })
    console.log(
      JSON.stringify({
        complete: report.complete,
        passed: report.items.filter((row) => row.passed).length,
        total: report.items.length,
        failures: report.items
          .filter((row) => !row.passed)
          .map((row) => ({ slug: row.slug, width: row.width, run: row.run, failure: row.failure })),
      }),
    )
    if (!report.complete) process.exitCode = 1
  }
}
