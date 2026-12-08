import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
/* global document, innerWidth, innerHeight, getComputedStyle, addEventListener, requestAnimationFrame, setTimeout */
export function fitRootCanvasV3(configuration = {}) {
  if (!document.body) {
    addEventListener('DOMContentLoaded', () => fitRootCanvasV3(configuration), { once: true })
    return
  }
  const body = document.body,
    html = document.documentElement
  const roots = [...body.children].filter(
    (e) =>
      !['SCRIPT', 'STYLE', 'LINK', 'META', 'TEMPLATE'].includes(e.tagName) &&
      !e.hasAttribute('data-motion-practice-controls'),
  )
  const properties = [
    'width',
    'min-width',
    'max-width',
    'height',
    'min-height',
    'zoom',
    'translate',
    'transform',
    'transform-origin',
    'margin-left',
    'margin-right',
    'box-sizing',
  ]
  const tracked = new Map(
    [html, body, ...roots].map((e) => [
      e,
      new Map(
        properties.map((p) => [
          p,
          {
            original: e.style.getPropertyValue(p),
            priority: e.style.getPropertyPriority(p),
            applied: null,
          },
        ]),
      ),
    ]),
  )
  function put(e, p, value, priority = 'important') {
    e.style.setProperty(p, value, priority)
    tracked.get(e).get(p).applied = {
      value: e.style.getPropertyValue(p),
      priority: e.style.getPropertyPriority(p),
    }
  }
  function restore() {
    for (const [e, props] of tracked)
      for (const [p, v] of props) {
        if (v.applied && e.style.getPropertyValue(p) !== v.applied.value) {
          v.original = e.style.getPropertyValue(p)
          v.priority = e.style.getPropertyPriority(p)
        }
        if (v.original) e.style.setProperty(p, v.original, v.priority)
        else e.style.removeProperty(p)
        v.applied = null
      }
  }
  function bounds() {
    let left = 0,
      right = 0
    for (const e of body.querySelectorAll('*')) {
      if (
        ['SCRIPT', 'STYLE', 'LINK', 'META'].includes(e.tagName) ||
        e.closest('[data-motion-practice-controls]')
      )
        continue
      const s = getComputedStyle(e),
        r = e.getBoundingClientRect()
      if (
        !r.width ||
        !r.height ||
        s.display === 'none' ||
        s.visibility === 'hidden' ||
        +s.opacity === 0
      )
        continue
      let a = r.left,
        b = r.right
      for (let p = e.parentElement; p && p !== html; p = p.parentElement) {
        const q = getComputedStyle(p)
        if (q.visibility === 'hidden' || +q.opacity === 0) {
          b = a
          break
        }
        if (['hidden', 'clip'].includes(q.overflowX)) {
          const c = p.getBoundingClientRect()
          a = Math.max(a, c.left)
          b = Math.min(b, c.right)
        }
      }
      if (b > a) {
        left = Math.min(left, a)
        right = Math.max(right, b)
      }
    }
    return { left, right }
  }
  let pending = false
  function fit() {
    pending = false
    restore()
    const initial = bounds(),
      design = Math.max(
        innerWidth,
        configuration.designWidth ?? 0,
        innerWidth * (configuration.designWidthRatio ?? 0),
        html.scrollWidth,
        body.scrollWidth,
        initial.right - initial.left,
      )
    if (design > 8192 || !Number.isFinite(design)) return
    if (design <= innerWidth + 2 && initial.left >= -2 && initial.right <= innerWidth + 2) return
    const width = Math.ceil(design),
      ratio = Math.min(1, (innerWidth - 8) / width)
    for (const e of [html, body]) {
      put(e, 'width', '100%')
      put(e, 'min-width', '0')
      put(e, 'max-width', '100%')
      put(e, 'box-sizing', 'border-box')
      put(e, 'margin-left', '0')
      put(e, 'margin-right', '0')
    }
    for (const root of roots) {
      const style = getComputedStyle(root),
        rect = root.getBoundingClientRect()
      if (
        style.display === 'none' ||
        (!rect.width && !rect.height && !root.scrollWidth && !root.scrollHeight)
      )
        continue
      put(root, 'zoom', String(ratio))
      put(root, 'min-width', '0')
      put(root, 'max-width', 'none')
      put(root, 'box-sizing', 'border-box')
      if (rect.width >= innerWidth * 0.94) put(root, 'width', width + 'px')
      if (rect.height >= innerHeight * 0.9) {
        put(root, 'height', innerHeight / ratio + 'px')
        put(root, 'min-height', innerHeight / ratio + 'px')
      }
      if (['fixed', 'absolute'].includes(style.position) && ['auto', '0px'].includes(style.left))
        put(root, 'margin-left', '0')
      if (getComputedStyle(root).transform === 'none') put(root, 'transform', 'translateZ(0)')
    }
    for (let n = 0; n < 6; n++) {
      for (const root of roots) {
        const rect = root.getBoundingClientRect(),
          current = Number.parseFloat(root.style.zoom),
          translated = root.style.translate
        if (
          !Number.isFinite(current) ||
          rect.width > innerWidth - 2 ||
          (!translated && getComputedStyle(root).translate !== 'none')
        )
          continue
        const correction =
          rect.left < 0 ? -rect.left : rect.right > innerWidth ? innerWidth - rect.right : 0
        if (correction)
          put(
            root,
            'translate',
            (Number.parseFloat(translated) || 0) + correction / current + 'px 0',
          )
      }
      const after = bounds()
      if (
        after.left >= -1 &&
        after.right <= innerWidth + 1 &&
        body.scrollWidth <= innerWidth + 2 &&
        html.scrollWidth <= innerWidth + 2
      )
        break
      const extent = Math.max(
        innerWidth,
        after.right - Math.min(0, after.left),
        body.scrollWidth,
        html.scrollWidth,
      )
      for (const root of roots) {
        const current = Number.parseFloat(root.style.zoom)
        if (!Number.isFinite(current)) continue
        const next = current * Math.min(1, (innerWidth - 8) / extent)
        if (next < 0.04) continue
        put(root, 'zoom', String(next))
        if (after.left < 0) {
          const shift = Number.parseFloat(root.style.translate) || 0
          put(root, 'translate', shift - after.left / next + 'px 0')
        }
      }
    }
    html.dataset.motionRootCanvasV3 = JSON.stringify({
      strategy: 'fit-root-canvas-v3',
      width,
      roots: roots.length,
    })
  }
  const schedule = () => {
    if (pending) return
    pending = true
    requestAnimationFrame(() => requestAnimationFrame(fit))
  }
  if (document.readyState === 'complete') schedule()
  else
    addEventListener(
      'load',
      () => {
        schedule()
        setTimeout(schedule, 500)
        setTimeout(schedule, 1500)
      },
      { once: true },
    )
  void document.fonts?.ready.then(schedule)
  addEventListener('resize', schedule)
  for (const type of ['click', 'input', 'change'])
    addEventListener(
      type,
      () => {
        schedule()
        setTimeout(schedule, 600)
        setTimeout(schedule, 1600)
      },
      true,
    )
}
export function repairResponsiveSourceV3(text, configuration, file = '/index.html', prefix = '') {
  for (const patch of configuration.patches ?? []) {
    if (
      typeof patch.before !== 'string' ||
      !patch.before ||
      typeof patch.after !== 'string' ||
      !Number.isInteger(patch.expectedCount) ||
      patch.expectedCount < 1
    )
      throw new Error('INVALID_RESPONSIVE_V3_PATCH')
    if ((patch.file ?? '/index.html') !== file) continue
    const alternatives = [
      ...new Set([
        patch.before,
        ...(prefix
          ? (patch.alternatives ?? []).map((value) =>
              value.replaceAll('__MOTION_RUNTIME_PREFIX__', prefix.replace(/\/$/, '')),
            )
          : []),
      ]),
    ]
    const count = alternatives.reduce((sum, before) => sum + text.split(before).length - 1, 0)
    if (count !== patch.expectedCount) throw new Error('RESPONSIVE_V3_SOURCE_COUNT: ' + count)
    if (patch.after.includes('__MOTION_RUNTIME_PREFIX__') && !prefix)
      throw new Error('RESPONSIVE_V3_PREFIX_REQUIRED')
    for (const before of alternatives)
      text = text
        .split(before)
        .join(patch.after.replaceAll('__MOTION_RUNTIME_PREFIX__', prefix.replace(/\/$/, '')))
  }
  if (file !== '/index.html') return text
  if (configuration.strategy !== 'fit-root-canvas-v3')
    throw new Error('UNSUPPORTED_RESPONSIVE_V3_STRATEGY')
  if (
    configuration.designWidth != null &&
    (!Number.isFinite(configuration.designWidth) ||
      configuration.designWidth < 1 ||
      configuration.designWidth > 8192)
  )
    throw new Error('INVALID_RESPONSIVE_V3_WIDTH')
  if (
    configuration.designWidthRatio != null &&
    (!Number.isFinite(configuration.designWidthRatio) ||
      configuration.designWidthRatio < 1 ||
      configuration.designWidthRatio > 4)
  )
    throw new Error('INVALID_RESPONSIVE_V3_RATIO')
  const options = {
    ...(configuration.designWidth ? { designWidth: configuration.designWidth } : {}),
    ...(configuration.designWidthRatio ? { designWidthRatio: configuration.designWidthRatio } : {}),
  }
  if (
    configuration.practice &&
    !['typography-text', 'book-rotation', 'style-hue'].includes(configuration.practice.kind)
  )
    throw new Error('UNSUPPORTED_RESPONSIVE_PRACTICE')
  const inserted =
    (configuration.baselineCss
      ? '<style data-reconstruction="responsive-v3">' + configuration.baselineCss + '</style>'
      : '') +
    '<script data-motion-layout="fit-root-canvas-v3">(' +
    fitRootCanvasV3.toString().replaceAll('\r\n', '\n') +
    ')(' +
    JSON.stringify(options) +
    ')</script>' +
    (configuration.practice
      ? '<script data-motion-practice="authored-static-style-input-v3">(' +
        initializeResponsivePracticeV3.toString().replaceAll('\r\n', '\n') +
        ')(' +
        JSON.stringify(configuration.practice).replaceAll('<', '\u003c') +
        ')</script>'
      : '')
  if (text.split('</head>').length !== 2) throw new Error('RESPONSIVE_V3_HEAD_COUNT')
  return text.replace('</head>', inserted + '</head>')
}

