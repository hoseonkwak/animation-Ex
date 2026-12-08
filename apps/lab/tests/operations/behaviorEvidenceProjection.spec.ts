// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  behaviorDocumentHash,
  projectBehaviorReport,
} from '../../scripts/project-behavior-evidence.mjs'
import { verifiedAuthoredFeatureRuns } from '../../scripts/authored-feature-proof.mjs'
const identity = {
  slug: 'sample',
  version: 'v1',
  sourceSignature: 'a'.repeat(64),
  artifactSha256: 'b'.repeat(64),
}
function fixture() {
  const rows = [1, 2].map((run) => ({
    ...identity,
    width: 1280,
    height: 800,
    run,
    passed: true,
    errors: [],
    overflow: false,
    check: 'native meaningful source interaction',
    firstCaptureSha256: 'c'.repeat(64),
    afterCaptureSha256: 'd'.repeat(64),
    observation: { active: true },
    traceSamples: [1, 2, 3],
  }))
  const source = { complete: true, items: rows }
  const report = {
    complete: true,
    items: rows.map((row) => ({
      ...row,
      evidence: 'docs/evidence/source.json',
      sourceEvidenceSha256: behaviorDocumentHash(source),
      derivedOnly: 'not in source',
    })),
  }
  return { source, report }
}
describe('SHA-bound behavior detail projection', () => {
  it('preserves validator output and source detail while referencing identical duplicate fields', async () => {
    const { source, report } = fixture(),
      original = JSON.stringify(source)
    expect(
      verifiedAuthoredFeatureRuns(report, identity, { width: 1280, height: 800 }),
    ).not.toBeNull()
    const { report: projected, stats } = await projectBehaviorReport(report, async () => source)
    expect(verifiedAuthoredFeatureRuns(projected, identity, { width: 1280, height: 800 })).toEqual(
      verifiedAuthoredFeatureRuns(report, identity, { width: 1280, height: 800 }),
    )
    expect(projected.items[0]).not.toHaveProperty('traceSamples')
    expect(projected.items[0].sourceDetailReference.fields).toContain('traceSamples')
    expect(projected.items[0].derivedOnly).toBe('not in source')
    expect(JSON.stringify(source)).toBe(original)
    expect(stats.projectedRows).toBe(2)
  })
  it('rejects a source document changed after its hash was recorded', async () => {
    const { source, report } = fixture()
    source.items[0].traceSamples.push(4)
    await expect(projectBehaviorReport(report, async () => source)).rejects.toThrow(
      'SOURCE_EVIDENCE_HASH_CHANGED',
    )
  })
  it('keeps details inline when the linked source cannot be recovered', async () => {
    const { report } = fixture()
    const result = await projectBehaviorReport(report, async () => null)
    expect(result.report.items).toEqual(report.items)
  })
})
