export const codeClassificationVersion = 'code-structure-v2'

export function isCodeClassificationFile(path: string): boolean {
  return (
    /\.(?:html?|css|[cm]?js)$/i.test(path) &&
    !/(?:^|\/)(?:__[^/]*vendors?[^/]*__|__gsap_standard__|vendors?|node_modules|cdn-cgi)(?:\/|$)|\.min\.[cm]?js$/i.test(
      path,
    )
  )
}

export const codeTechnologyOptions = [
  { key: 'gsap', label: 'GSAP' },
  { key: 'html', label: 'HTML' },
  { key: 'javascript', label: 'JavaScript' },
  { key: 'jquery', label: 'jQuery' },
  { key: 'css', label: 'CSS' },
  { key: 'svg', label: 'SVG' },
  { key: 'canvas', label: 'Canvas' },
  { key: 'threejs', label: 'Three.js' },
  { key: 'webgl', label: 'WebGL' },
  { key: 'react', label: 'React' },
] as const

export const sectionLabels: Record<string, string> = {
  hero: '히어로',
  gallery: '갤러리',
  dashboard: '대시보드',
  modal: '모달',
  slider: '슬라이더',
  form: '폼',
  navigation: '내비게이션',
  loading: '로딩',
  button: '버튼',
  card: '카드',
  text: '텍스트',
  background: '배경',
  image: '이미지',
  graphics: '그래픽·아트',
}

export interface CodeClassification {
  classifier: typeof codeClassificationVersion
  basis: 'code-structure-inference' | 'source-bound-reviewed-code'
  tags: Array<{
    axis: 'section' | 'technology' | 'trigger' | 'motion' | 'technique'
    key: string
    label: string
    evidence: string
  }>
  suggestedTitle: string | null
  section: string | null
  unresolvedReason: string | null
}

