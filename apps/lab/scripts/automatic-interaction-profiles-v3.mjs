import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export const policyId = 'D087-native-static-v3'
const profiles = [
  {
    slug: 'pen-01m9g8r63h99thj283s59135f2',
    canonicalUrl: 'https://codepen.io/anon/pen/QwKPxZN',
    sourceSignature: '191c8e518742c678175b20c9b41bea2810096a1e648a2a991d1b03a84f64e840',
    id: 'static-highlight-colors',
    mode: 'static',
    sentence: 'CSS is awesome and highlights are cool',
    groups: [
      ['hl-blue', ['CSS', 'highlights'], 'none'],
      ['hl-amber', ['awesome', 'cool'], 'none'],
    ],
  },
  {
    slug: 'pen-01m9g8r6nf0vmc8y5dvgjn316x',
    canonicalUrl: 'https://codepen.io/anon/pen/ByLEVgo',
    sourceSignature: '59710f63a7087cc04cf37b5c1f24c4aabe61069753a7027ba0f25a94f5fdc0ec',
    id: 'static-highlight-editorial',
    mode: 'static',
    sentence: 'The quick brown fox jumps over the lazy sleeping dog near the riverbank',
    groups: [
      ['hl-cut', ['brown', 'lazy', 'near the riverbank'], 'line-through'],
      ['hl-insert', ['quick', 'sleeping'], 'underline'],
    ],
  },
]
export function currentSha() {
  return createHash('sha256')
    .update(readFileSync(import.meta.filename))
    .digest('hex')
}
function check(condition, code) {
  if (!condition) throw Object.assign(new Error(code), { code })
}
export function resolve(artifact) {
  const profile = profiles.find((p) => p.slug === artifact?.slug)
  if (!profile) return null
  if (
    profile.sourceSignature !== artifact.sourceSignature ||
    profile.canonicalUrl !== artifact.canonicalUrl
  )
    return { status: 'held', code: 'INTERACTION_PROFILE_SOURCE_CHANGED' }
  return { status: 'available', policyId, profile: globalThis.structuredClone(profile) }
}
export function checkpointNames(id) {
  return profiles.some((p) => p.id === id) ? [id + '-render'] : []
}
export function assertStatic(artifact, row) {
  const profile = resolve(artifact)?.profile
  check(
    profile &&
      row?.slug === profile.slug &&
      row.policyId === policyId &&
      row.displayKind === 'static',
    'HIGHLIGHT_UNBOUND',
  )
  check(
    row.sentence === profile.sentence && row.visible === true && row.groups?.length === 2,
    'HIGHLIGHT_LAYOUT',
  )
  profile.groups.forEach(([name, words, decoration], i) => {
    const g = row.groups[i]
    check(
      g.name === name && g.visible === true && JSON.stringify(g.words) === JSON.stringify(words),
      'HIGHLIGHT_RANGES',
    )
    check(
      g.decoration === decoration &&
        g.background?.startsWith('oklch(') &&
        g.color?.startsWith('oklch(') &&
        g.background !== g.color,
      'HIGHLIGHT_STYLES',
    )
  })
  check(row.groups[0].background !== row.groups[1].background, 'HIGHLIGHT_COLORS')
  return true
}
export function assertObservations(id, observations) {
  const profile = profiles.find((p) => p.id === id)
  check(profile && observations?.length === 1, 'HIGHLIGHT_OBSERVATION_REQUIRED')
  return assertStatic(profile, observations[0])
}
export async function inspectStatic(artifact, frame) {
  const row = await frame.locator('#sentence').evaluate(
    async (el, { slug, policyId }) => {
      const doc = el.ownerDocument,
        win = doc.defaultView
      await doc.fonts.ready
      const visible = (r) =>
        r.width > 0 &&
        r.height > 0 &&
        r.x >= -1 &&
        r.y >= -1 &&
        r.right <= win.innerWidth + 1 &&
        r.bottom <= win.innerHeight + 1
      const groups = Array.from(win.CSS.highlights, ([name, highlight]) => {
        const ranges = Array.from(highlight),
          style = win.getComputedStyle(el, '::highlight(' + name + ')')
        return {
          name,
          words: ranges.map((r) => r.toString()),
          visible: ranges.every(
            (r) =>
              r.startContainer === el.firstChild &&
              r.endContainer === el.firstChild &&
              visible(r.getBoundingClientRect()),
          ),
          color: style.color,
          background: style.backgroundColor,
          decoration: style.textDecorationLine,
        }
      })
      return {
        slug,
        policyId,
        displayKind: 'static',
        sentence: el.innerText,
        visible:
          el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
          visible(el.getBoundingClientRect()),
        groups,
      }
    },
    { slug: artifact.slug, policyId },
  )
  assertStatic(artifact, row)
  return { ...row, semanticPassed: true }
}
export async function run(artifact, { frame, capture }) {
  const profileId = resolve(artifact)?.profile?.id
  check(profileId, 'HIGHLIGHT_UNBOUND')
  const observation = await inspectStatic(artifact, frame),
    name = checkpointNames(profileId)[0],
    image = await capture(name)
  check(/^[a-f0-9]{64}$/.test(image?.sha256), 'NATIVE_CAPTURE_HASH_REQUIRED')
  return {
    status: 'observed',
    approvalBasis: false,
    policyId,
    profileId,
    displayKind: 'static',
    sourceSignature: artifact.sourceSignature,
    canonicalUrl: artifact.canonicalUrl,
    observations: [observation],
    captures: [{ name, ...image }],
    requiredGate: 'same-source-original-local-pixel-comparison-four-independent-runs',
  }
}
