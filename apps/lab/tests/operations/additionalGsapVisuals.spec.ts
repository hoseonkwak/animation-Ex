import { readFileSync } from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { readAdditionalGsapPlugins } from '../../scripts/additional-gsap-visuals-v1.mjs'
const root = process.cwd()
const sha = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex')
const support = () => ({
  version: '3.15.0',
  licenseCode: 'GSAP-standard',
  moduleSha256: sha(
    readFileSync(path.resolve('scripts/additional-gsap-visuals-v1.mjs'), 'utf8').replaceAll(
      '\r\n',
      '\n',
    ),
  ),
  plugins: [
    {
      filename: 'ScrollSmoother.min.js',
      sha256: sha(readFileSync(path.resolve('../../node_modules/gsap/dist/ScrollSmoother.min.js'))),
    },
  ],
})
describe('additional official GSAP plugin boundary', () => {
  it('preserves the verified official plugin bytes and separate license notice', async () => {
    const files = await readAdditionalGsapPlugins(root, support())
    expect(files.map((file: { path: string }) => file.path)).toEqual([
      '/__additional_gsap__/ScrollSmoother.min.js',
      '/__additional_gsap__/LICENSE-NOTICE.txt',
    ])
    expect(sha(files[0].bytes)).toBe(support().plugins[0].sha256)
    expect(files[0].bytes.toString()).toContain('ScrollSmoother 3.15.0')
    expect(files[1].bytes.toString()).toContain('https://gsap.com/standard-license')
  })
  it('rejects a producer whose bytes no longer match its recorded identity', async () => {
    await expect(
      readAdditionalGsapPlugins(root, { ...support(), moduleSha256: '0'.repeat(64) }),
    ).rejects.toThrow('MODULE_HASH')
  })
  it('rejects an unverified version and a misleading MIT label', async () => {
    await expect(
      readAdditionalGsapPlugins(root, { ...support(), version: '3.15.1' }),
    ).rejects.toThrow('VERSION_OR_LICENSE')
    await expect(
      readAdditionalGsapPlugins(root, { ...support(), licenseCode: 'MIT' }),
    ).rejects.toThrow('VERSION_OR_LICENSE')
  })
  it('rejects other plugins and traversal instead of treating them as interchangeable', async () => {
    for (const filename of ['gsap.min.js', '../ScrollSmoother.min.js', '../../package.json'])
      await expect(
        readAdditionalGsapPlugins(root, {
          ...support(),
          plugins: [{ ...support().plugins[0], filename }],
        }),
      ).rejects.toThrow('PLUGIN_NOT_ALLOWED')
  })
  it('rejects a hash mismatch and an empty plugin declaration', async () => {
    await expect(
      readAdditionalGsapPlugins(root, {
        ...support(),
        plugins: [{ ...support().plugins[0], sha256: '0'.repeat(64) }],
      }),
    ).rejects.toThrow('HASH_OR_RESTRICTED')
    await expect(readAdditionalGsapPlugins(root, { ...support(), plugins: [] })).rejects.toThrow(
      'EXACT_PLUGIN_REQUIRED',
    )
  })
})