export function isGenericExampleTitle(title: string): boolean {
  return (
    /^(?:here you (?:go|are)|sure does|untitled project|example|test|demo)[!. ]*$/i.test(
      title.trim(),
    ) ||
    /^https?:\/\/(?:www\.)?codepen\.io\//i.test(title.trim()) ||
    /^(?:hello[\s,!.-]*world[!.]*|안녕(?:하세요)?[\s,!]*세상[!.]*)$/i.test(title.trim()) ||
    /^CodePen\s+(?:Embed|Embedded(?:\s+Pen)?)\s+(?:[A-Za-z0-9]{6,7}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\s*$/i.test(
      title.trim(),
    ) ||
    /^(?:코드펜|코드 팬)\s*(?:임베디드|임베드)(?:\s+[A-Za-z0-9-]+)?\s*$/.test(title.trim()) ||
    /^(?:(?:codepen\s*[-:·]?\s*)?(?:embedded\s*(?:pen|codepen)?|embed(?:ded)?|untitled(?:\s*pen)?|pen)|(?:codepen|embedded pen)(?:\s*[-:·]\s*(?:codepen|embedded pen))?)\s*$/i.test(
      title.trim(),
    ) ||
    !title.trim()
  )
}

/** Static inference only. It never executes code or claims visual/Hero confirmation. */
export function classifyCode(files: Array<{ path: string; text: string }>): CodeClassification {
  const relevant = files.filter((f) => isCodeClassificationFile(f.path))
  const html = relevant
    .filter((f) => /\.html?$/i.test(f.path))
    .map((f) => f.text)
    .join('\n')
    .replace(/<!--[\s\S]*?-->/g, '')
  const css =
    relevant
      .filter((f) => /\.css$/i.test(f.path))
      .map((f) => f.text)
      .join('\n') +
    [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n')
  const js = (
    relevant
      .filter((f) => /\.[cm]?js$/i.test(f.path))
      .map((f) => f.text)
      .join('\n') +
    [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
      .map((m) => (m[1]!.length <= 65536 ? m[1] : ''))
      .join('\n')
  )
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
  const markup = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
  const markers = [...markup.matchAll(/\b(?:class|id|role|aria-label)\s*=\s*["']([^"']*)["']/gi)]
    .map((m) => m[1]!.replace(/([a-z])([A-Z])/g, '$1 $2'))
    .join(' ')
    .toLowerCase()
  const has = (pattern: RegExp) => pattern.test(markers)
  const count = (tag: string) => [...markup.matchAll(new RegExp('<' + tag + '\\b', 'gi'))].length
  const tags: CodeClassification['tags'] = []
  const add = (
    axis: CodeClassification['tags'][number]['axis'],
    key: string,
    label: string,
    evidence: string,
  ) => {
    if (!tags.some((t) => t.axis === axis && t.key === key))
      tags.push({ axis, key, label, evidence })
  }
  const gsap = /\bgsap\s*\.\s*(?:to|from|fromTo|timeline|set)\s*\(/.test(js)
  const three =
    /\bnew\s+THREE\s*\.|\bnew\s+(?:WebGLRenderer|PerspectiveCamera|Scene|Mesh)\s*\(/.test(js)
  const canvas = count('canvas') > 0 || /createElement\s*\(\s*['"]canvas['"]/.test(js)
  const animated =
    /@(?:-webkit-)?keyframes\b|\banimation\s*:/i.test(css) ||
    gsap ||
    /\brequestAnimationFrame\s*\(/.test(js)
  if (gsap) add('technology', 'gsap', 'GSAP', 'gsap-call')
  if (css.trim() || /\bstyle\s*=/.test(markup))
    add('technology', 'css', 'CSS', 'stylesheet-or-inline-style')
  if (count('svg')) add('technology', 'svg', 'SVG', 'svg-element')
  if (canvas && /getContext\s*\(\s*['"]2d['"]/.test(js))
    add('technology', 'canvas', 'Canvas', 'canvas-and-2d-context')
  if (three) add('technology', 'threejs', 'Three.js', 'three-scene-construction')
  if (three || /getContext\s*\(\s*['"](?:webgl2?|experimental-webgl)['"]/.test(js))
    add('technology', 'webgl', 'WebGL', 'webgl-renderer')
  if (/\bReact\s*\.\s*createElement\s*\(|\bReactDOM\s*\.\s*(?:render|createRoot)\s*\(/.test(js))
    add('technology', 'react', 'React', 'react-render-call')
  if (/:hover\b/.test(css) || /addEventListener\s*\(\s*['"](?:mouseenter|mouseover)['"]/.test(js))
    add('trigger', 'hover', '호버', 'hover-selector-or-listener')
  if (/addEventListener\s*\(\s*['"](?:mousemove|pointermove)['"]/.test(js))
    add('trigger', 'pointer', '포인터', 'pointer-move-listener')
  if (
    /\bscrollTrigger\s*:|\bScrollTrigger\s*\.\s*create\s*\(|addEventListener\s*\(\s*['"]scroll['"]/.test(
      js,
    )
  )
    add('trigger', 'scroll', '스크롤', 'scroll-trigger-or-listener')
  if (/\bDraggable\s*\.\s*create\s*\(/.test(js)) {
    add('trigger', 'drag', '드래그', 'draggable-create')
    add('technique', 'draggable', 'Draggable', 'draggable-create')
  }
  if (/\bgsap\s*\.\s*timeline\s*\(/.test(js))
    add('technique', 'timeline', '타임라인', 'gsap-timeline-call')
  if (/\bstagger\s*:/.test(js)) add('technique', 'stagger', '스태거', 'stagger-option')
  if (/\bscrollTrigger\s*:|\bScrollTrigger\s*\.\s*create\s*\(/.test(js))
    add('technique', 'scroll-trigger', 'ScrollTrigger', 'scroll-trigger-call')
  if (/\bScrollSmoother\s*\.\s*create\s*\(/.test(js))
    add('technique', 'scroll-smoother', 'ScrollSmoother', 'scroll-smoother-call')
  if (animated && /\bscale(?:3d|X|Y)?\s*\(|\bscale\s*:/.test(css + js))
    add('motion', 'scale', '스케일', 'animated-scale')
  if (animated && /stroke-dash(?:array|offset)/.test(css + markup + js))
    add('motion', 'draw', '그리기', 'animated-stroke-dash')
  const shapes = ['path', 'circle', 'ellipse', 'rect', 'polygon', 'polyline'].reduce(
    (n, t) => n + count(t),
    0,
  )
  let section: string | null = null
  let sectionEvidence = ''
  const choose = (key: string, evidence: string) => {
    if (!section) {
      section = key
      sectionEvidence = evidence
    }
  }
  if (three || canvas) choose('graphics', 'dominant-rendering-surface')
  if (count('dialog') || /\bdialog\b/.test(markers)) choose('modal', 'dialog-element-or-role')
  if (count('form') || count('input') + count('textarea') + count('select') >= 2)
    choose('form', 'form-or-multiple-fields')
  if (
    (count('nav') && count('a') >= 2) ||
    (has(/\b(?:navbar|navigation|menu|accordion|pagination)\b/) &&
      count('a') + count('button') >= 2)
  )
    choose('navigation', 'navigation-structure')
  if (
    has(/\b(?:carousel|swiper|slideshow|slider)\b/) &&
    count('img') + count('article') + [...markers.matchAll(/\bslide\b/g)].length >= 2
  )
    choose('slider', 'carousel-with-multiple-items')
  if (has(/\b(?:gallery|masonry|lightbox)\b/) && count('img') >= 3)
    choose('gallery', 'gallery-with-images')
  if (
    has(/\b(?:dashboard|kanban|analytics)\b/) &&
    count('article') + count('canvas') + count('table') > 0
  )
    choose('dashboard', 'dashboard-structure')
  if (has(/\b(?:loader|loading|spinner|preloader|progressbar|progress-bar)\b/) && animated)
    choose('loading', 'animated-loading-marker')
  if (
    has(/\b(?:card|cards|pricing-card|profile-card)\b/) &&
    count('article') + count('img') + count('h2') > 0
  )
    choose('card', 'card-content-structure')
  if (
    (count('button') === 1 || has(/\bbutton\b/)) &&
    count('h1') + count('h2') + count('article') === 0 &&
    /:hover\b|:active\b/.test(css) &&
    !canvas &&
    shapes < 4
  )
    choose('button', 'button-with-interaction')
  if (
    has(/\b(?:text|typography|letters?|typewriter|marquee|headline|text-animation|split-text)\b/) &&
    animated
  )
    choose('text', 'animated-typography-marker')
  if (has(/\b(?:background|starfield|particle-field|wallpaper|bokeh)\b/) && animated)
    choose('background', 'animated-background-marker')
  if (count('img') && !canvas && !three) choose('image', 'image-element')
  const cssArt =
    animated &&
    count('div') > 0 &&
    (has(
      /\b(?:cube|sphere|orb|ball|shape|square|circle|flower|heart|star|bubble|planet|face|rings?|spiral|art|illustration)\b/,
    ) ||
      (/\b(?:clip-path|box-shadow|border-radius)\s*:|(?:linear|radial|conic)-gradient\s*\(/.test(
        css,
      ) &&
        /\bwidth\s*:/.test(css) &&
        /\bheight\s*:/.test(css) &&
        markup
          .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, '')
          .replace(/<[^>]*>/g, '')
          .trim().length < 120))
  if (three || canvas || shapes >= 2 || cssArt) choose('graphics', 'drawn-or-animated-visual')
  if (count('table') && count('tr') > 1) choose('dashboard', 'structured-table')
  if (
    count('marquee') ||
    (count('a') && /:hover/.test(css) && /text-decoration|underline/.test(css))
  )
    choose('text', 'moving-or-decorated-text')
  if (has(/\b(?:cursor|pointer|particles?)\b/) && /(?:mouse|pointer)move/i.test(js))
    choose('graphics', 'pointer-driven-visual')
  if (count('input') && /type\s*=\s*["'](?:checkbox|radio|range)["']/i.test(markup))
    choose('form', 'interactive-field')
  if (!tags.some((tag) => tag.axis === 'technology')) {
    if (/\bjQuery\s*\(|\$\s*\(\s*['"]/.test(js) && /jquery[.\-/]/i.test(html))
      add('technology', 'jquery', 'jQuery', 'jquery-script-and-selector')
    else if (js.trim()) add('technology', 'javascript', 'JavaScript', 'script-body')
    else if (count('marquee') || count('details'))
      add('technology', 'html', 'HTML', 'native-interaction')
  }
  if (section) add('section', section, sectionLabels[section]!, sectionEvidence)

  const decodeText = (s: string) =>
    s
      .replace(/<[^>]*>/g, ' ')
      .replace(/&(?:nbsp|amp|lt|gt|quot);/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  const documentTitle = decodeText(
    html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '',
  ).replace(/^CodePen\s*[-:·]\s*/i, '')
  const subjects: Array<[RegExp, string]> = [
    [/\b(?:spheres?|orbs?)\b/, '구체'],
    [/\bcubes?\b/, '큐브'],
    [/\bclocks?\b/, '시계'],
    [/\bwaves?\b/, '물결'],
    [/\bparticles?\b/, '파티클'],
    [/\bhearts?\b/, '하트'],
    [/\bstars?\b/, '별'],
    [/\bflowers?\b/, '꽃'],
    [/\brings?\b/, '고리'],
    [/\bfaces?\b/, '얼굴'],
    [/\bplanets?\b/, '행성'],
    [/\b(?:balls?|circles?)\b/, '원'],
    [/\b(?:squares?|shapes?)\b/, '도형'],
    [/\bbubbles?\b/, '버블'],
    [/\bspirals?\b/, '나선'],
  ]
  const subject =
    subjects.find(([pattern]) => pattern.test(markers))?.[1] ??
    (/\bSphereGeometry\b/.test(js)
      ? '구체'
      : /\bBoxGeometry\b/.test(js)
        ? '큐브'
        : section === 'graphics' && shapes
          ? '도형'
          : undefined)
  const medium = three ? '3D' : canvas ? 'Canvas' : count('svg') ? 'SVG' : 'CSS'
  const rotation = animated && /\brotate(?:3d|X|Y|Z)?\s*\(|\brotation\s*:/.test(css + js)
  const suggestedTitle =
    documentTitle && !isGenericExampleTitle(documentTitle) && documentTitle.length <= 90
      ? documentTitle
      : section
        ? `${rotation ? '회전하는 ' : ''}${medium} ${subject ?? sectionLabels[section]}${animated ? ' 애니메이션' : ' 예제'}`
        : null
  return {
    classifier: codeClassificationVersion,
    basis: 'code-structure-inference',
    tags,
    suggestedTitle,
    section,
    unresolvedReason: section ? null : 'INSUFFICIENT_CODE_STRUCTURE',
  }
}
