import { describe, expect, it } from 'vitest'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { prepareGsapExtraVendor, rewriteGsapExtraVendor } from '../../scripts/gsap-extra-vendor.mjs'
const appRoot = path.resolve(import.meta.dirname, '../..')
describe('official exact-version extra GSAP vendors', () => {
  it('retains official package files byte for byte and their MIT notices', async () => {
    const plan = JSON.parse(
      await readFile(
        path.resolve(appRoot, '../../docs/evidence/SELF_HOSTED_GSAP_EXTRA_VENDOR_REPAIRS.json'),
        'utf8',
      ),
    )
    const row = plan.items[0]
    const prepared = await prepareGsapExtraVendor({
      appRoot,
      item: { slug: row.slug, source: { canonicalUrl: row.canonicalUrl } },
      sourceSignature: row.sourceSignature,
      repairPlan: plan,
    })
    expect(prepared.assets).toHaveLength(6)
    for (const asset of prepared.assets)
      expect(createHash('sha256').update(asset.bytes).digest('hex')).toBe(asset.sha256)
    const three = prepared.assets.find((a) => a.path.endsWith('/three.min.js')).bytes.toString()
    expect(three).toContain('119')
    for (const asset of prepared.assets.filter((a) => a.path.endsWith('/LICENSE')))
      expect(asset.bytes.toString()).toContain('Permission is hereby granted')
  })
  it('rejects mismatched source signatures', async () => {
    const plan = {
      strategy: 'official-extra-vendors-v1',
      items: [
        {
          slug: 'test',
          sourceSignature: 'actual',
          canonicalUrl: 'https://codepen.io/test/pen/test',
        },
      ],
    }
    await expect(
      prepareGsapExtraVendor({
        appRoot,
        item: { slug: 'test', source: { canonicalUrl: plan.items[0].canonicalUrl } },
        sourceSignature: 'changed',
        repairPlan: plan,
      }),
    ).rejects.toThrow('GSAP_EXTRA_VENDOR_SOURCE_MISMATCH')
  })
  it('preserves script sequence and fails for source count changes', () => {
    const p = {
      repair: {
        rewrites: [{ before: 'https://cdn.test/vendor.js', path: '/vendor.js', expectedCount: 1 }],
      },
    }
    expect(
      rewriteGsapExtraVendor(
        '<script src="https://cdn.test/vendor.js"></script><script>start()</script>',
        p,
        '/runtime/a/b/',
      ),
    ).toBe('<script src="/runtime/a/b/vendor.js"></script><script>start()</script>')
    expect(() => rewriteGsapExtraVendor('changed', p, '/runtime/a/b')).toThrow(
      'GSAP_EXTRA_VENDOR_SOURCE_COUNT',
    )
  })
})
