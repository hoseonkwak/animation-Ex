// @vitest-environment node
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import catalog from '../../server/reconstructedPreviewCatalog.json'

describe('재구성 원본 파일의 재현 가능한 보관', () => {
  it('발행된 새 저작의 저장소 바이트와 검증한 입력 서명이 일치한다', () => {
    const manifest = JSON.parse(
      readFileSync(
        path.resolve('../../docs/evidence/SELF_HOSTED_RECONSTRUCTION_PLAN.json'),
        'utf8',
      ),
    )
    for (const plan of manifest.items.filter(
      (item: { slug: string; kind: string }) =>
        item.kind === 'authored' && Object.hasOwn(catalog, item.slug),
    )) {
      for (const file of plan.files) {
        const bytes = readFileSync(path.join('content/reconstructions', plan.slug, file.path))
        expect(createHash('sha256').update(bytes).digest('hex'), plan.slug + file.path).toBe(
          file.sha256,
        )
      }
    }
  })
})
