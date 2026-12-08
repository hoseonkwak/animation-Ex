import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { URL } from 'node:url'
import { Buffer } from 'node:buffer'
import { repairOfflineControlsV15Html } from './offline-controls-v15.mjs'
import { readExistingVisualGsapVendor } from './repair-existing-visuals-frozen-v1.mjs'
const digest = (b) => createHash('sha256').update(b).digest('hex')
/* global document,window */
function nativeFlightCalendar() {
  const inputs = [document.querySelector('#start-date'), document.querySelector('#end-date')],
    spans = [document.querySelector('.date-depart'), document.querySelector('.date-return')],
    selected = [null, null],
    today = new Date()
  today.setHours(0, 0, 0, 0)
  let active = 0,
    month = new Date(today.getFullYear(), today.getMonth(), 1)
  const popup = document.createElement('div')
  popup.className = 'datepicker dropdown-menu local-flight-calendar'
  popup.setAttribute('role', 'dialog')
  popup.setAttribute('aria-label', '날짜 선택')
  popup.hidden = true
  document.body.appendChild(popup)
  const iso = (d) =>
    [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0'),
    ].join('-')
  const minimum = () => (active === 1 && selected[0] && selected[0] > today ? selected[0] : today)
  function write(index, date) {
    selected[index] = date
    inputs[index].value =
      String(date.getMonth() + 1).padStart(2, '0') +
      '/' +
      String(date.getDate()).padStart(2, '0') +
      '/' +
      date.getFullYear()
    inputs[index].setAttribute('aria-invalid', 'false')
    spans[index].textContent = new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(date)
    if (index === 0 && selected[1] && selected[1] < date) write(1, new Date(date))
  }
  function close() {
    popup.hidden = true
    inputs.forEach((e) => e.setAttribute('aria-expanded', 'false'))
  }
  function render() {
    popup.replaceChildren()
    const table = document.createElement('table'),
      head = document.createElement('thead'),
      nav = document.createElement('tr')
    for (const [name, label, move] of [
      ['prev', '‹', -1],
      [
        'datepicker-switch',
        new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(month),
        0,
      ],
      ['next', '›', 1],
    ]) {
      const th = document.createElement('th')
      th.className = name
      th.colSpan = move ? 1 : 5
      if (move) {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'calendar-' + name
        button.setAttribute('aria-label', move < 0 ? 'Previous month' : 'Next month')
        button.textContent = label
        button.addEventListener('click', () => {
          month = new Date(month.getFullYear(), month.getMonth() + move, 1)
          render()
        })
        th.appendChild(button)
      } else th.textContent = label
      nav.appendChild(th)
    }
    head.appendChild(nav)
    const days = document.createElement('tr')
    for (const day of ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']) {
      const th = document.createElement('th')
      th.className = 'dow'
      th.textContent = day
      days.appendChild(th)
    }
    head.appendChild(days)
    table.appendChild(head)
    const body = document.createElement('tbody'),
      start = new Date(month.getFullYear(), month.getMonth(), 1)
    start.setDate(start.getDate() - start.getDay())
    for (let week = 0; week < 6; week++) {
      const tr = document.createElement('tr')
      for (let day = 0; day < 7; day++) {
        const date = new Date(start)
        date.setDate(start.getDate() + week * 7 + day)
        const td = document.createElement('td'),
          button = document.createElement('button')
        td.className =
          'day' +
          (date.getMonth() !== month.getMonth() ? ' old' : '') +
          (selected[active] && iso(selected[active]) === iso(date) ? ' active' : '')
        button.type = 'button'
        button.textContent = date.getDate()
        button.dataset.date = iso(date)
        button.setAttribute('aria-label', iso(date))
        button.disabled = date < minimum()
        button.addEventListener('click', () => {
          write(active, date)
          close()
          inputs[active].focus()
        })
        td.appendChild(button)
        tr.appendChild(td)
      }
      body.appendChild(tr)
    }
    table.appendChild(body)
    popup.appendChild(table)
  }
  function open(index) {
    active = index
    const value = selected[index] || selected[0] || today
    month = new Date(value.getFullYear(), value.getMonth(), 1)
    render()
    popup.hidden = false
    inputs.forEach((e, i) => e.setAttribute('aria-expanded', String(i === index)))
    const b = inputs[index].getBoundingClientRect(),
      width = Math.min(330, window.innerWidth - 32)
    popup.style.width = width + 'px'
    popup.style.left = Math.max(16, Math.min(b.left, window.innerWidth - width - 16)) + 'px'
    const below = b.bottom + 8,
      top =
        below + popup.offsetHeight <= window.innerHeight - 16
          ? below
          : Math.max(16, b.top - popup.offsetHeight - 8)
    popup.style.top = top + window.scrollY + 'px'
  }
  inputs.forEach((input, index) => {
    input.closest('.form-item').querySelector('label').htmlFor = input.id
    input.setAttribute('aria-haspopup', 'dialog')
    input.setAttribute('aria-expanded', 'false')
    input.setAttribute('autocomplete', 'off')
    input.addEventListener('click', () => open(index))
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        open(index)
        popup.querySelector('button[data-date]:not(:disabled)')?.focus()
      }
    })
    input.addEventListener('change', () => {
      const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(input.value),
        date = match ? new Date(+match[3], +match[1] - 1, +match[2]) : null
      active = index
      const valid =
        date &&
        date >= minimum() &&
        date.getMonth() === +match[1] - 1 &&
        date.getDate() === +match[2]
      input.setAttribute('aria-invalid', String(!valid))
      if (valid) write(index, date)
    })
  })
  document.addEventListener('pointerdown', (e) => {
    if (!popup.contains(e.target) && !inputs.includes(e.target)) close()
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close()
  })
}
export function repairOfflineControlsV29Html(html, repair, prefix, files = []) {
  let source = html,
    matched = 0
  source = source.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (tag, _attrs, code) => {
    if (digest(code) !== repair.originalControllerSha256) return tag
    matched++
    return ''
  })
  if (matched !== 1) throw Error('OFFLINE_V29_CONTROLLER_CHANGED')
  for (const binding of repair.removedExternalScripts) {
    let count = 0
    source = source.replace(
      /<script\b[^>]*src=["']([^"']+)["'][^>]*>[\s\S]*?<\/script>/gi,
      (tag, url) => {
        if (url !== (binding.assetPath ? prefix + binding.assetPath : binding.url)) return tag
        count++
        return ''
      },
    )
    if (count !== binding.expectedMatches) throw Error('OFFLINE_V29_EXTERNAL_SCRIPT_CHANGED')
  }
  const result = repairOfflineControlsV15Html(source, repair, prefix, files)
  result.html = result.html.replace(
    '</body>',
    '<script>(' + nativeFlightCalendar.toString().replaceAll('\r\n', '\n') + ')()</script></body>',
  )
  return result
}
export async function prepareOfflineControlsV29({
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
  for (const plan of plans.filter((item) => item.offlineControlsRepairV29)) {
    const v15Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v15.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v15Sha !== plan.offlineControlsRepairV29.frozenV15RepairSha256)
      throw Error('OFFLINE_V29_V15_REPAIR_CHANGED')
    const base = catalog[plan.slug],
      repair = plan.offlineControlsRepairV29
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
    if (v3Sha !== repair.frozenV3RepairSha256) throw Error('OFFLINE_V29_V3_REPAIR_CHANGED')
    const v4Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v4.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v4Sha !== repair.frozenV4RepairSha256) throw Error('OFFLINE_V29_V4_REPAIR_CHANGED')
    const v6Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v6.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v6Sha !== repair.frozenV6RepairSha256) throw Error('OFFLINE_V29_V6_REPAIR_CHANGED')
    const v7Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v7.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v7Sha !== repair.frozenV7RepairSha256) throw Error('OFFLINE_V29_V7_REPAIR_CHANGED')
    const gsapHelperSha = digest(
      (
        await readFile(path.join(root, 'scripts/repair-existing-visuals-frozen-v1.mjs'), 'utf8')
      ).replaceAll('\r\n', '\n'),
    )
    if (gsapHelperSha !== repair.frozenGsapHelperSha256)
      throw Error('OFFLINE_V29_GSAP_HELPER_CHANGED')
    const v8Sha = digest(
      (await readFile(path.join(root, 'scripts/offline-controls-v8.mjs'), 'utf8')).replaceAll(
        '\r\n',
        '\n',
      ),
    )
    if (v8Sha !== repair.frozenV8RepairSha256) throw Error('OFFLINE_V29_V8_REPAIR_CHANGED')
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
    const version = digest(JSON.stringify({ policy: 'offline-controls-v29', plan })).slice(0, 20),
      prefix = `/runtime/${plan.slug}/${version}`,
      previous = `/runtime/${plan.slug}/${base.version}`,
      target = path.join(stage, prefix),
      hashes = []
    const write = async (file, bytes) => {
      await mkdir(path.dirname(path.join(target, file)), { recursive: true })
      await writeFile(path.join(target, file), bytes)
      hashes.push({ path: file, sha256: digest(bytes), bytes: Buffer.byteLength(bytes) })
    }
    const gsapFiles = repair.gsapVendor
      ? await readExistingVisualGsapVendor(root, repair.gsapVendor)
      : []
    let observations
    for (const file of base.hashes) {
      const bytes = await readFile(path.join(baseStage, previous, file.path))
      if (digest(bytes) !== file.sha256) throw Error('OFFLINE_CONTROL_BASE_FILE_CHANGED')
      if (
        file.path === '/RECONSTRUCTION.json' ||
        repair.gsapVendor?.managedAssetPaths.includes(file.path) ||
        (repair.sampleVisualImages ?? []).some((image) => image.assetPaths?.includes(file.path))
      )
        continue
      let next = bytes
      if (/\.(?:html|css|js|txt)$/.test(file.path))
        next = Buffer.from(bytes.toString().replaceAll(previous, prefix))
      if (file.path === '/index.html') {
        const repaired = repairOfflineControlsV29Html(next.toString(), repair, prefix, [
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
        throw Error('INVALID_OFFLINE_V29_VENDOR_PATH')
      const directory = path.join(root, 'content/reconstruction-dependencies', binding.directory),
        bytes = await readFile(path.join(directory, binding.filename)),
        license = await readFile(path.join(directory, 'LICENSE.txt'))
      if (digest(bytes) !== binding.sha256 || digest(license) !== binding.licenseSha256)
        throw Error('OFFLINE_V29_VENDOR_BYTES_CHANGED')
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
