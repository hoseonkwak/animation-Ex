// @vitest-environment node
import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { vendorIdentity, validateFontVendorAssets } from '../../scripts/capture-font-vendors.mjs'

it('선언한 CDN 패키지의 고정 버전에서만 라이선스와 메타데이터 경로를 만든다', () => {
  expect(
    vendorIdentity(
      'lil-gui',
      'https://cdn.jsdelivr.net/npm/lil-gui@0.20.0/dist/lil-gui.esm.min.js',
    ),
  ).toEqual({
    name: 'lil-gui',
    version: '0.20.0',
    root: 'https://cdn.jsdelivr.net/npm/lil-gui@0.20.0/',
  })
  expect(
    vendorIdentity('phosphor-icons', 'https://unpkg.com/phosphor-icons@1.4.2/src/index.js'),
  ).toEqual({
    name: 'phosphor-icons',
    version: '1.4.2',
    root: 'https://unpkg.com/phosphor-icons@1.4.2/',
  })
})
it('다른 패키지·호스트·자격 증명·가변 버전·쿼리 URL을 거절한다', () => {
  for (const value of [
    'http://unpkg.com/phosphor-icons@1.4.2/src/index.js',
    'https://unpkg.com.evil.test/phosphor-icons@1.4.2/src/index.js',
    'https://unpkg.com/phosphor-icons@latest/src/index.js',
    'https://unpkg.com/phosphor-icons@1x4x2/src/index.js',
    'https://unpkg.com/other@1.4.2/src/index.js',
    'https://user:secret@unpkg.com/phosphor-icons@1.4.2/src/index.js',
    'https://unpkg.com/phosphor-icons@1.4.2/src/index.js?next=local',
    'https://127.0.0.1/phosphor-icons@1.4.2/src/index.js',
    'https://unpkg.com:8443/phosphor-icons@1.4.2/src/index.js',
    'https://unpkg.com/phosphor-icons@1.4.2/src/index.js.txt',
  ])
    expect(() => vendorIdentity('phosphor-icons', value)).toThrow()
})

it('배포 입력은 원본 라이브러리와 고정 버전 메타데이터·MIT 파일이 함께 있어야 한다', () => {
  const plan = JSON.parse(
    readFileSync('../../docs/evidence/SELF_HOSTED_FONT_VENDOR_REPAIRS.json', 'utf8'),
  )
  const assets = plan.items.find((item: { status: string }) => item.status === 'acquired').assets
  for (const item of plan.items.filter((item: { status: string }) => item.status === 'acquired'))
    expect(() => validateFontVendorAssets(item.assets)).not.toThrow()
  const stylesheetAssets = structuredClone(
    plan.items.find((item: { assets: Array<{ kind: string }> }) =>
      item.assets.some((asset) => asset.kind === 'font-vendor-stylesheet'),
    ).assets,
  )
  stylesheetAssets.find(
    (asset: { kind: string }) => asset.kind === 'font-vendor-stylesheet',
  ).sourceUrl = 'https://unpkg.com/other@1.0.0/icons.css'
  expect(() => validateFontVendorAssets(stylesheetAssets)).toThrow('INVALID_VENDOR_STYLESHEET')
  for (const mutate of [
    (copy: typeof assets) => {
      copy[0].path = '../../outside.js'
    },
    (copy: typeof assets) => {
      copy[0].vendor.licenseCode = 'unknown'
    },
    (copy: typeof assets) => {
      copy[0].resolutionUrl = 'https://unpkg.com.evil.test/lil-gui@0.20.0/dist/index.js'
    },
    (copy: typeof assets) => {
      copy.splice(
        copy.findIndex((asset: { kind: string }) => asset.kind === 'font-vendor-license'),
        1,
      )
    },
    (copy: typeof assets) => {
      copy.splice(
        copy.findIndex((asset: { kind: string }) => asset.kind === 'font-vendor-metadata'),
        1,
      )
    },
  ]) {
    const copy = structuredClone(assets)
    mutate(copy)
    expect(() => validateFontVendorAssets(copy)).toThrow()
  }
})
