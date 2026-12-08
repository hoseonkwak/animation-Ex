import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { URL } from 'node:url'
import { Buffer } from 'node:buffer'
import { repairOfflineControlsV4Html } from './offline-controls-v4.mjs'
import { offlineControlImage } from './offline-controls-v2.mjs'
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')

/* global document */
function nativeValidation() {
  const input = document.querySelector('#demo')
  input.addEventListener('input', () =>
    input.classList.toggle('has-magic', /magic/i.test(input.value)),
  )
}
function nativeSearch() {
  const input = document.querySelector('#express-form-typeahead'),
    button = document.querySelector('.search-btn'),
    status = document.querySelector('#local-search-status')
  function search() {
    input.focus()
    status.textContent = input.value.trim()
      ? '로컬 검색 입력: ' + input.value.trim()
      : '검색어를 입력하세요. 실제 검색 서비스에는 전송하지 않습니다.'
  }
  button.addEventListener('click', search)
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      search()
    }
  })
}
function nativeEmailSuggestions() {
  const input = document.querySelector('.email'),
    list = document.querySelector('.autosuffix'),
    domains = ['gmail.com', 'googlemail.com', 'hotmail.com', 'yahoo.com', 'msn.com', 'aol.com']
  let selection = 0,
    values = []
  function choose(value) {
    input.value = value
    values = []
    list.replaceChildren()
    input.focus()
  }
  function render() {
    list.replaceChildren()
    values.forEach((value, index) => {
      const item = document.createElement('li')
      item.textContent = value
      item.classList.toggle('selected', index === selection)
      item.setAttribute('role', 'option')
      item.setAttribute('aria-selected', String(index === selection))
      item.addEventListener('click', () => choose(value))
      list.append(item)
    })
  }
  input.addEventListener('input', () => {
    const at = input.value.indexOf('@')
    selection = 0
    values =
      at < 1
        ? []
        : domains
            .filter((domain) => domain.startsWith(input.value.slice(at + 1).toLowerCase()))
            .map((domain) => input.value.slice(0, at) + '@' + domain)
    render()
  })
  input.addEventListener('keydown', (event) => {
    if (!values.length) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      selection = Math.max(
        0,
        Math.min(values.length - 1, selection + (event.key === 'ArrowDown' ? 1 : -1)),
      )
      render()
    } else if (event.key === 'Enter') {
      event.preventDefault()
      choose(values[selection])
    } else if (event.key === 'Escape') {
      values = []
      render()
    }
  })
  list.setAttribute('role', 'listbox')
}
const inject = (html, fn) =>
  html.replace(
    '</body>',
    '<script>(' + fn.toString().replaceAll('\r\n', '\n') + ')();</script></body>',
  )
