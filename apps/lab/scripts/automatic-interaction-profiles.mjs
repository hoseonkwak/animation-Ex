import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
export function automaticInteractionProfileModuleSha256() {
  return createHash('sha256')
    .update(readFileSync(import.meta.filename))
    .digest('hex')
}
/* Source-bound native actions; never a replacement for source identity, original comparison or sandbox gates. */
export const AUTOMATIC_INTERACTION_PROFILES = Object.freeze(
  [
    {
      slug: 'pen-01m9csqxknpbxktf9hxhrn443e',
      canonicalUrl:
        'https://codepen.io/editor/chriscoyier/pen/01a04915-efec-7329-b286-6ab5c99b1819',
      sourceSignature: 'c8a3237714623dfdaa40968595adc674d23a7ecf8f4d399c3e48e8ed4221288c',
      id: 'static-css',
      mode: 'static',
      basis:
        'Static Antenna monthly mail template; five exact Sora headings and loaded, licensed font faces must render.',
    },
    {
      slug: 'pen-01m9csrz5c5mwr0vp6hbynz57y',
      canonicalUrl: 'https://codepen.io/anon/pen/01a115c6-2235-71a3-bc94-f3382c71065e',
      sourceSignature: 'c79605ed771007975e67c262439671d772aca56d9d08347e3a730cc0254e19ee',
      id: 'static-css',
      mode: 'static',
      basis:
        'Static source-rendered CSS demonstration; compare original pixels in four independent runs and label static.',
    },
    {
      slug: 'pen-01m9csryhmtz55gf60q6100zbt',
      canonicalUrl: 'https://codepen.io/anon/pen/01a1e8a8-c2dd-7642-8c62-63478ffeb975',
      sourceSignature: '4c70df4f888a4aa458498c0f7e7ffb5355cb2da3888a491a9e8e3d9195a2972c',
      id: 'static-css',
      mode: 'static',
      basis:
        'Static source-rendered CSS demonstration; compare original pixels in four independent runs and label static.',
    },
    {
      slug: 'pen-01m9csrps5f6msg4n6tjr0yhyq',
      canonicalUrl:
        'https://codepen.io/editor/chriscoyier/pen/019c0ac0-29ab-7de0-a6a6-54c15aa865c7',
      sourceSignature: '375b10a4e70819daa4d55c3802f97f7beae4fbfb9516f332e9fa7888ca3748da',
      id: 'static-css',
      mode: 'static',
      basis:
        'Static source-rendered CSS demonstration; compare original pixels in four independent runs and label static.',
    },
    {
      slug: 'pen-01m9csrbs2yan7wgg9qq6a8vk0',
      canonicalUrl: 'https://codepen.io/editor/anon/pen/019eb6e2-40ac-7b74-9d96-7ec7a621ad0d',
      sourceSignature: '4d945771fd642a8db493ede6440fbb1dbbf89afa8a255bd612eeccbdb191221e',
      id: 'hover-three-movers',
      mode: 'interaction',
      basis: 'Three positioning techniques must move content right and return on pointer exit.',
    },
    {
      slug: 'pen-01m9csrb80xcptz0wg6688h5yy',
      canonicalUrl:
        'https://codepen.io/editor/chriscoyier/pen/019f0216-9cdd-7bc3-8ecd-1934f4a3edd8',
      sourceSignature: 'dbc5ea5b4d5a353f7433245ee909ab3f4fb6486d67e38f44c346480b18330a04',
      id: 'static-css',
      mode: 'static',
      basis:
        'Static source-rendered CSS demonstration; compare original pixels in four independent runs and label static.',
    },
    {
      slug: 'pen-01m9csr443k2r3armtkgm2mgw6',
      canonicalUrl:
        'https://codepen.io/editor/chriscoyier/pen/019f2dfb-a132-73e7-b835-2088fcfa2a37',
      sourceSignature: '800b715e4112719a92394556c72da7729b609de4ef50e9544e006c305580cd55',
      id: 'marquee',
      mode: 'automatic',
      basis: 'Native marquee must move visible text under existing timed original comparison.',
    },
    {
      slug: 'pen-01m9csr3jx9ag1bx6was58fc09',
      canonicalUrl:
        'https://codepen.io/editor/chriscoyier/pen/019f2df1-e689-728f-b6be-86cede51d01e',
      sourceSignature: '4e47bd78172a03379d5d00f98007863a0dc51e60d918677d89b00f038122d313',
      id: 'number-sum',
      mode: 'interaction',
      basis:
        'Numeric form must compute positive, negative, and cleared operands in separate output.',
    },
    {
      slug: 'pen-01m9csqzsbjncvj00fwp8bgx28',
      canonicalUrl:
        'https://codepen.io/editor/chriscoyier/pen/019f942c-057e-7089-8ec3-4bc1126783ec',
      sourceSignature: 'fabe6a32fdefc4052b3e97ca131e300e081a04464bb136bf77c1fbfdc026577c',
      id: 'static-css',
      mode: 'static',
      basis:
        'Static source-rendered CSS demonstration; compare original pixels in four independent runs and label static.',
    },
    {
      slug: 'pen-01m9csqz7srag6njw6f1t477s7',
      canonicalUrl:
        'https://codepen.io/editor/chriscoyier/pen/019f8773-1011-742a-bf37-984c6687361a',
      sourceSignature: '9a217c0f1cd2b0bd4b3eec7f4c6eb8878b8d9ca4e15fdc50a964e005f7b8502d',
      id: 'static-css',
      mode: 'static',
      basis:
        'Static source-rendered CSS demonstration; compare original pixels in four independent runs and label static.',
    },
    {
      slug: 'pen-01m9csqv72b10hwfneehhe45gg',
      canonicalUrl:
        'https://codepen.io/editor/chriscoyier/pen/01a0646d-5329-74ca-b310-86bcc8c53766',
      sourceSignature: 'd1e66fbca2425fd19d96c1ae6af23a8c15c7d76b9124e4a6b5ba4b65f33bc91c',
      id: 'empty-placeholder',
      mode: 'held',
      basis: 'Only default Built on CodePen placeholder; no example content.',
    },
    {
      slug: 'pen-01m9csqtmrf51821e99z2ky5vf',
      canonicalUrl:
        'https://codepen.io/editor/chriscoyier/pen/019a82f5-7fde-72f5-90ab-d23632dd9ca6',
      sourceSignature: '54e065fd59eb7a265270a6be3471f586d0a743c86890e029a2cc62e026b50c48',
      id: 'scroll-stars',
      mode: 'interaction',
      basis:
        'Root scroll timeline must move visible star geometry forward and restore after scrolling back.',
    },
    {
      slug: 'pen-01m9csqt3fv2meyyedxd2q4mr7',
      canonicalUrl:
        'https://codepen.io/editor/chriscoyier/pen/01a04f20-6cf0-7d6b-b659-95a72237c636',
      sourceSignature: '1bebbe7cdecd2159e224c372ad6effcc54ee56dae889ba9faa29e33b4167adfd',
      id: 'shadow-reference-target',
      mode: 'interaction',
      basis:
        'Label activation must focus the real shadow input, accept typed content and clear it through native editing.',
    },
    {
      slug: 'pen-01m9csqrrcdf0vr9r9cymhk4k9',
      canonicalUrl:
        'https://codepen.io/editor/chriscoyier/pen/01a18dfb-8c81-74a1-a218-f53a47016c9c',
      sourceSignature: 'f8d23718e9591e9476cdfe49a05b69f0375f45fd6754dc518d578a25adfb5233',
      id: 'static-css',
      mode: 'static',
      basis:
        'Static source-rendered CSS demonstration; compare original pixels in four independent runs and label static.',
    },
  ].map(Object.freeze),
)