export async function prepareResponsiveV3Repair({ appRoot, item, sourceSignature, repairPlan }) {
  const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
  const plan =
    repairPlan ??
    JSON.parse(
      await readFile(
        path.resolve(appRoot, '../../docs/evidence/SELF_HOSTED_RESPONSIVE_V3_REPAIRS.json'),
        'utf8',
      ),
    )
  if (!plan.complete) throw new Error('INCOMPLETE_RESPONSIVE_V3_PLAN')
  const repair = plan.items.find((row) => row.slug === item.slug)
  if (!repair) return null
  const moduleSha256 = digest((await readFile(import.meta.filename, 'utf8')).replace(/\r\n/g, '\n'))
  if (
    repair.sourceSignature !== sourceSignature ||
    repair.canonicalUrl !== item.source.canonicalUrl ||
    repair.moduleSha256 !== moduleSha256
  )
    throw new Error('RESPONSIVE_V3_SOURCE_OR_MODULE_MISMATCH')
  const assets = []
  for (const asset of repair.vendorAssets ?? []) {
    if (
      !asset.licenseCode ||
      !asset.name ||
      !asset.version ||
      !asset.path.startsWith('/__responsive_vendors__/') ||
      !asset.localPath.startsWith('content/reconstruction-dependencies/') ||
      asset.localPath.includes('..')
    )
      throw new Error('INVALID_RESPONSIVE_V3_VENDOR')
    const bytes = await readFile(path.join(appRoot, asset.localPath))
    if (digest(bytes) !== asset.sha256 || bytes.length !== asset.byteLength)
      throw new Error('RESPONSIVE_V3_VENDOR_BYTES_MISMATCH')
    assets.push({
      path: asset.path,
      bytes,
      sha256: asset.sha256,
      byteLength: bytes.length,
      kind: 'official-vendor',
      sourceUrl: asset.sourceUrl,
      vendor: {
        name: asset.name,
        version: asset.version,
        licenseCode: asset.licenseCode,
        sourceUrl: asset.sourceUrl,
      },
    })
  }
  return {
    repair,
    assets,
    excludePaths: repair.excludePaths ?? [],
    notice: repair.notice,
    provenance: {
      strategy: 'fit-root-canvas-v3',
      sourceSignature,
      transformerSha256: moduleSha256,
      repairSignature: digest(JSON.stringify(repair)),
      originalComparison: 'not-verified',
      visual: 'not-applicable',
      vendors: (repair.vendorAssets ?? []).map((asset) =>
        Object.fromEntries(Object.entries(asset).filter(([key]) => key !== 'localPath')),
      ),
    },
  }
}