export function repairOfflineControlsV5Html(html, repair, prefix, files = []) {
  let source = html
  if (!source.includes(repair.sourceGuard)) throw Error('OFFLINE_V5_SOURCE_GUARD_CHANGED')
  if (repair.nativeRegex) {
    source = source.replace(
      /<style\s+process=["']load input["']>[\s\S]*?<\/style>/,
      '<style>#demo.has-magic{background:red}</style>',
    )
    source = inject(source, nativeValidation)
  }
  if (repair.nativeSearch) {
    source = source
      .replace('class="search-btn" type="submit"', 'class="search-btn" type="button"')
      .replace(
        '</form>',
        '</form><p id="local-search-status" role="status">로컬 검색 입력 연습 · 외부 검색 미연결</p>',
      )
    source = inject(source, nativeSearch)
  }
  if (repair.nativeEmail) {
    source = source.replace(/<script id="rendered-js">[\s\S]*?<\/script>/, '')
    source = inject(source, nativeEmailSuggestions)
  }
  if (repair.localLid) {
    source = source
      .replace(/<script>!function\(d,s,id\)[\s\S]*?<\/script>/, '')
      .replace(
        /<svg class="twitter-logo"[\s\S]*?<\/svg>/g,
        '<svg class="twitter-logo" height="10" width="10" viewBox="0 0 400 400" aria-label="자체 샘플 화살표"><path fill="white" d="m80 200 160-120v80h80v80h-80v80Z"/></svg>',
      )
      .replace(
        /<a href="https:\/\/twitter.com\/bennettfeely" class="twitter-follow-button"[^>]*>[\s\S]*?<\/a>/,
        '<button type="button" class="local-follow" aria-pressed="false">샘플 팔로우</button>',
      )
    source = source.replace(
      '</body>',
      '<script>document.querySelector(".local-follow").addEventListener("click",function(){const on=this.getAttribute("aria-pressed")!=="true";this.setAttribute("aria-pressed",String(on));this.textContent=on?"샘플 팔로우 중":"샘플 팔로우"})</script></body>',
    )
  }
  if (repair.profileMarkup) {
    source = source.replace(
      /(<body\b[^>]*>)[\s\S]*?(<\/body>)/,
      (_tag, open, close) =>
        open +
        '<header class="hero"><h1>Profile animation</h1><p>누락된 마크업을 CSS 클래스에 맞춰 재구성한 샘플</p></header><section class="profile"><header class="user"><aside class="loves"><i class="fa fa-heart" aria-label="샘플 좋아요">♡</i><span class="count">24</span></aside><img src="' +
        offlineControlImage('profile-card-avatar') +
        '" alt="직접 제작한 샘플 프로필"><h1>Motion Maker</h1><p>Animation explorer</p><a class="button" href="#">View profile</a></header><ul class="menu"><li class="menu-item active"><i class="fa">⌂</i><a href="#">Overview</a></li><li class="menu-item"><i class="fa">◇</i><a href="#">Projects</a></li><li class="menu-item"><i class="fa">✉</i><a href="#">Messages</a></li></ul></section>' +
        close,
    )
  }
  const result = repairOfflineControlsV4Html(source, repair, prefix, files)
  const symbols =
    '.social-networks a:before{content:""!important}.social-networks a:after{font-family:system-ui,sans-serif!important}.icon-linkedin:after{content:"in"!important}.icon-facebook:after{content:"f"!important}.icon-twitch:after{content:"▣"!important}.icon-pinterest:after{content:"P"!important}.icon-vimeo:after{content:"V"!important}.icon-twitter:after{content:"↗"!important}.icon-github:after{content:"⌘"!important}.icon-instagram:after{content:"◎"!important}.fa{font-family:system-ui,sans-serif!important;font-style:normal}'
  result.html = result.html.replace(
    '</head>',
    '<style data-offline-v5>' + symbols + '</style></head>',
  )
  result.observations = {
    ...result.observations,
    nativeRegex: !!repair.nativeRegex,
    nativeEmail: !!repair.nativeEmail,
    nativeSearch: !!repair.nativeSearch,
    profileMarkup: !!repair.profileMarkup,
    localLid: !!repair.localLid,
  }
  return result
}

export async function prepareOfflineControlsV5({
  root,
  stage,
  plans,
  baseStage = path.join(root, '.wrangler/internal-preview-catalog'),
  baseCatalog,
}) {
  const catalog = baseCatalog ?? JSON.parse(await readFile(path.join(baseStage, 'catalog.json')))
  const acquisition = JSON.parse(
    await readFile(path.resolve(root, '../../docs/evidence/SELF_HOSTED_CATALOG_ACQUISITION.json')),
  )
  const output = {},
    moduleSha256 = digest(
      (await readFile(new URL(import.meta.url), 'utf8')).replaceAll('\r\n', '\n'),
    )
  for (const plan of plans.filter((item) => item.offlineControlsRepairV5)) {
    const base = catalog[plan.slug],
      repair = plan.offlineControlsRepairV5
    if (plan.sourceCanonicalUrl !== base?.canonicalUrl)
      throw Error('OFFLINE_V3_CANONICAL_SOURCE_CHANGED')
    const baseRepairSha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v2.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (baseRepairSha !== repair.frozenBaseRepairSha256)
      throw Error('OFFLINE_V3_BASE_REPAIR_CHANGED')
    const v3Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v3.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v3Sha !== repair.frozenV3RepairSha256) throw Error('OFFLINE_V5_V3_REPAIR_CHANGED')
    const v4Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v4.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v4Sha !== repair.frozenV4RepairSha256) throw Error('OFFLINE_V5_V4_REPAIR_CHANGED')
    const source = acquisition.items.find(
      (item) => item.slug === plan.slug && item.status === 'acquired',
    )
    if (
      !source ||
      digest(JSON.stringify(source.files.map(({ path, sha256 }) => ({ path, sha256 })))) !==
        plan.sourceSignature
    )
      throw Error('OFFLINE_CONTROL_SOURCE_SIGNATURE_CHANGED')
    for (const file of source.files) {
      const bytes = await readFile(
        path.join(root, '.wrangler/self-hosted-raw-pilot', plan.slug, 'files', file.path),
      )
      if (digest(bytes) !== file.sha256) throw Error('OFFLINE_CONTROL_SOURCE_FILE_CHANGED')
    }
    if (
      !base ||
      plan.kind !== 'adapted-original' ||
      digest(JSON.stringify(base.hashes)) !== plan.baseArtifactSha256 ||
      base.version !== plan.baseVersion
    )
      throw Error('OFFLINE_CONTROL_BASE_CHANGED')
    if (repair.moduleSha256 !== moduleSha256) throw Error('OFFLINE_CONTROL_MODULE_CHANGED')
    const version = digest(JSON.stringify({ policy: 'offline-controls-v5', plan })).slice(0, 20),
      prefix = `/runtime/${plan.slug}/${version}`,
      previous = `/runtime/${plan.slug}/${base.version}`,
      target = path.join(stage, prefix),
      hashes = []
    const write = async (file, bytes) => {
      await mkdir(path.dirname(path.join(target, file)), { recursive: true })
      await writeFile(path.join(target, file), bytes)
      hashes.push({ path: file, sha256: digest(bytes), bytes: Buffer.byteLength(bytes) })
    }
    let observations
    for (const file of base.hashes) {
      const bytes = await readFile(path.join(baseStage, previous, file.path))
      if (digest(bytes) !== file.sha256) throw Error('OFFLINE_CONTROL_BASE_FILE_CHANGED')
      if (file.path === '/RECONSTRUCTION.json') continue
      let next = bytes
      if (/\.(?:html|css|js|txt)$/.test(file.path))
        next = Buffer.from(bytes.toString().replaceAll(previous, prefix))
      if (file.path === '/index.html') {
        const repaired = repairOfflineControlsV5Html(
          next.toString(),
          repair,
          prefix,
          repair.preserveResourcePaths ?? [],
        )
        next = Buffer.from(repaired.html)
        observations = repaired.observations
      }
      if (file.path === '/LICENSE.txt')
        next = Buffer.from(
          next.toString() +
            '\nOffline adaptation and independently authored replacement SVG/symbol contributions: Copyright (c) 2026 Kwak Motion Lab, MIT License. Original source attribution and original license terms above remain preserved. Local runtime dependency licenses are supplied alongside their vendored files. Original visual equivalence is not verified.\n',
        )
      await write(file.path, next)
    }
    for (const binding of repair.dependencyBindings ?? []) {
      if (
        !/^[a-z0-9.-]+$/.test(binding.directory) ||
        ['.', '..'].includes(binding.directory) ||
        !/^\/__offline_controls_v4__\/[a-z0-9.-]+\/[a-zA-Z0-9.-]+$/.test(binding.runtimePath) ||
        binding.runtimePath.split('/').includes('..') ||
        !binding.runtimePath.endsWith('/' + binding.filename)
      )
        throw Error('INVALID_OFFLINE_V5_VENDOR_PATH')
      const directory = path.join(root, 'content/reconstruction-dependencies', binding.directory),
        bytes = await readFile(path.join(directory, binding.filename)),
        license = await readFile(path.join(directory, 'LICENSE.txt'))
      if (digest(bytes) !== binding.sha256 || digest(license) !== binding.licenseSha256)
        throw Error('OFFLINE_V5_VENDOR_BYTES_CHANGED')
      await write(binding.runtimePath, bytes)
      await write(
        binding.runtimePath.slice(0, binding.runtimePath.lastIndexOf('/')) + '/LICENSE.txt',
        license,
      )
    }
    await write(
      '/RECONSTRUCTION.json',
      JSON.stringify(
        {
          decision: 'D-080',
          kind: plan.kind,
          referenceStatus: plan.referenceStatus,
          sourceCanonicalUrl: base.canonicalUrl,
          sourceSignature: plan.sourceSignature,
          plan,
          observations,
          externalExecutionDependencies: false,
        },
        null,
        2,
      ) + '\n',
    )
    output[plan.slug] = {
      ...base,
      reconstruction: plan,
      version,
      hashes,
      files: hashes.map((file) => file.path),
      origins: [],
      referenceUnavailable: 'RECONSTRUCTED_NOT_ORIGINAL_COMPARISON',
      provenance: { ...base.provenance, reconstruction: plan },
    }
  }
  return output
}
