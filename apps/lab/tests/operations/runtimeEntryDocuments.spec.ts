// @vitest-environment node
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import originals from '../../server/internalPreviewCatalog.json'
import reconstructed from '../../server/reconstructedPreviewCatalog.json'
import { detectRuntimeEntryDocument } from '../../src/shared/internalPreviewDocument'
describe('배포 HTML과 동일한 runtime 진입 주소', () => {
  it('모든 승인 문서의 첫 base와 진입 메타데이터가 일치한다', () => {
    for (const [slug, item] of Object.entries({ ...originals, ...reconstructed })) {
      const html = readFileSync(
        path.join('public/runtime', slug, item.version, 'index.html'),
        'utf8',
      )
      expect(item.entryDocument, slug).toBe(detectRuntimeEntryDocument(slug, item.version, html))
    }
  }, 120000)
})
