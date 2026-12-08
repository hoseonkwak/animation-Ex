// @vitest-environment node
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import original from '../../server/internalPreviewCatalog.json'
import reconstructed from '../../server/reconstructedPreviewCatalog.json'
import { nonDeployableLibrary } from '../../scripts/deployable-assets.mjs'
describe('배포 제한 의존성 차단', () => {
  it('로컬에서 작동하는 trial도 공개 가능한 라이브러리로 세지 않는다', () => {
    expect(nonDeployableLibrary('/* *** DO NOT DEPLOY THIS FILE *** */')).toBe(true)
    expect(nonDeployableLibrary('/* This is a trial version that only works locally */')).toBe(true)
    expect(nonDeployableLibrary('/* GSAP 3.15.0, Standard No Charge license */')).toBe(false)
    expect(nonDeployableLibrary('/* CSSTransform is a Club GreenSock membership benefit */')).toBe(
      true,
    )
    expect(nonDeployableLibrary('/* CSSPlugin 3.15.0, Standard No Charge license */')).toBe(false)
    for (const plugin of [
      'DrawSVGPlugin',
      'MorphSVGPlugin',
      'ThrowPropsPlugin',
      'Physics2DPlugin',
      'GSDevTools',
    ])
      expect(
        nonDeployableLibrary('/* ' + plugin + ' is a Club GreenSock membership benefit */'),
      ).toBe(true)
    expect(nonDeployableLibrary('/* only for trial use on codepen.io */')).toBe(true)
    expect(nonDeployableLibrary('/* Free core, or for Club GreenSock members */')).toBe(false)
  })
  it('격리한 버전은 제공하지 않고 모든 활성 코드 파일은 배포 제한 문구가 없어야 한다', () => {
    const quarantine = JSON.parse(
      readFileSync(path.resolve('../../docs/evidence/SELF_HOSTED_TRIAL_QUARANTINE.json'), 'utf8'),
    )
    expect(quarantine.complete).toBe(true)
    for (const entry of quarantine.items) {
      expect((original as Record<string, { version: string }>)[entry.slug]?.version).not.toBe(
        entry.version,
      )
      expect((reconstructed as Record<string, { version: string }>)[entry.slug]?.version).not.toBe(
        entry.version,
      )
    }
    const legacy = JSON.parse(
      readFileSync(
        path.resolve(
          '../../docs/evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_QUARANTINE_2026-12-09.json',
        ),
        'utf8',
      ),
    )
    expect(legacy.complete).toBe(true)
    for (const row of legacy.items)
      expect(
        (row.kind === 'original' ? original : reconstructed)[row.slug as keyof typeof original]
          ?.version,
      ).not.toBe(row.version)
    for (const [slug, record] of Object.entries({ ...original, ...reconstructed }))
      for (const file of record.files) {
        if (!/[.](?:html|m?js)$/i.test(file)) continue
        expect(
          nonDeployableLibrary(
            readFileSync(path.join('public/runtime', slug, record.version, file)),
          ),
          slug + file,
        ).toBe(false)
      }
  }, 120000)
})
