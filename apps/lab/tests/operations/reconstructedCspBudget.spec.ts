// @vitest-environment node
import { describe, expect, it } from 'vitest'
import catalog from '../../server/reconstructedPreviewCatalog.json'
import { internalPreviewPolicy } from '../../src/shared/internalPreviewPolicy'

describe('reconstructed runtime CSP transport budget', () => {
  it('keeps published policies below the Node header parser budget', () => {
    for (const [slug, snapshot] of Object.entries(catalog)) {
      const prefix = `https://kwak-motion-lab-production.kwak-motion-lab.workers.dev/runtime/${slug}/${snapshot.version}/`
      const policy = internalPreviewPolicy(prefix, snapshot.origins)
      expect(Buffer.byteLength(policy), slug).toBeLessThan(8192)
      expect(policy, slug).toContain('sandbox allow-scripts')
    }
  })
  it('does not grant inherited acquisition domains to the verified local Swiper', () => {
    const snapshot = catalog['bulk-01m36en9m7b11ccdd4ppkkxyk9']
    expect(snapshot.origins).toEqual([])
  })
})
