import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export const policyId = 'D087-tooltip-v4'
const profile = {
  id: 'interest-delay-tooltips',
  mode: 'interaction',
  slug: 'pen-01madhy6rezzbcvegbsrb8t8n0',
  canonicalUrl: 'https://codepen.io/editor/anon/pen/019ff341-f6c6-791f-8edd-e6043b80a6cf',
  sourceSignature: '05ae97ff9d5cf4a345c1de402df3b69d19e3c11f4604adf0d4d7df6a25f4c823',
}
const names = ['rest', 'first', 'neighbour', 'leave']
const expected = [[], ['Bright Anvil Forge'], ['Nornir'], []]
export const currentSha = () =>
  createHash('sha256')
    .update(readFileSync(import.meta.filename))
    .digest('hex')
export const checkpointNames = (id) => (id === profile.id ? [...names] : [])
export function resolve(artifact) {
  if (artifact?.slug !== profile.slug) return null
  if (
    artifact.canonicalUrl !== profile.canonicalUrl ||
    artifact.sourceSignature !== profile.sourceSignature
  )
    return { status: 'held', code: 'INTERACTION_PROFILE_SOURCE_CHANGED' }
  return { status: 'available', policyId, profile: { ...profile } }
}
function check(ok) {
  if (!ok)
    throw Object.assign(Error('TOOLTIP_BEHAVIOR_MISMATCH'), { code: 'TOOLTIP_BEHAVIOR_MISMATCH' })
}
export function assertObservations(id, rows) {
  check(id === profile.id && Array.isArray(rows) && rows.length === names.length)
  for (const [i, name] of names.entries()) {
    const row = rows[i]
    check(
      row?.name === name &&
        row.visible === true &&
        JSON.stringify(row.labels) === JSON.stringify(expected[i]),
    )
  }
  return true
}
export async function run(artifact, { frame, page, capture }) {
  check(resolve(artifact)?.status === 'available')
  const observations = [],
    captures = []
  const record = async (name) => {
    await page.waitForTimeout(600)
    const state = await frame.evaluate(() => {
      const tips = [...globalThis.document.querySelectorAll('.tip')].filter((el) =>
        el.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
      )
      return {
        labels: tips.map((el) => el.textContent.trim()),
        visible: tips.every((el) => {
          const r = el.getBoundingClientRect()
          return (
            r.width > 0 &&
            r.height > 0 &&
            r.left >= 0 &&
            r.top >= 0 &&
            r.bottom <= globalThis.innerHeight &&
            r.right <= globalThis.innerWidth &&
            globalThis.getComputedStyle(el).opacity === '1'
          )
        }),
      }
    })
    observations.push({ name, ...state })
    captures.push({ name, ...(await capture(name)) })
  }
  await page.mouse.move(1, 1)
  await record('rest')
  await frame.locator('button[interestfor="tip-1"]').hover({ timeout: 2500 })
  await record('first')
  await frame.locator('button[interestfor="tip-2"]').hover({ timeout: 2500 })
  await record('neighbour')
  await page.mouse.move(1, 1)
  await record('leave')
  assertObservations(profile.id, observations)
  return {
    status: 'observed',
    approvalBasis: false,
    policyId,
    profileId: profile.id,
    displayKind: 'interactive',
    sourceSignature: artifact.sourceSignature,
    canonicalUrl: artifact.canonicalUrl,
    observations,
    captures,
    requiredGate: 'same-native-actions-and-original-local-pixel-comparison-four-independent-runs',
  }
}
