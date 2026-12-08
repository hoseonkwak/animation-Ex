import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { URL } from 'node:url'
import { Buffer } from 'node:buffer'
import { parse } from '@babel/parser'
import { repairOfflineControlsV7Html } from './offline-controls-v7.mjs'
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
export function extractNativeTableData(code) {
  const ast = parse(code, { sourceType: 'script' }),
    fn = ast.program.body.find(
      (node) => node.type === 'FunctionDeclaration' && node.id?.name === 'datatables',
    ),
    object = fn?.body.body.find((node) => node.type === 'ReturnStatement')?.argument
  if (object?.type !== 'ObjectExpression') throw Error('OFFLINE_V13_TABLE_RECORD_MISSING')
  const key = (node) =>
    node?.type === 'Identifier' ? node.name : node?.type === 'StringLiteral' ? node.value : null
  function literal(node) {
    if (
      node.type === 'StringLiteral' ||
      node.type === 'NumericLiteral' ||
      node.type === 'BooleanLiteral'
    )
      return node.value
    if (node.type === 'NullLiteral') return null
    if (node.type === 'ArrayExpression')
      return node.elements.map((value) => {
        if (!value) throw Error('OFFLINE_V13_NON_LITERAL_TABLE_DATA')
        return literal(value)
      })
    if (node.type === 'ObjectExpression')
      return Object.fromEntries(
        node.properties.map((prop) => {
          const name = key(prop.key)
          if (
            prop.type !== 'ObjectProperty' ||
            prop.computed ||
            !name ||
            ['__proto__', 'constructor', 'prototype'].includes(name)
          )
            throw Error('OFFLINE_V13_NON_LITERAL_TABLE_DATA')
          return [name, literal(prop.value)]
        }),
      )
    throw Error('OFFLINE_V13_NON_LITERAL_TABLE_DATA')
  }
  const data = Object.fromEntries(
    ['headings', 'users'].map((name) => {
      const prop = object.properties.find(
        (prop) => prop.type === 'ObjectProperty' && key(prop.key) === name,
      )
      if (!prop) throw Error('OFFLINE_V13_TABLE_RECORD_MISSING')
      return [name, literal(prop.value)]
    }),
  )
  if (
    !Array.isArray(data.headings) ||
    !Array.isArray(data.users) ||
    !data.headings.every(
      (item) => /^[A-Za-z][A-Za-z0-9]*$/.test(item.key) && typeof item.value === 'string',
    ) ||
    !data.users.every((item) => Number.isInteger(item.userId))
  )
    throw Error('OFFLINE_V13_TABLE_RECORD_INVALID')
  return data
}
/* global document */
function nativeCodeTabs() {
  const root = document.querySelector('[x-data]'),
    buttons = Array.from(root.querySelectorAll('button')),
    panels = Array.from(root.querySelectorAll('[x-show]'))
  root.classList.add('native-code-tabs')
  root.removeAttribute('x-cloak')
  function select(index) {
    buttons.forEach((button, i) => {
      button.setAttribute('aria-selected', String(i === index))
      button.setAttribute('role', 'tab')
      button.id = 'local-code-tab-' + i
      button.setAttribute('aria-controls', 'local-code-panel-' + i)
      button.tabIndex = i === index ? 0 : -1
    })
    panels.forEach((panel, i) => {
      panel.hidden = i !== index
      panel.setAttribute('role', 'tabpanel')
      panel.id = 'local-code-panel-' + i
      panel.setAttribute('aria-labelledby', 'local-code-tab-' + i)
    })
  }
  buttons[0].parentElement.setAttribute('role', 'tablist')
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => select(index))
    button.addEventListener('keydown', (event) => {
      const next =
        event.key === 'ArrowRight'
          ? (index + 1) % buttons.length
          : event.key === 'ArrowLeft'
            ? (index + buttons.length - 1) % buttons.length
            : event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? buttons.length - 1
                : null
      if (next === null) return
      event.preventDefault()
      select(next)
      buttons[next].focus()
    })
  })
  root.querySelectorAll('pre').forEach((pre) => (pre.tabIndex = 0))
  select(0)
}
function nativeDatatable() {
  const root = document.querySelector('[x-data="datatables()"]'),
    data = JSON.parse(document.getElementById('offline-table-data').textContent),
    table = root.querySelector('table'),
    head = table.querySelector('thead tr'),
    body = table.querySelector('tbody'),
    search = root.querySelector('input[type="search"]'),
    menu = root.querySelector('[x-show="open"]'),
    button = root.querySelector('button'),
    bar = root.querySelector('[x-show="selectedRows.length"]'),
    selection = root.querySelector('[x-html]'),
    all = head.querySelector('input'),
    selected = new Set(),
    rows = []
  root.classList.add('native-datatable')
  root.removeAttribute('x-cloak')
  menu.classList.add('native-columns')
  menu.hidden = true
  bar.classList.add('native-selection')
  bar.hidden = true
  table.parentElement.classList.add('native-table-scroll')
  search.closest('.mb-4').classList.add('native-toolbar')
  button.setAttribute('aria-expanded', 'false')
  const headingTemplate = head.querySelector('template'),
    optionTemplate = menu.querySelector('template'),
    rowTemplate = body.querySelector('template')
  const headingNode = headingTemplate.content.firstElementChild,
    optionNode = optionTemplate.content.firstElementChild,
    rowNode = rowTemplate.content.firstElementChild
  headingTemplate.remove()
  optionTemplate.remove()
  rowTemplate.remove()
  for (const heading of data.headings) {
    const th = headingNode.cloneNode(true),
      label = optionNode.cloneNode(true)
    th.textContent = heading.value
    th.classList.add(heading.key)
    head.append(th)
    label.querySelector('[x-text]').textContent = heading.value
    const input = label.querySelector('input')
    input.setAttribute('data-column', heading.key)
    input.addEventListener('change', () =>
      root.querySelectorAll('.' + heading.key).forEach((cell) => (cell.hidden = !input.checked)),
    )
    menu.append(label)
  }
  function update() {
    const visible = rows.filter((row) => !row.tr.hidden),
      n = visible.filter((row) => selected.has(row.id)).length
    all.checked = visible.length > 0 && n === visible.length
    all.indeterminate = n > 0 && n < visible.length
    bar.hidden = selected.size === 0
    selection.textContent = selected.size + ' rows are selected'
  }
  for (const user of data.users) {
    const tr = rowNode.cloneNode(true),
      input = tr.querySelector('input')
    input.name = String(user.userId)
    input.setAttribute('aria-label', 'Select row ' + user.userId)
    tr.querySelectorAll('[x-text]').forEach(
      (span) => (span.textContent = String(user[span.getAttribute('x-text').slice(5)] ?? '')),
    )
    input.addEventListener('change', () => {
      if (input.checked) selected.add(user.userId)
      else selected.delete(user.userId)
      update()
    })
    body.append(tr)
    rows.push({ id: user.userId, tr, input, search: Object.values(user).join(' ').toLowerCase() })
  }
  search.addEventListener('input', () => {
    const query = search.value.trim().toLowerCase()
    rows.forEach((row) => (row.tr.hidden = !row.search.includes(query)))
    update()
  })
  all.addEventListener('change', () => {
    rows
      .filter((row) => !row.tr.hidden)
      .forEach((row) => {
        row.input.checked = all.checked
        if (all.checked) selected.add(row.id)
        else selected.delete(row.id)
      })
    update()
  })
  button.addEventListener('click', () => {
    menu.hidden = !menu.hidden
    button.setAttribute('aria-expanded', String(!menu.hidden))
  })
  document.addEventListener('click', (event) => {
    if (!menu.contains(event.target) && !button.contains(event.target)) {
      menu.hidden = true
      button.setAttribute('aria-expanded', 'false')
    }
  })
  update()
}
const codeStyles =
  '.native-code-tabs{width:min(900px,calc(100% - 32px));margin:40px auto;font:15px/1.5 system-ui;color:#34445a}.native-code-tabs>div{border:1px solid #d8e0eb;border-radius:12px;overflow:hidden;box-shadow:0 14px 40px #20345218}.native-code-tabs>div>div:first-child{height:42px;background:#f4f7fb;display:flex;align-items:center;justify-content:space-between;padding:0 16px}.native-code-tabs svg{width:20px;height:20px;pointer-events:none}.native-code-tabs>div>div:nth-child(2){display:flex;gap:12px;background:white;border-block:1px solid #dce3ed;padding:0 16px}.native-code-tabs button{border:0;border-top:3px solid transparent;background:white;color:#8390a4;padding:12px;cursor:pointer}.native-code-tabs button[aria-selected=true]{border-color:#6c59dd;color:#28354b}.native-code-tabs>div>div:last-child{height:320px;overflow:auto;background:#202b3c;color:#e4eaf5}.native-code-tabs pre{margin:0;padding:24px;white-space:pre;overflow:auto;min-height:100%;font:13px/1.7 ui-monospace,monospace}.native-code-tabs [hidden]{display:none!important}'
