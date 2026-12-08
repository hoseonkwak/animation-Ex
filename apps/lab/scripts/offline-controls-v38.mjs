import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { URL } from 'node:url'
import { Buffer } from 'node:buffer'
import { parse } from '@babel/parser'
import { repairOfflineControlsV15Html } from './offline-controls-v15.mjs'
import { readExistingVisualGsapVendor } from './repair-existing-visuals-frozen-v1.mjs'
const digest = (b) => createHash('sha256').update(b).digest('hex')
export function extractNativeMaterialTabData(code) {
  const arrays = [],
    indices = []
  function walk(node) {
    if (!node || typeof node !== 'object') return
    if (node.type === 'VariableDeclarator' && node.id?.name === 'tabs') arrays.push(node.init)
    if (
      node.type === 'AssignmentExpression' &&
      node.left?.object?.name === '$scope' &&
      node.left?.property?.name === 'selectedIndex'
    )
      indices.push(node.right)
    for (const [key, value] of Object.entries(node)) {
      if (['loc', 'start', 'end', 'extra'].includes(key)) continue
      if (Array.isArray(value)) value.forEach(walk)
      else if (value && typeof value === 'object') walk(value)
    }
  }
  walk(parse(code, { sourceType: 'script' }))
  if (
    arrays.length !== 1 ||
    arrays[0].type !== 'ArrayExpression' ||
    indices.length !== 1 ||
    indices[0].type !== 'NumericLiteral'
  )
    throw Error('OFFLINE_V38_TAB_SOURCE_SHAPE')
  const tabs = arrays[0].elements.map((node) => {
    if (node?.type !== 'ObjectExpression') throw Error('OFFLINE_V38_NON_LITERAL_TAB')
    const fields = {}
    for (const prop of node.properties) {
      const key = prop.key?.name ?? prop.key?.value
      if (
        prop.type !== 'ObjectProperty' ||
        prop.computed ||
        !['title', 'content', 'disabled'].includes(key)
      )
        throw Error('OFFLINE_V38_NON_LITERAL_TAB')
      if (key === 'disabled') {
        if (prop.value.type !== 'BooleanLiteral') throw Error('OFFLINE_V38_NON_LITERAL_TAB')
        fields[key] = prop.value.value
      } else {
        if (prop.value.type !== 'StringLiteral') throw Error('OFFLINE_V38_NON_LITERAL_TAB')
        fields[key] = prop.value.value
      }
    }
    if (typeof fields.title !== 'string' || typeof fields.content !== 'string')
      throw Error('OFFLINE_V38_TAB_DATA_MISSING')
    return { title: fields.title, content: fields.content, disabled: !!fields.disabled }
  })
  if (
    !tabs.length ||
    !Number.isInteger(indices[0].value) ||
    indices[0].value < 0 ||
    indices[0].value >= tabs.length
  )
    throw Error('OFFLINE_V38_TAB_INDEX')
  return { tabs, selectedIndex: indices[0].value }
}
/* global document */
function nativeAngularMenu() {
  let open = false,
    index = 0
  const toggle = document.querySelector('.toggle_menu'),
    main = document.querySelector('.main'),
    menu = document.querySelector('.menu'),
    copy = document.querySelector('.copy'),
    items = Array.from(menu.querySelectorAll('li')),
    backgrounds = Array.from(main.querySelectorAll('.bg'))
  function render() {
    main.classList.toggle('has_menu_open', open)
    menu.classList.toggle('is_open', open)
    copy.classList.toggle('is_visible', open)
    toggle.setAttribute('aria-expanded', String(open))
    items.forEach((e, i) => {
      e.classList.toggle('active', i === index)
      e.tabIndex = open ? 0 : -1
    })
    menu.setAttribute('aria-hidden', String(!open))
    backgrounds.forEach((e, i) => e.classList.toggle('visible', i === index))
  }
  toggle.setAttribute('role', 'button')
  toggle.setAttribute('aria-label', 'Toggle 3D navigation')
  toggle.tabIndex = 0
  toggle.addEventListener('click', () => {
    open = !open
    render()
  })
  toggle.addEventListener('keydown', (e) => {
    if (['Enter', ' '].includes(e.key)) {
      e.preventDefault()
      open = !open
      render()
    }
  })
  items.forEach((e, i) => {
    e.setAttribute('role', 'button')
    e.tabIndex = 0
    const choose = () => {
      index = i
      open = false
      render()
    }
    e.addEventListener('click', choose)
    e.addEventListener('keydown', (event) => {
      if (['Enter', ' '].includes(event.key)) {
        event.preventDefault()
        choose()
      }
    })
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      open = false
      render()
    }
  })
  render()
}
function nativeMaterialTabs(initial) {
  const root = document.querySelector('.tabsdemoDynamicTabs')
  root.removeAttribute('ng-app')
  root.removeAttribute('ng-controller')
  root.classList.add('local-material-tabs')
  root.replaceChildren()
  let serial = initial.tabs.length,
    selected = initial.selectedIndex,
    tabs = initial.tabs.map((tab, id) => ({ ...tab, id }))
  const heading = document.createElement('h1')
  heading.textContent = '동적 탭 예제'
  const nav = document.createElement('div')
  nav.className = 'native-tab-list'
  nav.setAttribute('role', 'tablist')
  nav.setAttribute('aria-label', 'Example tabs')
  const panel = document.createElement('section')
  panel.className = 'native-tab-panel'
  panel.id = 'native-tab-panel'
  panel.setAttribute('role', 'tabpanel')
  const content = document.createElement('p'),
    remove = document.createElement('button')
  content.className = 'native-tab-content'
  remove.type = 'button'
  remove.className = 'native-tab-remove'
  remove.textContent = 'Remove Tab'
  panel.append(content, remove)
  const form = document.createElement('form')
  form.className = 'native-tab-form'
  form.innerHTML =
    '<h2>Add a new Tab</h2><label>Label<input id="native-tab-label" maxlength="40"></label><label>Content<input id="native-tab-content" maxlength="500"></label><button id="native-tab-add" type="button">Add Tab</button>'
  const notice = document.createElement('p')
  notice.className = 'native-tabs-notice'
  notice.textContent =
    '원문 설명은 참고용입니다. 이 실행은 Angular Material 대신 자체 JavaScript로 재구성했습니다.'
  root.append(heading, notice, nav, panel, form)
  const title = form.querySelector('#native-tab-label'),
    body = form.querySelector('#native-tab-content'),
    add = form.querySelector('#native-tab-add')
  function render(focus = false) {
    nav.replaceChildren()
    tabs.forEach((tab, i) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.id = 'native-tab-' + tab.id
      button.className = 'native-tab'
      button.textContent = tab.title
      button.disabled = tab.disabled
      button.setAttribute('role', 'tab')
      button.setAttribute('aria-controls', panel.id)
      button.setAttribute('aria-selected', String(i === selected))
      button.tabIndex = i === selected ? 0 : -1
      button.addEventListener('click', () => choose(i))
      button.addEventListener('keydown', (e) => {
        if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
          e.preventDefault()
          const direction = e.key === 'ArrowLeft' ? -1 : 1
          let next =
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? tabs.length - 1
                : (i + direction + tabs.length) % tabs.length
          for (let n = 0; n < tabs.length && tabs[next].disabled; n++)
            next = (next + direction + tabs.length) % tabs.length
          choose(next)
        }
      })
      nav.appendChild(button)
    })
    content.textContent = tabs[selected].content
    panel.setAttribute('aria-labelledby', 'native-tab-' + tabs[selected].id)
    remove.disabled = tabs.length <= 1
    const active = nav.querySelector('[aria-selected=true]')
    if (focus) {
      active.focus({ preventScroll: true })
      active.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }
  function choose(i) {
    if (tabs[i].disabled) return
    selected = i
    render(true)
  }
  remove.addEventListener('click', () => {
    if (tabs.length <= 1) return
    tabs.splice(selected, 1)
    selected = Math.min(selected, tabs.length - 1)
    render(true)
  })
  function validate() {
    add.disabled = !title.value.trim() || !body.value.trim()
  }
  function append() {
    if (add.disabled) return
    tabs.push({
      id: serial++,
      title: title.value.trim(),
      content: body.value.trim(),
      disabled: false,
    })
    title.value = ''
    body.value = ''
    validate()
    render()
  }
  title.addEventListener('input', validate)
  body.addEventListener('input', validate)
  for (const input of [title, body])
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        append()
      }
    })
  add.addEventListener('click', append)
  form.addEventListener('submit', (e) => e.preventDefault())
  let point = null
  panel.style.touchAction = 'pan-y'
  panel.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return
    point = { x: e.clientX, y: e.clientY }
    panel.setPointerCapture(e.pointerId)
  })
  panel.addEventListener('pointerup', (e) => {
    if (!point) return
    const dx = e.clientX - point.x,
      dy = e.clientY - point.y
    point = null
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy))
      choose((selected + (dx < 0 ? 1 : -1) + tabs.length) % tabs.length)
  })
  validate()
  render()
}
export function repairOfflineControlsV38Html(html, repair, prefix, files = []) {
  let matched = 0,
    initial
  const source = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, _attrs, code) => {
    if (digest(code) !== repair.originalControllerSha256) return tag
    matched++
    if (repair.nativeMaterialTabs) {
      initial = extractNativeMaterialTabData(code)
      if (digest(JSON.stringify(initial)) !== repair.initialTabDataSha256)
        throw Error('OFFLINE_V38_TAB_DATA_CHANGED')
    }
    return ''
  })
  if (matched !== 1) throw Error('OFFLINE_V38_CONTROLLER_CHANGED')
  const result = repairOfflineControlsV15Html(source, repair, prefix, files),
    fn = repair.nativeMaterialTabs
      ? nativeMaterialTabs
      : repair.nativeAngularMenu
        ? nativeAngularMenu
        : null
  if (!fn) throw Error('OFFLINE_V38_NATIVE_KIND_MISSING')
  const argument = repair.nativeMaterialTabs
    ? JSON.stringify(initial).replaceAll('<', String.fromCharCode(92) + 'u003c')
    : ''
  result.html = result.html.replace(
    '</body>',
    '<script>(' + fn.toString().replaceAll('\r\n', '\n') + ')(' + argument + ')</script></body>',
  )
  return result
}
export async function prepareOfflineControlsV38({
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
  for (const plan of plans.filter((item) => item.offlineControlsRepairV38)) {
    const v15Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v15.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v15Sha !== plan.offlineControlsRepairV38.frozenV15RepairSha256)
      throw Error('OFFLINE_V38_V15_REPAIR_CHANGED')
    const base = catalog[plan.slug],
      repair = plan.offlineControlsRepairV38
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
    if (v3Sha !== repair.frozenV3RepairSha256) throw Error('OFFLINE_V38_V3_REPAIR_CHANGED')
    const v4Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v4.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v4Sha !== repair.frozenV4RepairSha256) throw Error('OFFLINE_V38_V4_REPAIR_CHANGED')
    const v6Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v6.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v6Sha !== repair.frozenV6RepairSha256) throw Error('OFFLINE_V38_V6_REPAIR_CHANGED')
    const v7Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v7.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v7Sha !== repair.frozenV7RepairSha256) throw Error('OFFLINE_V38_V7_REPAIR_CHANGED')
    const gsapHelperSha = digest(
      (
        await readFile(path.join(root, 'scripts/repair-existing-visuals-frozen-v1.mjs'), 'utf8')
      ).replaceAll('\r\n', '\n'),
    )
    if (gsapHelperSha !== repair.frozenGsapHelperSha256)
      throw Error('OFFLINE_V38_GSAP_HELPER_CHANGED')
    const v8Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v8.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v8Sha !== repair.frozenV8RepairSha256) throw Error('OFFLINE_V38_V8_REPAIR_CHANGED')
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
    const version = digest(JSON.stringify({ policy: 'offline-controls-v38', plan })).slice(0, 20),
      prefix = `/runtime/${plan.slug}/${version}`,
      previous = `/runtime/${plan.slug}/${base.version}`,
      target = path.join(stage, prefix),
      hashes = []
    const write = async (file, bytes) => {
      await mkdir(path.dirname(path.join(target, file)), { recursive: true })
      await writeFile(path.join(target, file), bytes)
      hashes.push({ path: file, sha256: digest(bytes), bytes: Buffer.byteLength(bytes) })
    }
    for (const file of repair.removedNativeAssetPaths ?? [])
      if (!base.files.includes(file) || !file.endsWith('.js'))
        throw Error('OFFLINE_V38_NATIVE_ASSET_CHANGED')
    const gsapFiles = repair.gsapVendor
      ? await readExistingVisualGsapVendor(root, repair.gsapVendor)
      : []
    let observations
    for (const file of base.hashes) {
      const bytes = await readFile(path.join(baseStage, previous, file.path))
      if (digest(bytes) !== file.sha256) throw Error('OFFLINE_CONTROL_BASE_FILE_CHANGED')
      if (
        file.path === '/RECONSTRUCTION.json' ||
        (repair.removedNativeAssetPaths ?? []).includes(file.path) ||
        repair.gsapVendor?.managedAssetPaths.includes(file.path) ||
        (repair.sampleVisualImages ?? []).some((image) => image.assetPaths?.includes(file.path))
      )
        continue
      let next = bytes
      if (/\.(?:html|css|js|txt)$/.test(file.path))
        next = Buffer.from(bytes.toString().replaceAll(previous, prefix))
      if (file.path === '/index.html') {
        const repaired = repairOfflineControlsV38Html(next.toString(), repair, prefix, [
          ...(repair.preserveResourcePaths ?? []),
          ...gsapFiles.map((file) => file.path),
        ])
        next = Buffer.from(repaired.html)
        observations = repaired.observations
      }
      if (file.path === '/LICENSE.txt')
        next = Buffer.from(
          next.toString() +
            '\nOffline adaptation and independently authored replacement SVG/symbol contributions: Copyright (c) 2026 Kwak Motion Lab, MIT License. Original source attribution and original license terms above remain preserved. Local runtime dependency licenses are supplied alongside their vendored files. Original visual equivalence is not verified. GSAP, when present, uses its preserved official Standard no-charge license notice and original file headers in /__gsap_vendor__/LICENSE-NOTICE.txt.\n',
        )
      await write(file.path, next)
    }
    for (const file of gsapFiles) await write(file.path, file.bytes)
    for (const binding of repair.dependencyBindings ?? []) {
      if (
        !/^[a-z0-9.-]+$/.test(binding.directory) ||
        ['.', '..'].includes(binding.directory) ||
        !/^\/__offline_controls_v4__\/[a-z0-9.-]+\/[a-zA-Z0-9.-]+$/.test(binding.runtimePath) ||
        binding.runtimePath.split('/').includes('..') ||
        !binding.runtimePath.endsWith('/' + binding.filename)
      )
        throw Error('INVALID_OFFLINE_V38_VENDOR_PATH')
      const directory = path.join(root, 'content/reconstruction-dependencies', binding.directory),
        bytes = await readFile(path.join(directory, binding.filename)),
        license = await readFile(path.join(directory, 'LICENSE.txt'))
      if (digest(bytes) !== binding.sha256 || digest(license) !== binding.licenseSha256)
        throw Error('OFFLINE_V38_VENDOR_BYTES_CHANGED')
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