export function resolveAutomaticInteractionProfile(artifact) {
  const profile = AUTOMATIC_INTERACTION_PROFILES.find((p) => p.slug === artifact.slug)
  if (!profile) return null
  if (
    profile.canonicalUrl !== artifact.canonicalUrl ||
    profile.sourceSignature !== artifact.sourceSignature
  ) {
    return { status: 'held', code: 'INTERACTION_PROFILE_SOURCE_CHANGED' }
  }
  return {
    status: ['interaction', 'static'].includes(profile.mode) ? 'available' : 'held',
    code:
      profile.mode === 'automatic'
        ? 'USE_AUTOMATIC_MOTION_GATE'
        : profile.mode === 'held'
          ? 'SNAPSHOT_NATIVE_PROOF_REQUIRED'
          : undefined,
    profile,
  }
}
function requireCondition(condition, code) {
  if (!condition) throw Object.assign(new Error(code), { code })
}
export function assertAutomaticInteractionObservations(id, observations) {
  if (id === 'hover-three-movers') {
    requireCondition(observations.length === 3, 'NATIVE_MOVER_CASES_MISSING')
    for (const row of observations) {
      const { before, after, restored } = row
      requireCondition(
        after.x - before.x >= 120 && Math.abs(restored.x - before.x) <= 2,
        'NATIVE_MOVER_DID_NOT_TRAVEL_AND_RETURN',
      )
      requireCondition(
        after.right <= after.containerRight + 1 &&
          before.x >= before.containerX - 1 &&
          restored.x >= restored.containerX - 1,
        'NATIVE_MOVER_ESCAPED_CONTAINER',
      )
      requireCondition(
        before.text === '🤘' && after.text === before.text && restored.text === before.text,
        'NATIVE_MOVER_CONTENT_CHANGED',
      )
    }
  } else if (id === 'number-sum') {
    requireCondition(observations.length === 4, 'NATIVE_SUM_CASES_MISSING')
    const expected = [
      [7, 5, '12'],
      [-3, 5, '2'],
      [-3, '', '-3'],
      [0, 0, '0'],
    ]
    observations.forEach((row, i) =>
      requireCondition(
        row.a === String(expected[i][0]) &&
          row.b === String(expected[i][1]) &&
          row.output === expected[i][2],
        'NATIVE_SUM_OUTPUT_INCORRECT',
      ),
    )
  } else if (id === 'scroll-stars') {
    requireCondition(observations.length === 1, 'NATIVE_SCROLL_CASE_MISSING')
    const { before, after, restored } = observations[0]
    requireCondition(
      before.stars.length >= 10 && after.y - before.y >= 100 && restored.y <= 1,
      'NATIVE_SCROLL_NOT_AVAILABLE',
    )
    const moved = before.stars.filter(
      (s, i) =>
        s.width >= 1 &&
        s.height >= 1 &&
        s.visible === true &&
        after.stars[i]?.width >= 1 &&
        after.stars[i]?.height >= 1 &&
        after.stars[i]?.visible === true &&
        Number.isFinite(after.stars[i]?.top) &&
        Math.abs(after.stars[i].top - s.top) >= 5 &&
        Math.abs(restored.stars[i]?.top - s.top) <= 2,
    )
    requireCondition(moved.length >= 10, 'NATIVE_SCROLL_STARS_NOT_MOVING')
  } else if (id === 'shadow-reference-target') {
    requireCondition(
      observations.length === 1 &&
        observations[0].labelFocus === 'real-input' &&
        observations[0].typed === 'Motion Lab' &&
        observations[0].cleared === '',
      'NATIVE_SHADOW_REFERENCE_TARGET_FAILED',
    )
  } else if (id === 'static-css') {
    requireCondition(
      observations.length === 1 && observations[0].semanticPassed === true,
      'NATIVE_STATIC_SEMANTICS_MISSING',
    )
  } else
    throw Object.assign(new Error('NATIVE_PROFILE_NOT_SUPPORTED'), {
      code: 'NATIVE_PROFILE_NOT_SUPPORTED',
    })
  return true
}
/** Call on BOTH original and local at the same action checkpoints. Caller must capture full
 * PNGs, compare original/local <=5%, verify error/network/overflow and repeat 2 viewports x2.
 * Browser automation reads isolated frames directly; no page bridge/source mutation is installed.
 */