const tableStyles =
  '.native-datatable{font:14px/1.5 system-ui;color:#334155;width:min(1200px,calc(100% - 32px));margin:24px auto}.native-datatable *{box-sizing:border-box}.native-datatable svg{width:18px;height:18px;vertical-align:middle}.native-datatable h1{font-size:28px}.native-toolbar{display:flex;justify-content:space-between;gap:12px;margin-bottom:16px}.native-toolbar>div:first-child{flex:1;min-width:0}.native-toolbar input[type=search]{width:100%;padding:11px 14px;border:1px solid #cbd5e1;border-radius:8px}.native-toolbar>div:first-child .absolute{display:none}.native-toolbar button{padding:10px;border:1px solid #cbd5e1;border-radius:8px;background:white;cursor:pointer;white-space:nowrap}.native-toolbar .relative{position:relative}.native-columns{position:absolute;z-index:30;right:0;top:44px;width:180px;border:1px solid #cbd5e1;border-radius:8px;background:white;box-shadow:0 12px 30px #28334a25;padding:8px}.native-columns label{display:flex;gap:8px;padding:7px;cursor:pointer}.native-selection{background:#c7efe8;padding:10px;margin-bottom:12px;border-radius:8px}.native-selection svg{display:none}.native-table-scroll{overflow:auto;border:1px solid #cbd5e1;border-radius:10px;background:white;max-width:100%}.native-datatable table{width:100%;border-collapse:collapse;white-space:nowrap}.native-datatable th,.native-datatable td{padding:12px 16px;border-bottom:1px solid #e2e8f0;text-align:left}.native-datatable th{position:sticky;top:0;background:#eff4f9;font-size:12px;text-transform:uppercase;z-index:2}.native-datatable tbody tr:nth-child(even){background:#f8fafc}.native-datatable [hidden]{display:none!important}'
