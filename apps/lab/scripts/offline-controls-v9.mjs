import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { URL } from 'node:url'
import { Buffer } from 'node:buffer'
import { repairOfflineControlsV7Html } from './offline-controls-v7.mjs'
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
/* global document */
function nativeTodo() {
  const list = document.querySelector('.list'),
    form = list.querySelector('form'),
    count = document.querySelector('.count'),
    done = document.querySelector('.done'),
    tasks = [
      '원본 실행 화면 살펴보기',
      '핵심 CSS 속성 찾기',
      '코드 한 부분 바꿔보기',
      '동작 결과 비교하기',
    ]
  list.removeAttribute('ng-cloak')
  form.replaceChildren()
  document.querySelector('h4.error').hidden = true
  const note = document.createElement('p')
  note.textContent = '로컬 샘플 할 일 · 원본 데이터 API는 사용하지 않습니다.'
  note.className = 'local-todo-notice'
  list.prepend(note)
  function update() {
    const completed = form.querySelectorAll('input:checked').length
    count.textContent = completed + ' / ' + tasks.length + ' tasks completed'
    count.hidden = completed === tasks.length
    done.hidden = completed !== tasks.length
  }
  tasks.forEach((text, index) => {
    const item = document.createElement('div'),
      input = document.createElement('input'),
      label = document.createElement('label'),
      box = document.createElement('span')
    item.className = 'item'
    input.type = 'checkbox'
    input.id = 'local-task-' + index
    label.htmlFor = input.id
    label.textContent = text
    label.append(box)
    input.addEventListener('change', update)
    item.append(input, label)
    form.append(item)
  })
  update()
}
function nativePassword() {
  const input = document.querySelector('input[type="password"]'),
    items = document.querySelectorAll('.input_container li'),
    badge = document.querySelector('.checkmark_container'),
    mark = document.querySelector('.checkmark')
  function update() {
    const value = input.value,
      conditions = [
        value.length >= 8,
        /\d/.test(value),
        /[A-Z]/.test(value),
        /[ !@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(value),
      ]
    conditions.forEach((valid, index) => items[index].classList.toggle('is_valid', valid))
    badge.classList.toggle('show_checkmark', conditions.every(Boolean))
    mark.classList.toggle('checked', conditions.every(Boolean))
  }
  input.addEventListener('input', update)
  update()
}
function nativeProductForm() {
  const panel = document.querySelector('.add-product'),
    copy = document.querySelector('.button-copy'),
    form = panel.querySelector('form'),
    submit = form.querySelector('.submit-button'),
    cancel = form.querySelector('.cancel span')
  function close() {
    panel.classList.remove('open')
    copy.hidden = false
    for (const field of form.querySelectorAll('input,textarea')) {
      if (field.type === 'checkbox') field.checked = false
      else field.value = ''
    }
  }
  function finish() {
    if (form.reportValidity()) close()
  }
  copy.addEventListener('click', () => {
    panel.classList.add('open')
    copy.hidden = true
  })
  cancel.addEventListener('click', close)
  submit.type = 'button'
  submit.addEventListener('click', finish)
  form.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target.tagName !== 'TEXTAREA') {
      event.preventDefault()
      finish()
    }
  })
  close()
}
function localSearchSubmit() {
  const form = document.querySelector('.search form'),
    input = form.querySelector('input')
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      globalThis.jQuery(form).triggerHandler('submit')
    }
  })
  input.addEventListener('input', () =>
    globalThis.resizeForText(
      globalThis.jQuery(input),
      globalThis.jQuery(form).children('span'),
      input.value,
    ),
  )
}
const inject = (html, fn) =>
  html.replace(
    '</body>',
    '<script>(' + fn.toString().replaceAll('\r\n', '\n') + ')();</script></body>',
  )
export function repairOfflineControlsV9Html(html, repair, prefix, files = []) {
  let source = html
  if (repair.nativeTodo || repair.nativePassword || repair.nativeProductForm) {
    let removed = 0
    source = source.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, attrs, code) => {
      if (!/\bid="rendered-js"/.test(attrs)) return tag
      if (digest(code.replaceAll('\r\n', '\n')) !== repair.originalControllerSha256)
        throw Error('OFFLINE_V9_CONTROLLER_CHANGED')
      removed++
      return ''
    })
    if (removed !== 1) throw Error('OFFLINE_V9_CONTROLLER_MISSING')
  }
  if (repair.nativeTodo) source = inject(source, nativeTodo)
  if (repair.nativePassword) source = inject(source, nativePassword)
  if (repair.nativeProductForm) source = inject(source, nativeProductForm)
  if (repair.localSearchSubmit) {
    source = inject(source, localSearchSubmit)
    source = source.replace(
      /<em>[\s\S]*?<\/em>/,
      '<em>로컬 검색 UI 연습 · 입력 후 Enter (실제 검색 미연결)</em>',
    )
  }
  const result = repairOfflineControlsV7Html(source, repair, prefix, files)
  result.html = result.html.replace(
    '</head>',
    '<style data-offline-v9>[hidden]{display:none!important}</style></head>',
  )
  result.observations = {
    ...result.observations,
    nativeTodo: !!repair.nativeTodo,
    nativePassword: !!repair.nativePassword,
    nativeProductForm: !!repair.nativeProductForm,
    localSearchSubmit: !!repair.localSearchSubmit,
    originalControllerSha256: repair.originalControllerSha256 ?? null,
  }
  return result
}
export async function prepareOfflineControlsV9({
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
  for (const plan of plans.filter((item) => item.offlineControlsRepairV9)) {
    const base = catalog[plan.slug],
      repair = plan.offlineControlsRepairV9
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
    if (v3Sha !== repair.frozenV3RepairSha256) throw Error('OFFLINE_V9_V3_REPAIR_CHANGED')
    const v4Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v4.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v4Sha !== repair.frozenV4RepairSha256) throw Error('OFFLINE_V9_V4_REPAIR_CHANGED')
    const v6Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v6.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v6Sha !== repair.frozenV6RepairSha256) throw Error('OFFLINE_V9_V6_REPAIR_CHANGED')
    const v7Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v7.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v7Sha !== repair.frozenV7RepairSha256) throw Error('OFFLINE_V9_V7_REPAIR_CHANGED')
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
    const version = digest(JSON.stringify({ policy: 'offline-controls-v9', plan })).slice(0, 20),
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
        const repaired = repairOfflineControlsV9Html(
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
        throw Error('INVALID_OFFLINE_V9_VENDOR_PATH')
      const directory = path.join(root, 'content/reconstruction-dependencies', binding.directory),
        bytes = await readFile(path.join(directory, binding.filename)),
        license = await readFile(path.join(directory, 'LICENSE.txt'))
      if (digest(bytes) !== binding.sha256 || digest(license) !== binding.licenseSha256)
        throw Error('OFFLINE_V9_VENDOR_BYTES_CHANGED')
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