export async function runAutomaticInteractionProfile(artifact, { frame, page, capture }) {
  const resolution = resolveAutomaticInteractionProfile(artifact)
  if (resolution?.status !== 'available')
    return resolution ?? { status: 'held', code: 'NATIVE_PROFILE_NOT_FOUND' }
  const { profile } = resolution,
    observations = [],
    captures = []
  async function checkpoint(name) {
    requireCondition(typeof capture === 'function', 'NATIVE_CAPTURE_CALLBACK_REQUIRED')
    const result = await capture(name)
    requireCondition(result && /^[a-f0-9]{64}$/.test(result.sha256), 'NATIVE_CAPTURE_HASH_REQUIRED')
    captures.push({ name, ...result })
  }
  try {
    if (profile.mode === 'static') {
      const semantic = await inspectAutomaticStaticSemantics(artifact, frame)
      observations.push(semantic)
      await checkpoint('static-render')
    } else if (profile.id === 'hover-three-movers') {
      for (let i = 1; i <= 3; i++) {
        const selector = '.container-' + i
        const state = () =>
          frame.locator(selector).evaluate((container) => {
            const mover = container.querySelector('.mover'),
              r = mover.getBoundingClientRect(),
              c = container.getBoundingClientRect()
            return {
              x: r.x,
              right: r.right,
              containerX: c.x,
              containerRight: c.right,
              text: mover.textContent.trim(),
            }
          })
        await page.mouse.move(1, 1)
        await page.waitForTimeout(500)
        const before = await state()
        await checkpoint('mover-' + i + '-before')
        await frame.locator(selector).hover({ position: { x: 120, y: 50 } })
        await page.waitForTimeout(500)
        const after = await state()
        await checkpoint('mover-' + i + '-after')
        await page.mouse.move(1, 1)
        await page.waitForTimeout(500)
        const restored = await state()
        await checkpoint('mover-' + i + '-restored')
        observations.push({ selector, before, after, restored })
      }
    } else if (profile.id === 'number-sum') {
      await checkpoint('sum-before')
      for (const [a, b] of [
        ['7', '5'],
        ['-3', '5'],
        ['-3', ''],
        ['0', '0'],
      ]) {
        await frame.locator('#a').fill(a)
        await frame.locator('#b').fill(b)
        observations.push(
          await frame.locator('form').evaluate((form) => ({
            a: form.querySelector('#a').value,
            b: form.querySelector('#b').value,
            output: form.querySelector('output#result').value,
          })),
        )
        await checkpoint('sum-' + observations.length)
      }
    } else if (profile.id === 'shadow-reference-target') {
      await checkpoint('shadow-before')
      await frame.locator('label[for="name"]').click()
      const labelFocus = await frame
        .locator('fancy-input#name')
        .evaluate((e) => e.shadowRoot.activeElement?.id ?? null)
      await checkpoint('shadow-label-focused')
      await frame.locator('fancy-input#name input#real-input').fill('Motion Lab')
      const typed = await frame.locator('fancy-input#name input#real-input').inputValue()
      await checkpoint('shadow-typed')
      await frame.locator('fancy-input#name input#real-input').fill('')
      const cleared = await frame.locator('fancy-input#name input#real-input').inputValue()
      await checkpoint('shadow-cleared')
      observations.push({ labelFocus, typed, cleared })
    } else if (profile.id === 'scroll-stars') {
      const state = () =>
        frame.locator('html').evaluate((html) => ({
          y: html.ownerDocument.defaultView.scrollY,
          stars: [...html.querySelectorAll('.star')].slice(0, 80).map((s) => {
            const r = s.getBoundingClientRect(),
              c = html.ownerDocument.defaultView.getComputedStyle(s)
            return {
              top: r.top,
              width: r.width,
              height: r.height,
              visible: c.display !== 'none' && c.visibility !== 'hidden' && Number(c.opacity) > 0,
            }
          }),
        }))
      const before = await state()
      await checkpoint('stars-before')
      await page.mouse.move(100, 100)
      await page.mouse.wheel(0, 600)
      await page.waitForTimeout(500)
      const after = await state()
      await checkpoint('stars-after')
      await page.mouse.wheel(0, -10000)
      await page.waitForTimeout(500)
      const restored = await state()
      await checkpoint('stars-restored')
      observations.push({ before, after, restored })
    }
    assertAutomaticInteractionObservations(profile.id, observations)
    return {
      status: 'observed',
      displayKind: profile.mode === 'static' ? 'static' : 'interactive',
      approvalBasis: false,
      profileId: profile.id,
      sourceSignature: artifact.sourceSignature,
      canonicalUrl: artifact.canonicalUrl,
      observations,
      captures,
      requiredGate: 'same-actions-original-local-pixel-comparison-four-independent-runs',
    }
  } catch (error) {
    return {
      status: 'held',
      code: error.code ?? 'NATIVE_ACTION_FAILED',
      profileId: profile.id,
      observations,
      captures,
    }
  }
}

