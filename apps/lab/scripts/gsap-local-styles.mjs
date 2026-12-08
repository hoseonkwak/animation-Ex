import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
export const gsapDependencyStrategy = 'gsap-local-style-baseline-v1'
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
export async function prepareGsapLocalStyles({ appRoot, item, sourceSignature, repairPlan }) {
  const manifest =
    repairPlan ??
    JSON.parse(
      await readFile(
        path.resolve(appRoot, '../../docs/evidence/SELF_HOSTED_GSAP_LOCAL_STYLE_REPAIRS.json'),
        'utf8',
      ),
    )
  const repair = manifest.items.find((row) => row.slug === item.slug)
  if (!repair) return null
  if (
    repair.sourceSignature !== sourceSignature ||
    repair.canonicalUrl !== item.source.canonicalUrl
  )
    throw new Error('GSAP_LOCAL_STYLE_SOURCE_MISMATCH: ' + item.slug)
  if (repair.strategy !== gsapDependencyStrategy)
    throw new Error('GSAP_LOCAL_STYLE_STRATEGY_MISMATCH')
  if (repair.blocker) throw new Error('GSAP_LOCAL_DEPENDENCY_BLOCKED: ' + repair.blocker)
  const transformerSha256 = digest(
    (await readFile(import.meta.filename, 'utf8')).replace(/\r\n/g, '\n'),
  )
  return {
    repair,
    notice: repair.notice,
    provenance: {
      strategy: gsapDependencyStrategy,
      transformerSha256,
      sourceSignature,
      repairSignature: digest(JSON.stringify(repair)),
      externalStyles: 'replaced-with-explicit-reconstruction-baseline',
      originalComparison: 'not-verified',
      visual: 'not-applicable',
    },
  }
}
export function rewriteGsapLocalStyles(html, prepared) {
  if (!prepared) return html
  let text = html
  for (const patch of prepared.repair.patches) {
    const count = text.split(patch.before).length - 1
    if (count !== patch.expectedCount)
      throw new Error('GSAP_LOCAL_STYLE_PATCH_COUNT: ' + count + ' expected ' + patch.expectedCount)
    text = text.split(patch.before).join(patch.after)
  }
  if (prepared.repair.baselineCss) {
    if (text.split('</head>').length !== 2) throw new Error('GSAP_LOCAL_STYLE_HEAD_COUNT')
    text = text.replace(
      '</head>',
      '<style data-reconstruction="local-style-baseline-v1">' +
        prepared.repair.baselineCss +
        '</style>\n</head>',
    )
  }
  return text
}