export function initializeResponsivePracticeV3(configuration) {
  const initialize = () => {
    const targets = [...document.querySelectorAll(configuration.selector)]
    if (!targets.length) throw new Error('RESPONSIVE_PRACTICE_TARGET_MISSING')
    const control = document.createElement('aside')
    control.dataset.motionPracticeControls = 'true'
    control.setAttribute('aria-label', '재구성 연습 입력')
    control.style.cssText =
      'all:initial;position:fixed!important;display:block!important;left:12px!important;bottom:12px!important;max-width:calc(100vw - 24px)!important;padding:9px 12px!important;background:#fffffff0!important;color:#17212e!important;font:12px system-ui!important;border:1px solid #cbd5e1!important;border-radius:8px!important;z-index:2147483647!important;box-sizing:border-box!important'
    const label = document.createElement('label')
    label.style.cssText =
      'all:initial;display:block!important;font:12px system-ui!important;color:#17212e!important'
    if (configuration.kind === 'typography-text') {
      label.textContent = configuration.label ?? '문구를 눌러 편집하세요 · 정적 CSS 연습 입력 추가'
      for (const target of targets) {
        const initial = target.textContent
        const aliases = [...target.attributes]
          .filter((a) => a.name.startsWith('data-') && a.value === initial)
          .map((a) => a.name)
        target.contentEditable = 'true'
        target.spellcheck = false
        target.setAttribute('aria-label', 'CSS 효과 문구 편집')
        target.dataset.motionPracticeTarget = 'typography'
        target.addEventListener('input', () => {
          for (const name of aliases) target.setAttribute(name, target.textContent)
        })
      }
    } else if (['book-rotation', 'style-hue'].includes(configuration.kind)) {
      label.textContent =
        configuration.label ??
        (configuration.kind === 'style-hue'
          ? '색조 조절 · 정적 CSS 연습 입력 추가 '
          : '표지 기울기 · 정적 CSS 연습 입력 추가 ')
      const input = document.createElement('input')
      input.type = 'range'
      input.min = configuration.kind === 'style-hue' ? '-180' : '-40'
      input.max = configuration.kind === 'style-hue' ? '180' : '40'
      input.step = '1'
      input.value = '0'
      input.setAttribute(
        'aria-label',
        configuration.kind === 'style-hue' ? 'CSS 색조 조절' : '책 표지 기울기',
      )
      input.style.cssText =
        'all:revert;display:inline-block!important;width:150px!important;height:20px!important;vertical-align:middle!important;position:static!important;opacity:1!important;visibility:visible!important'
      input.addEventListener('input', () => {
        for (const target of targets) {
          if (configuration.kind === 'style-hue')
            target.style.filter = 'hue-rotate(' + Number(input.value) + 'deg)'
          else target.style.rotate = 'y ' + Number(input.value) + 'deg'
        }
      })
      label.append(input)
    } else throw new Error('UNSUPPORTED_RESPONSIVE_PRACTICE')
    control.append(label)
    document.body.append(control)
  }
  if (document.readyState === 'loading')
    addEventListener('DOMContentLoaded', initialize, { once: true })
  else initialize()
}