export async function inspectAutomaticStaticSemantics(artifact, frame) {
  const resolution = resolveAutomaticInteractionProfile(artifact)
  requireCondition(
    resolution?.profile?.mode === 'static' && resolution.status === 'available',
    'STATIC_PROFILE_SOURCE_CHANGED',
  )
  const slug = artifact.slug
  return frame.locator('html').evaluate((html, slug) => {
    const doc = html.ownerDocument,
      style = (e) => doc.defaultView.getComputedStyle(e)
    const inspect = (selector) => {
      const e = doc.querySelector(selector)
      if (!e) return null
      const r = e.getBoundingClientRect(),
        s = style(e)
      return {
        selector,
        rect: { x: r.x, y: r.y, width: r.width, height: r.height },
        text: e.textContent.trim(),
        background: s.backgroundImage,
        color: s.backgroundColor,
        clipPath: s.clipPath,
        borderWidth: s.borderTopWidth,
        borderRadius: s.borderTopLeftRadius,
        fontSize: s.fontSize,
        fontFamily: s.fontFamily,
        lineHeight: s.lineHeight,
        display: s.display,
        visibility: s.visibility,
        opacity: s.opacity,
      }
    }
    let selectors,
      semanticPassed = false
    if (slug === 'pen-01m9csqxknpbxktf9hxhrn443e') {
      selectors = ['div[style*="font-family:Sora"]']
      const nodes = [...doc.querySelectorAll(selectors[0])]
      const texts = nodes.map((e) => e.textContent.trim())
      semanticPassed =
        JSON.stringify(texts) ===
          JSON.stringify(['Antenna', 'Your best month since the live show', '12,440', '4', '41']) &&
        nodes.every((e) => style(e).fontFamily.includes('Sora')) &&
        [...doc.fonts].some(
          (f) => f.family.replace(/["']/g, '') === 'Sora' && f.status === 'loaded',
        )
    } else if (
      slug === 'pen-01m9csrz5c5mwr0vp6hbynz57y' ||
      slug === 'pen-01m9csryhmtz55gf60q6100zbt'
    ) {
      selectors = [slug === 'pen-01m9csrz5c5mwr0vp6hbynz57y' ? '.wavy' : '.zig-zag']
      const shape = inspect(selectors[0])
      semanticPassed = Boolean(
        shape &&
        shape.rect.height === 300 &&
        shape.rect.width >= 300 &&
        shape.clipPath !== 'none' &&
        shape.background.includes('linear-gradient'),
      )
    } else if (slug === 'pen-01m9csrps5f6msg4n6tjr0yhyq') {
      selectors = ['.large-card h1', '.large-card p']
      const h = inspect(selectors[0]),
        p = inspect(selectors[1])
      semanticPassed = Boolean(
        h &&
        p &&
        h.text === 'Long Title of Blog Post about Elephant Fur' &&
        h.fontSize === '48px' &&
        h.lineHeight === '48px' &&
        p.text.startsWith('Lorem ipsum') &&
        p.rect.height > 0,
      )
    } else if (slug === 'pen-01m9csrb80xcptz0wg6688h5yy') {
      selectors = ['#el.el']
      const e = inspect(selectors[0])
      semanticPassed = Boolean(
        e && e.color === 'rgb(0, 128, 0)' && e.rect.width === 100 && e.rect.height === 100,
      )
    } else if (slug === 'pen-01m9csqzsbjncvj00fwp8bgx28') {
      selectors = ['.el']
      const e = inspect(selectors[0])
      semanticPassed = Boolean(
        e &&
        e.background.includes('conic-gradient') &&
        e.borderWidth === '6px' &&
        e.borderRadius === '24px' &&
        e.rect.width === 212 &&
        e.rect.height === 212,
      )
    } else if (slug === 'pen-01m9csqz7srag6njw6f1t477s7') {
      selectors = ['html']
      const e = inspect('html')
      semanticPassed = Boolean(
        e &&
        e.background.includes('conic-gradient') &&
        e.background.includes('longer hue') &&
        e.rect.height >= doc.defaultView.innerHeight - 1,
      )
    } else if (slug === 'pen-01m9csqrrcdf0vr9r9cymhk4k9') {
      selectors = ['body']
      const e = inspect('body')
      semanticPassed = Boolean(e && e.color.startsWith('oklch(') && e.color !== 'rgba(0, 0, 0, 0)')
    }
    const content =
      slug === 'pen-01m9csqxknpbxktf9hxhrn443e'
        ? [...doc.querySelectorAll('div[style*="font-family:Sora"]')].map((e, i) => {
            const item = inspect('div[style*="font-family:Sora"]')
            const r = e.getBoundingClientRect()
            return {
              ...item,
              selector: 'div[style*="font-family:Sora"]:' + i,
              text: e.textContent.trim(),
              fontFamily: style(e).fontFamily,
              rect: { x: r.x, y: r.y, width: r.width, height: r.height },
            }
          })
        : (selectors ?? []).map(inspect)
    semanticPassed =
      semanticPassed &&
      content.every(
        (e) => e && e.display !== 'none' && e.visibility !== 'hidden' && Number(e.opacity) > 0,
      )
    return {
      displayKind: 'static',
      ...(slug === 'pen-01m9csqxknpbxktf9hxhrn443e'
        ? { fonts: [...doc.fonts].map((f) => ({ family: f.family, status: f.status })) }
        : {}),
      semanticPassed,
      slug,
      viewport: { width: doc.defaultView.innerWidth, height: doc.defaultView.innerHeight },
      content,
    }
  }, slug)
}

export function automaticInteractionCheckpointNames(id) {
  if (id === 'static-css') return ['static-render']
  if (id === 'hover-three-movers')
    return [1, 2, 3].flatMap((i) =>
      ['before', 'after', 'restored'].map((s) => 'mover-' + i + '-' + s),
    )
  if (id === 'number-sum') return ['sum-before', 'sum-1', 'sum-2', 'sum-3', 'sum-4']
  if (id === 'shadow-reference-target')
    return ['shadow-before', 'shadow-label-focused', 'shadow-typed', 'shadow-cleared']
  if (id === 'scroll-stars') return ['stars-before', 'stars-after', 'stars-restored']
  return []
}

export function assertAutomaticStaticObservation(artifact, row) {
  const p = resolveAutomaticInteractionProfile(artifact)
  requireCondition(
    p?.status === 'available' &&
      p.profile.mode === 'static' &&
      row?.slug === artifact.slug &&
      row.displayKind === 'static' &&
      row.semanticPassed === true,
    'STATIC_PROFILE_OBSERVATION_UNBOUND',
  )
  const c = row.content,
    slug = artifact.slug
  requireCondition(
    Array.isArray(c) &&
      c.length > 0 &&
      c.every(
        (e) => e && e.display !== 'none' && e.visibility !== 'hidden' && Number(e.opacity) > 0,
      ),
    'STATIC_CONTENT_NOT_VISIBLE',
  )
  let pass = false
  if (slug === 'pen-01m9csqxknpbxktf9hxhrn443e')
    pass =
      c.length === 5 &&
      JSON.stringify(c.map((e) => e.text)) ===
        JSON.stringify(['Antenna', 'Your best month since the live show', '12,440', '4', '41']) &&
      c.every(
        (e, i) =>
          e.selector === 'div[style*="font-family:Sora"]:' + i &&
          e.fontFamily.includes('Sora') &&
          e.rect.width > 0 &&
          e.rect.height > 0,
      ) &&
      row.fonts?.some((f) => f.family.replace(/["']/g, '') === 'Sora' && f.status === 'loaded')
  else if (slug === 'pen-01m9csrz5c5mwr0vp6hbynz57y' || slug === 'pen-01m9csryhmtz55gf60q6100zbt')
    pass =
      c.length === 1 &&
      c[0].selector === (slug === 'pen-01m9csrz5c5mwr0vp6hbynz57y' ? '.wavy' : '.zig-zag') &&
      c[0].rect.width >= 300 &&
      c[0].rect.height === 300 &&
      c[0].clipPath !== 'none' &&
      c[0].background.includes('linear-gradient')
  else if (slug === 'pen-01m9csrps5f6msg4n6tjr0yhyq')
    pass =
      c.length === 2 &&
      c[0].selector === '.large-card h1' &&
      c[0].text === 'Long Title of Blog Post about Elephant Fur' &&
      c[0].fontSize === '48px' &&
      c[0].lineHeight === '48px' &&
      c[1].selector === '.large-card p' &&
      c[1].text.startsWith('Lorem ipsum') &&
      c[1].rect.height > 0
  else if (slug === 'pen-01m9csrb80xcptz0wg6688h5yy')
    pass =
      c.length === 1 &&
      c[0].selector === '#el.el' &&
      c[0].color === 'rgb(0, 128, 0)' &&
      c[0].rect.width === 100 &&
      c[0].rect.height === 100
  else if (slug === 'pen-01m9csqzsbjncvj00fwp8bgx28')
    pass =
      c.length === 1 &&
      c[0].selector === '.el' &&
      c[0].background.includes('conic-gradient') &&
      c[0].borderWidth === '6px' &&
      c[0].borderRadius === '24px' &&
      c[0].rect.width === 212 &&
      c[0].rect.height === 212
  else if (slug === 'pen-01m9csqz7srag6njw6f1t477s7')
    pass =
      c.length === 1 &&
      c[0].selector === 'html' &&
      c[0].background.includes('conic-gradient') &&
      c[0].background.includes('longer hue') &&
      c[0].rect.height >= row.viewport.height - 1
  else if (slug === 'pen-01m9csqrrcdf0vr9r9cymhk4k9')
    pass =
      c.length === 1 &&
      c[0].selector === 'body' &&
      c[0].color ===
        (row.viewport.width >= 1200
          ? 'oklch(0.8 0.1 240)'
          : row.viewport.width >= 900
            ? 'oklch(0.84 0.12 155)'
            : row.viewport.width >= 600
              ? 'oklch(0.9 0.14 95)'
              : 'oklch(0.85 0.1 50)')
  requireCondition(pass, 'STATIC_CONTENT_SEMANTICS_FAILED')
  return true
}
