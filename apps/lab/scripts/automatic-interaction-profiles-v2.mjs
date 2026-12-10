/* global document */
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

// Version 2 source-bound semantics. The original v1 module remains byte-for-byte frozen.
export const AUTOMATIC_INTERACTION_POLICY_V2 = 'D087-native-static-v2'
export const AUTOMATIC_INTERACTION_PROFILES_V2 = Object.freeze([
  Object.freeze({
    slug: 'pen-01m9csrj51vwbfcrdcbgz6tdyg',
    canonicalUrl: 'https://codepen.io/editor/chriscoyier/pen/019c824b-dc8e-715f-8263-4fbc4a7ca47d',
    sourceSignature: '838102e13d0dab1fb785e19a4399a25b518c99dea34e7316eb263cd8bed50308',
    id: 'pinch-zoom-native-bounds',
    mode: 'interaction',
    basis:
      'Original component wheel scaling, real target translation/reversal and minScale public-property bound. Source provides no separate min-scale widget; the actual component API is exercised, not browser zoom.',
  }),
  Object.freeze({
    slug: 'pen-01m9csqvrcm6g8wsw3v808gsmm',
    canonicalUrl: 'https://codepen.io/editor/chriscoyier/pen/01a04996-c7e8-778c-a054-536a7c7c6b14',
    sourceSignature: 'ba77a472e7c47dd1096fe37c1fa02230ed38e7e3259caebbcec4115f3d955fbf',
    id: 'static-mermaid-timeline',
    mode: 'static',
    basis:
      'Source-exported static SVG CSS-history timeline, eight years and actual diagram text/geometry; three licensed text font roles. This does not claim a running Mermaid JS engine or supplied Open Sans font.',
  }),
  Object.freeze({
    slug: 'pen-01m9csqy4r7fsmae7jv0c7t55w',
    canonicalUrl: 'https://codepen.io/editor/chriscoyier/pen/01a0491c-a395-70aa-94d1-3470ca6318fa',
    sourceSignature: '1ac11291d6be4eff116e290138d874aa4c451f56c39adf2535c35fa65c336c0f',
    id: 'static-roboto-mail',
    mode: 'static',
    basis:
      'Source-authored 520px Mermaid newsletter layout, serif heading and native system/Roboto fallback CTA. Declared Roboto is not falsely claimed as the selected face on every OS.',
  }),
])
export function automaticInteractionProfileModuleSha256V2() {
  return createHash('sha256')
    .update(readFileSync(import.meta.filename))
    .digest('hex')
}
function requireCondition(ok, code) {
  if (!ok) throw Object.assign(new Error(code), { code })
}
export function resolveAutomaticInteractionProfileV2(artifact) {
  const profile = AUTOMATIC_INTERACTION_PROFILES_V2.find((p) => p.slug === artifact?.slug)
  if (!profile) return null
  if (
    profile.canonicalUrl !== artifact.canonicalUrl ||
    profile.sourceSignature !== artifact.sourceSignature
  )
    return { status: 'held', code: 'INTERACTION_PROFILE_SOURCE_CHANGED' }
  return { status: 'available', policyId: AUTOMATIC_INTERACTION_POLICY_V2, profile }
}
export function automaticInteractionCheckpointNamesV2(id) {
  if (id === 'pinch-zoom-native-bounds')
    return [
      'pinch-initial',
      'pinch-zoomed',
      'pinch-dragged',
      'pinch-returned',
      'pinch-zoomed-out',
      'pinch-min-raised',
      'pinch-min-blocked',
      'pinch-restored',
    ]
  return id === 'static-roboto-mail'
    ? ['roboto-mail-static-render']
    : id === 'static-mermaid-timeline'
      ? ['mermaid-timeline-static-render']
      : []
}
export function assertAutomaticStaticObservationV2(artifact, row) {
  if (artifact.slug === 'pen-01m9csqvrcm6g8wsw3v808gsmm')
    return assertMermaidTimelineObservation(artifact, row)
  const resolution = resolveAutomaticInteractionProfileV2(artifact)
  requireCondition(
    resolution?.status === 'available' &&
      row?.slug === artifact.slug &&
      row.policyId === AUTOMATIC_INTERACTION_POLICY_V2 &&
      row.displayKind === 'static',
    'V2_STATIC_OBSERVATION_UNBOUND',
  )
  const { heading, cta, mail, fonts, viewport } = row
  requireCondition(
    mail?.role === 'article' &&
      mail.label === 'New in Halyard: quiet drafts' &&
      mail.emailRole === 'email' &&
      Math.abs(mail.rect.width - Math.min(viewport.clientWidth, 520)) <= 1,
    'V2_MAIL_LAYOUT_INCORRECT',
  )
  requireCondition(
    heading?.text === 'Memaid Diagrams, now on CodePen' &&
      heading.fontFamily.startsWith('Charter, Georgia, Cambria') &&
      heading.fontSize === '24px' &&
      heading.fontWeight === '700' &&
      heading.rect.width > 0 &&
      heading.rect.height > 0 &&
      heading.rect.x >= mail.rect.x - 1 &&
      heading.rect.right <= mail.rect.right + 1,
    'V2_MAIL_HEADING_INCORRECT',
  )
  requireCondition(
    cta?.text === 'Explore Mermaid Examples' &&
      cta.href === 'https://codepen.io/collection/xepBVz' &&
      cta.target === '_blank' &&
      cta.fontFamily
        .replaceAll('"', '')
        .includes(
          '-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif',
        ) &&
      cta.fontSize === '16px' &&
      cta.fontWeight === '600' &&
      cta.backgroundColor === 'rgb(29, 78, 216)' &&
      cta.rect.width > 0 &&
      cta.rect.height > 0 &&
      cta.rect.x >= mail.rect.x - 1 &&
      cta.rect.right <= mail.rect.right + 1,
    'V2_MAIL_CTA_INCORRECT',
  )
  requireCondition(
    row.visibleText.includes('CodePen now supports Mermaid as a Block.') &&
      row.visibleText.includes('A .mmd or .mermaid file.') &&
      row.visibleText.includes('Within Markdown .md files') &&
      row.visibleText.includes('— Team CodePen'),
    'V2_MAIL_CONTENT_MISSING',
  )
  requireCondition(
    row.fontRole === 'source-defined-serif-heading-and-system-roboto-fallback' &&
      Array.isArray(fonts) &&
      fonts.length > 0 &&
      fonts.every(
        (f) =>
          f.family.replace(/["']/g, '') === 'Roboto' && ['loaded', 'unloaded'].includes(f.status),
      ),
    'V2_MAIL_FONT_DECLARATION_OR_RENDER_FAILED',
  )
  requireCondition(
    row.geometry.documentWidth <= viewport.width &&
      row.geometry.bodyWidth <= viewport.width &&
      [heading, cta].every(
        (e) => e.display !== 'none' && e.visibility !== 'hidden' && Number(e.opacity) > 0,
      ),
    'V2_MAIL_NOT_VISIBLE_OR_OVERFLOW',
  )
  return true
}
export async function inspectAutomaticStaticSemanticsV2(artifact, frame) {
  if (artifact.slug === 'pen-01m9csqvrcm6g8wsw3v808gsmm')
    return inspectMermaidTimelineSemantics(artifact, frame)
  requireCondition(
    resolveAutomaticInteractionProfileV2(artifact)?.status === 'available',
    'V2_STATIC_SOURCE_UNBOUND',
  )
  await frame.evaluate(() => document.fonts.ready)
  const row = await frame.locator('html').evaluate(
    (html, { slug, policyId }) => {
      const doc = html.ownerDocument,
        win = doc.defaultView,
        style = (e) => win.getComputedStyle(e),
        rect = (e) => {
          const r = e.getBoundingClientRect()
          return {
            x: r.x,
            y: r.y,
            width: r.width,
            height: r.height,
            right: r.right,
            bottom: r.bottom,
          }
        }
      const article = doc.querySelector('[role="article"][aria-roledescription="email"]'),
        container = article?.querySelector('div[style*="max-width:520px"]'),
        heading = [...(article?.querySelectorAll('div') ?? [])].find(
          (e) => e.textContent.trim() === 'Memaid Diagrams, now on CodePen',
        ),
        cta = [...doc.querySelectorAll('a')].find(
          (e) => e.textContent.trim() === 'Explore Mermaid Examples',
        )
      const element = (e) => {
        if (!e) return null
        const s = style(e)
        return {
          text: e.textContent.trim(),
          fontFamily: s.fontFamily,
          fontSize: s.fontSize,
          fontWeight: s.fontWeight,
          backgroundColor: s.backgroundColor,
          display: s.display,
          visibility: s.visibility,
          opacity: s.opacity,
          rect: rect(e),
        }
      }
      return {
        slug,
        policyId,
        displayKind: 'static',
        fontRole: 'source-defined-serif-heading-and-system-roboto-fallback',
        viewport: { width: win.innerWidth, height: win.innerHeight, clientWidth: html.clientWidth },
        geometry: { documentWidth: html.scrollWidth, bodyWidth: doc.body.scrollWidth },
        mail:
          article && container
            ? {
                role: article.getAttribute('role'),
                label: article.getAttribute('aria-label'),
                emailRole: article.getAttribute('aria-roledescription'),
                rect: rect(container),
              }
            : null,
        heading: element(heading),
        cta: cta
          ? { ...element(cta), href: cta.getAttribute('href'), target: cta.getAttribute('target') }
          : null,
        visibleText: article?.innerText ?? '',
        fonts: [...doc.fonts]
          .filter((f) => f.family.replace(/["']/g, '') === 'Roboto')
          .map((f) => ({ family: f.family, weight: f.weight, status: f.status })),
      }
    },
    { slug: artifact.slug, policyId: AUTOMATIC_INTERACTION_POLICY_V2 },
  )
  assertAutomaticStaticObservationV2(artifact, row)
  return row
}
export async function runAutomaticInteractionProfileV2(artifact, { frame, page, capture }) {
  if (resolveAutomaticInteractionProfileV2(artifact)?.profile?.id === 'pinch-zoom-native-bounds')
    return runPinchZoomNativeProfile(artifact, { frame, page, capture })
  const resolution = resolveAutomaticInteractionProfileV2(artifact)
  if (resolution?.status !== 'available')
    return resolution ?? { status: 'held', code: 'NATIVE_PROFILE_NOT_FOUND' }
  try {
    requireCondition(typeof capture === 'function', 'NATIVE_CAPTURE_CALLBACK_REQUIRED')
    const observation = await inspectAutomaticStaticSemanticsV2(artifact, frame),
      name = automaticInteractionCheckpointNamesV2(resolution.profile.id)[0],
      image = await capture(name)
    requireCondition(/^[a-f0-9]{64}$/.test(image?.sha256), 'NATIVE_CAPTURE_HASH_REQUIRED')
    return {
      status: 'observed',
      approvalBasis: false,
      policyId: AUTOMATIC_INTERACTION_POLICY_V2,
      profileId: resolution.profile.id,
      displayKind: 'static',
      sourceSignature: artifact.sourceSignature,
      canonicalUrl: artifact.canonicalUrl,
      observations: [observation],
      captures: [{ name, ...image }],
      requiredGate: 'same-source-original-local-pixel-comparison-four-independent-runs',
    }
  } catch (error) {
    return {
      status: 'held',
      code: error.code ?? 'V2_STATIC_PROBE_FAILED',
      policyId: AUTOMATIC_INTERACTION_POLICY_V2,
    }
  }
}

export function assertAutomaticInteractionObservationsV2(id, observations) {
  requireCondition(observations?.length === 1, 'V2_STATIC_OBSERVATION_REQUIRED')
  const profile = AUTOMATIC_INTERACTION_PROFILES_V2.find(
    (p) => p.id === id && p.slug === observations[0].slug,
  )
  requireCondition(profile, 'V2_STATIC_PROFILE_UNKNOWN')
  if (id === 'pinch-zoom-native-bounds') return assertPinchZoomObservation(profile, observations[0])
  return assertAutomaticStaticObservationV2(profile, observations[0])
}

function assertMermaidTimelineObservation(artifact, row) {
  requireCondition(
    resolveAutomaticInteractionProfileV2(artifact)?.status === 'available' &&
      row?.slug === artifact.slug &&
      row.policyId === AUTOMATIC_INTERACTION_POLICY_V2 &&
      row.displayKind === 'static',
    'V2_STATIC_OBSERVATION_UNBOUND',
  )
  const { heading, paragraph, code, diagram, fonts, viewport, geometry } = row
  requireCondition(
    heading?.text === 'Timeline: A Brief History of CSS' &&
      heading.fontFamily.replaceAll('"', '').startsWith('Bricolage Grotesque,') &&
      heading.fontWeight === '800' &&
      Math.abs(parseFloat(heading.fontSize) - Math.min(44, Math.max(32, viewport.width * 0.05))) <
        0.1,
    'V2_TIMELINE_HEADING_INCORRECT',
  )
  requireCondition(
    paragraph?.fontFamily.replaceAll('"', '').startsWith('Public Sans,') &&
      paragraph.text.includes("The timeline is one of Mermaid's") &&
      code?.fontFamily.replaceAll('"', '').startsWith('JetBrains Mono,') &&
      code.text === ':',
    'V2_TIMELINE_TEXT_FONT_ROLES_INCORRECT',
  )
  requireCondition(
    diagram?.id === 'mermaid-fence-0' &&
      diagram.role === 'graphics-document document' &&
      diagram.semanticRole === 'timeline' &&
      Math.abs(diagram.viewBox.width - 1990) < 0.1 &&
      diagram.rect.width > 100 &&
      diagram.rect.height > 32 &&
      diagram.textNodes.length >= 20 &&
      [1994, 1996, 1998, 2005, 2009, 2015, 2017, 2023].every((y) =>
        diagram.textNodes.includes(String(y)),
      ),
    'V2_TIMELINE_SVG_CONTENT_MISSING',
  )
  const events = diagram.textNodes.join('').replace(/\s+/g, '')
  requireCondition(
    [
      'HåkonWiumLieproposesCSS',
      'CSS1becomesaW3CRecommendation',
      'Flexboxgoesmainstream',
      'Gridshipsineverymajorbrowser',
      'Containerqueriesland',
    ].every((s) => events.includes(s)),
    'V2_TIMELINE_EVENTS_MISSING',
  )
  const required = ['Bricolage Grotesque', 'Public Sans', 'JetBrains Mono']
  requireCondition(
    row.fontRole === 'three-declared-text-fonts-and-native-svg-system-fallback' &&
      Array.isArray(fonts) &&
      required.every((family) =>
        fonts.some((f) => f.family.replace(/["']/g, '') === family && f.status === 'loaded'),
      ) &&
      fonts.every(
        (f) =>
          required.includes(f.family.replace(/["']/g, '')) &&
          ['loaded', 'unloaded'].includes(f.status),
      ),
    'V2_TIMELINE_FONT_FAMILY_FAILED',
  )
  requireCondition(
    geometry.documentWidth <= viewport.width &&
      geometry.bodyWidth <= viewport.width &&
      [heading, paragraph, code, diagram].every(
        (e) =>
          e.rect.width > 0 &&
          e.rect.height > 0 &&
          e.display !== 'none' &&
          e.visibility !== 'hidden' &&
          Number(e.opacity) > 0,
      ),
    'V2_TIMELINE_NOT_VISIBLE_OR_OVERFLOW',
  )
  return true
}
async function inspectMermaidTimelineSemantics(artifact, frame) {
  requireCondition(
    resolveAutomaticInteractionProfileV2(artifact)?.status === 'available',
    'V2_STATIC_SOURCE_UNBOUND',
  )
  await frame.evaluate(() => document.fonts.ready)
  const row = await frame.locator('html').evaluate(
    (html, { slug, policyId }) => {
      const doc = html.ownerDocument,
        win = doc.defaultView,
        rect = (e) => {
          const r = e.getBoundingClientRect()
          return {
            x: r.x,
            y: r.y,
            width: r.width,
            height: r.height,
            right: r.right,
            bottom: r.bottom,
          }
        },
        item = (e) => {
          if (!e) return null
          const s = win.getComputedStyle(e)
          return {
            text: e.textContent.trim(),
            fontFamily: s.fontFamily,
            fontSize: s.fontSize,
            fontWeight: s.fontWeight,
            display: s.display,
            visibility: s.visibility,
            opacity: s.opacity,
            rect: rect(e),
          }
        }
      const svg = doc.querySelector('figure.mermaid-diagram svg#mermaid-fence-0'),
        required = ['Bricolage Grotesque', 'Public Sans', 'JetBrains Mono']
      return {
        slug,
        policyId,
        displayKind: 'static',
        fontRole: 'three-declared-text-fonts-and-native-svg-system-fallback',
        viewport: { width: win.innerWidth, height: win.innerHeight, clientWidth: html.clientWidth },
        geometry: { documentWidth: html.scrollWidth, bodyWidth: doc.body.scrollWidth },
        heading: item(doc.querySelector('h1')),
        paragraph: item(doc.querySelector('p')),
        code: item(doc.querySelector('code')),
        diagram: svg
          ? {
              ...item(svg),
              id: svg.id,
              role: svg.getAttribute('role'),
              semanticRole: svg.getAttribute('aria-roledescription'),
              viewBox: { width: svg.viewBox.baseVal.width, height: svg.viewBox.baseVal.height },
              textNodes: [...svg.querySelectorAll('text')].map((e) =>
                e.textContent.replace(/\s+/g, ' ').trim(),
              ),
              fontRole: 'authored-open-sans-system-fallback-no-new-font-fetch',
            }
          : null,
        fonts: [...doc.fonts]
          .filter((f) => required.includes(f.family.replace(/["']/g, '')))
          .map((f) => ({ family: f.family, weight: f.weight, status: f.status })),
      }
    },
    { slug: artifact.slug, policyId: AUTOMATIC_INTERACTION_POLICY_V2 },
  )
  assertMermaidTimelineObservation(artifact, row)
  return row
}

function assertPinchZoomObservation(artifact, row) {
  requireCondition(
    resolveAutomaticInteractionProfileV2(artifact)?.profile?.id === 'pinch-zoom-native-bounds' &&
      row?.slug === artifact.slug &&
      row.policyId === AUTOMATIC_INTERACTION_POLICY_V2 &&
      row.displayKind === 'interactive',
    'V2_PINCH_SOURCE_UNBOUND',
  )
  const names = [
      'initial',
      'zoomed',
      'dragged',
      'returned',
      'zoomedOut',
      'minRaised',
      'minBlocked',
      'restored',
    ],
    s = row.states,
    close = (a, b, t = 0.02) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= t
  requireCondition(
    s &&
      names.every(
        (name) =>
          s[name] &&
          s[name].registered &&
          s[name].text === "I'm a pinchable header!" &&
          Number.isFinite(s[name].scale) &&
          close(s[name].scale, s[name].matrix.a, 0.001) &&
          close(s[name].scale, s[name].matrix.d, 0.001) &&
          close(s[name].x, s[name].matrix.e, 0.001) &&
          close(s[name].y, s[name].matrix.f, 0.001) &&
          s[name].target.width > 0 &&
          s[name].stage.width > 0 &&
          close(s[name].target.width / s.initial.target.width, s[name].scale, 0.01) &&
          s[name].viewportScale === s.initial.viewportScale &&
          s[name].dpr === s.initial.dpr &&
          s[name].scrollY === s.initial.scrollY &&
          s[name].overflow === 'hidden',
      ),
    'V2_PINCH_ACTUAL_TARGET_OR_BROWSER_ZOOM_FAILED',
  )
  requireCondition(
    close(s.initial.scale, 1) &&
      close(s.zoomed.scale, 1.5) &&
      close(s.zoomedOut.scale, 1) &&
      close(s.zoomedOut.target.x, s.initial.target.x, 1) &&
      close(s.zoomedOut.target.y, s.initial.target.y, 1),
    'V2_PINCH_WHEEL_SCALE_FAILED',
  )
  requireCondition(
    s.dragged.x - s.zoomed.x >= 30 &&
      s.dragged.x - s.zoomed.x <= 42 &&
      s.dragged.y - s.zoomed.y >= 4 &&
      s.dragged.y - s.zoomed.y <= 8 &&
      close(s.dragged.scale, s.zoomed.scale) &&
      close(s.dragged.target.x - s.zoomed.target.x, s.dragged.x - s.zoomed.x, 1) &&
      close(s.dragged.target.y - s.zoomed.target.y, s.dragged.y - s.zoomed.y, 1) &&
      close(s.returned.x, s.zoomed.x, 1) &&
      close(s.returned.y, s.zoomed.y, 1) &&
      close(s.returned.target.x, s.zoomed.target.x, 1) &&
      close(s.returned.target.y, s.zoomed.target.y, 1),
    'V2_PINCH_DRAG_REVERSAL_FAILED',
  )
  requireCondition(
    s.minRaised.minAttribute === '1.25' &&
      close(s.minRaised.minScale, 1.25) &&
      close(s.minRaised.scale, 1.25) &&
      close(s.minBlocked.scale, 1.25) &&
      close(s.minBlocked.x, s.minRaised.x, 1) &&
      close(s.minBlocked.y, s.minRaised.y, 1),
    'V2_PINCH_MIN_BOUND_FAILED',
  )
  requireCondition(
    close(s.restored.scale, 1) &&
      close(s.restored.x, s.initial.x, 1) &&
      close(s.restored.y, s.initial.y, 1) &&
      close(s.restored.target.width, s.initial.target.width, 1),
    'V2_PINCH_RESTORE_FAILED',
  )
  requireCondition(
    JSON.stringify(row.actions) ===
      JSON.stringify([
        'wheel:-150',
        'pointer-drag:36,6',
        'pointer-drag:-36,-6',
        'wheel:100',
        'component.minScale=1.25',
        'wheel:150',
        'component.minScale=0.01;component.setTransform({scale:1,x:0,y:0})',
      ]),
    'V2_PINCH_ACTION_SEQUENCE_CHANGED',
  )
  return true
}
async function runPinchZoomNativeProfile(artifact, { frame, page, capture }) {
  const resolution = resolveAutomaticInteractionProfileV2(artifact),
    states = {},
    captures = [],
    actions = []
  try {
    requireCondition(
      resolution?.status === 'available' && typeof capture === 'function' && page,
      'V2_PINCH_ACTION_CONTEXT_REQUIRED',
    )
    await frame.locator('pinch-zoom').evaluate(async (e) => {
      await e.ownerDocument.defaultView.customElements.whenDefined('pinch-zoom')
    })
    const target = frame.locator('pinch-zoom'),
      bounds = await target.boundingBox()
    requireCondition(bounds && bounds.width > 0 && bounds.height > 0, 'V2_PINCH_STAGE_MISSING')
    const x = bounds.x + Math.min(100, bounds.width / 3),
      y = bounds.y + Math.min(40, bounds.height / 2)
    const state = () =>
      target.evaluate((e) => {
        const win = e.ownerDocument.defaultView,
          h = e.querySelector('h1'),
          r = h.getBoundingClientRect(),
          b = e.getBoundingClientRect(),
          style = win.getComputedStyle(h),
          m = new win.DOMMatrixReadOnly(style.transform)
        return {
          registered: win.customElements.get('pinch-zoom') === e.constructor,
          text: h.textContent.trim(),
          minAttribute: e.getAttribute('min-scale'),
          minScale: e.minScale,
          scale: e.scale,
          x: e.x,
          y: e.y,
          matrix: { a: m.a, d: m.d, e: m.e, f: m.f },
          target: { x: r.x, y: r.y, width: r.width, height: r.height },
          stage: { x: b.x, y: b.y, width: b.width, height: b.height },
          overflow: win.getComputedStyle(e).overflowX,
          viewportScale: win.visualViewport?.scale ?? 1,
          dpr: win.devicePixelRatio,
          scrollY: win.scrollY,
        }
      })
    async function checkpoint(key, name) {
      states[key] = await state()
      const image = await capture(name)
      requireCondition(/^[a-f0-9]{64}$/.test(image?.sha256), 'NATIVE_CAPTURE_HASH_REQUIRED')
      captures.push({ name, ...image })
    }
    await checkpoint('initial', 'pinch-initial')
    await page.mouse.move(x, y)
    await page.mouse.wheel(0, -150)
    actions.push('wheel:-150')
    await page.waitForTimeout(150)
    await checkpoint('zoomed', 'pinch-zoomed')
    await page.mouse.down()
    await page.mouse.move(x + 36, y + 6, { steps: 6 })
    await page.mouse.up()
    actions.push('pointer-drag:36,6')
    await page.waitForTimeout(100)
    await checkpoint('dragged', 'pinch-dragged')
    await page.mouse.down()
    await page.mouse.move(x, y, { steps: 6 })
    await page.mouse.up()
    actions.push('pointer-drag:-36,-6')
    await page.waitForTimeout(100)
    await checkpoint('returned', 'pinch-returned')
    await page.mouse.wheel(0, 100)
    actions.push('wheel:100')
    await page.waitForTimeout(150)
    await checkpoint('zoomedOut', 'pinch-zoomed-out')
    await target.evaluate((e) => {
      e.minScale = 1.25
    })
    actions.push('component.minScale=1.25')
    await checkpoint('minRaised', 'pinch-min-raised')
    await page.mouse.wheel(0, 150)
    actions.push('wheel:150')
    await page.waitForTimeout(150)
    await checkpoint('minBlocked', 'pinch-min-blocked')
    await target.evaluate((e) => {
      e.minScale = 0.01
      e.setTransform({ scale: 1, x: 0, y: 0 })
    })
    actions.push('component.minScale=0.01;component.setTransform({scale:1,x:0,y:0})')
    await checkpoint('restored', 'pinch-restored')
    const observation = {
      slug: artifact.slug,
      policyId: AUTOMATIC_INTERACTION_POLICY_V2,
      displayKind: 'interactive',
      states,
      actions,
    }
    assertPinchZoomObservation(artifact, observation)
    return {
      status: 'observed',
      approvalBasis: false,
      policyId: AUTOMATIC_INTERACTION_POLICY_V2,
      profileId: resolution.profile.id,
      displayKind: 'interactive',
      sourceSignature: artifact.sourceSignature,
      canonicalUrl: artifact.canonicalUrl,
      observations: [observation],
      captures,
      requiredGate: 'same-native-actions-and-original-local-pixel-comparison-four-independent-runs',
    }
  } catch (error) {
    return {
      status: 'held',
      code: error.code ?? 'V2_PINCH_PROBE_FAILED',
      states,
      actions,
      captures,
    }
  }
}