const inject = (html, fn) =>
  html.replace(
    '</body>',
    '<script>(' + fn.toString().replaceAll('\r\n', '\n') + ')();</script></body>',
  )
export function repairOfflineControlsV13Html(html, repair, prefix, files = []) {
  let removed = 0,
    tableData
  let source = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, attrs, code) => {
    if (
      /\bsrc=/.test(attrs) ||
      digest(code.replaceAll('\r\n', '\n')) !== repair.originalControllerSha256
    )
      return tag
    removed++
    if (repair.nativeDatatable) {
      tableData = extractNativeTableData(code)
      if (digest(JSON.stringify(tableData)) !== repair.tableLiteralSha256)
        throw Error('OFFLINE_V13_TABLE_LITERAL_CHANGED')
      return (
        '<script type="application/json" id="offline-table-data">' +
        JSON.stringify(tableData).replaceAll('<', '\\u003c') +
        '</script>'
      )
    }
    return ''
  })
  if (removed !== 1) throw Error('OFFLINE_V13_CONTROLLER_CHANGED')
  if (repair.nativeCodeTabs) source = inject(source, nativeCodeTabs)
  if (repair.nativeDatatable) source = inject(source, nativeDatatable)
  const result = repairOfflineControlsV7Html(source, repair, prefix, files)
  result.html = result.html.replace(
    '</head>',
    '<style data-offline-v13>' +
      (repair.nativeCodeTabs ? codeStyles : tableStyles) +
      '</style></head>',
  )
  result.observations = {
    ...result.observations,
    nativeCodeTabs: !!repair.nativeCodeTabs,
    nativeDatatable: !!repair.nativeDatatable,
    tableSampleRecords: tableData?.users.length ?? 0,
    tableLiteralSha256: repair.tableLiteralSha256 ?? null,
    originalControllerSha256: repair.originalControllerSha256,
  }
  return result
}

export async function prepareOfflineControlsV13({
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
  for (const plan of plans.filter((item) => item.offlineControlsRepairV13)) {
    const base = catalog[plan.slug],
      repair = plan.offlineControlsRepairV13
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
    if (v3Sha !== repair.frozenV3RepairSha256) throw Error('OFFLINE_V13_V3_REPAIR_CHANGED')
    const v4Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v4.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v4Sha !== repair.frozenV4RepairSha256) throw Error('OFFLINE_V13_V4_REPAIR_CHANGED')
    const v6Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v6.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v6Sha !== repair.frozenV6RepairSha256) throw Error('OFFLINE_V13_V6_REPAIR_CHANGED')
    const v7Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v7.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v7Sha !== repair.frozenV7RepairSha256) throw Error('OFFLINE_V13_V7_REPAIR_CHANGED')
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
    const version = digest(JSON.stringify({ policy: 'offline-controls-v13', plan })).slice(0, 20),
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
        const repaired = repairOfflineControlsV13Html(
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
        throw Error('INVALID_OFFLINE_V13_VENDOR_PATH')
      const directory = path.join(root, 'content/reconstruction-dependencies', binding.directory),
        bytes = await readFile(path.join(directory, binding.filename)),
        license = await readFile(path.join(directory, 'LICENSE.txt'))
      if (digest(bytes) !== binding.sha256 || digest(license) !== binding.licenseSha256)
        throw Error('OFFLINE_V13_VENDOR_BYTES_CHANGED')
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
