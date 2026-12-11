/* global Response */
import { Buffer } from 'node:buffer'
import console from 'node:console'
import { URL } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import {
  validateAutomaticSnapshot,
  normalizeAutomaticReferenceHtml,
} from './automatic-snapshot-validation.mjs'
const sha = (b) => createHash('sha256').update(b).digest('hex'),
  testRoot = path.resolve(import.meta.dirname, '../.wrangler/automatic-snapshot-validator-tests')
await mkdir(testRoot, { recursive: true })
const moving =
  '<style>html,body{margin:0;background:#e7eef3}h1{font:24px Arial;margin:30px}.scene{width:260px;height:190px;background:#36a1bd;margin:30px;animation:float 1.7s linear infinite alternate}@keyframes float{from{transform:translateX(0) rotate(0deg)}to{transform:translateX(20px) rotate(12deg)}}</style><h1>Moving fixture</h1><div class="scene"></div>'
async function fixture(
  content = moving,
  { status = 200, changeHtml, mutateArtifact, assets = {}, referenceHeaders = {} } = {},
) {
  const directory = await mkdtemp(path.join(testRoot, 'case-')),
    runtime = path.join(directory, 'runtime'),
    sourceDirectory = path.join(directory, 'source')
  await mkdir(runtime, { recursive: true })
  await mkdir(path.join(sourceDirectory, 'files'), { recursive: true })
  let upgrades = 0
  let calls = 0,
    currentStatus = status
  const server = createServer((q, r) => {
    calls++
    if (q.method === 'GET' && Object.hasOwn(assets, q.url.replace(/^\/reference/, ''))) {
      const name = q.url.replace(/^\/reference/, '')
      r.writeHead(200, {
        'Content-Type': name.endsWith('.js')
          ? 'text/javascript'
          : name.endsWith('.css')
            ? 'text/css'
            : 'image/svg+xml',
        'Access-Control-Allow-Origin': '*',
      })
      r.end(assets[name])
      return
    }
    if (q.method !== 'GET' || q.url !== '/reference/index.html') {
      r.writeHead(404)
      r.end()
      return
    }
    r.writeHead(currentStatus, { 'Content-Type': 'text/html; charset=utf-8', ...referenceHeaders })
    r.end(changeHtml ? changeHtml(content) : content)
  })
  server.on('upgrade', (_request, socket) => {
    upgrades++
    socket.destroy()
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const origin = 'http://127.0.0.1:' + server.address().port,
    referenceUrl = origin + '/reference/index.html',
    slug = 'automatic-fixture',
    version = '0123456789abcdefabcd',
    canonicalUrl = 'https://codepen.io/fixture/pen/test123',
    sourceFiles = [
      {
        path: '/index.html',
        sha256: sha(content),
        bytes: Buffer.byteLength(content),
        url: referenceUrl,
      },
      ...Object.entries(assets).map(([path, bytes]) => ({
        path,
        sha256: sha(bytes),
        bytes: Buffer.byteLength(bytes),
        url: origin + '/reference' + path,
      })),
    ],
    sortedSourceFiles = sourceFiles.sort((a, b) =>
      a.path < b.path ? -1 : a.path > b.path ? 1 : 0,
    ),
    sourceSignature = sha(
      JSON.stringify(sortedSourceFiles.map(({ path, sha256 }) => ({ path, sha256 }))),
    ),
    fileTransforms = sourceFiles.map((f) => ({
      path: f.path,
      sourceSha256: f.sha256,
      transformedSha256: f.sha256,
      offsetUnit: 'utf16-code-units',
      edits: [],
    })),
    provenance = {
      candidateId: 'candidate-fixture',
      candidateVersion: 1,
      creatorName: 'Fixture Author',
      licenseCode: 'MIT',
      canonicalUrl,
      referenceUrl,
      sourceDirectory,
      sourceFiles,
      sourceSignature,
      fileTransforms,
      transformerPolicySha256: sha('fixture-policy-v1'),
      referenceStatus: 'not-verified',
      sourceKind: 'official-codepen-snapshot',
      sourceCodeCopied: true,
      authoredReconstruction: false,
    },
    manifest = {
      slug,
      version,
      canonicalUrl,
      sourceSignature,
      creatorName: provenance.creatorName,
      licenseCode: 'MIT',
      referenceUrl,
      candidateId: provenance.candidateId,
      candidateVersion: provenance.candidateVersion,
      referenceStatus: 'not-verified',
      sourceKind: 'official-codepen-snapshot',
      sourceCodeCopied: true,
      authoredReconstruction: false,
      sandbox: 'allow-scripts',
      origins: [],
      sourceFiles,
      fileTransforms,
      transformerPolicySha256: provenance.transformerPolicySha256,
    },
    license =
      'MIT License\nCopyright Fixture Author\n' +
      canonicalUrl +
      '\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software.\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.\n'
  await writeFile(path.join(sourceDirectory, 'files/index.html'), content)
  await writeFile(path.join(runtime, 'index.html'), content)
  for (const [name, bytes] of Object.entries(assets)) {
    await writeFile(path.join(runtime, name), bytes)
    await writeFile(path.join(sourceDirectory, 'files', name), bytes)
  }
  await writeFile(path.join(runtime, 'LICENSE.txt'), license)
  await writeFile(path.join(runtime, 'SOURCE_MANIFEST.json'), JSON.stringify(manifest))
  const files = await Promise.all(
    ['/index.html', '/LICENSE.txt', '/SOURCE_MANIFEST.json', ...Object.keys(assets)].map(
      async (name) => {
        const b = await readFile(path.join(runtime, name))
        return { path: name, sha256: sha(b), bytes: b.length }
      },
    ),
  )
  files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
  const artifact = {
    slug,
    version,
    canonicalUrl,
    origins: [],
    entryDocument: 'index',
    files,
    artifactSha256: sha(JSON.stringify(files)),
    sourceSignature,
    directory: runtime,
    referenceUrl,
    provenance,
  }
  if (mutateArtifact) await mutateArtifact(artifact, runtime)
  const options = {
      outputDirectory: path.join(directory, 'proof'),
      referenceAllowed: (u) => u.origin === origin && u.pathname === '/reference/index.html',
      captureTimesMs: [150, 450, 750],
      timeoutMs: 25000,
      onBrowserFailure: ({ error, operation }) =>
        console.error(
          JSON.stringify({
            fixtureBrowserException: { name: error.name, message: error.message, operation },
          }),
        ),
    },
    cleanup = async () => {
      server.closeAllConnections()
      await new Promise((resolve) => server.close(resolve))
      assert.ok(directory.startsWith(testRoot + path.sep))
      await rm(directory, { recursive: true, force: true })
    }
  return {
    artifact,
    options,
    cleanup,
    origin,
    calls: () => calls,
    upgrades: () => upgrades,
    setStatus: (s) => {
      currentStatus = s
    },
  }
}
async function runHeld(content, code, configuration) {
  const f = await fixture(content, configuration)
  try {
    const result = await validateAutomaticSnapshot(f.artifact, f.options)
    assert.equal(result.status, 'held')
    assert.equal(result.code, code, JSON.stringify(result.proof))
    assert.equal(result.proof.complete, false)
    return result
  } finally {
    await f.cleanup()
  }
}
test('same original and exact artifact pass all four fresh-context viewport/restart rows', async () => {
  const f = await fixture()
  try {
    const r = await validateAutomaticSnapshot(f.artifact, f.options)
    assert.equal(r.status, 'passed', JSON.stringify(r.proof))
    assert.equal(r.proof.complete, true)
    assert.equal(r.proof.rows.length, 4)
    assert.equal(f.calls(), 4)
    for (const row of r.proof.rows) {
      assert.equal(row.passed, true)
      assert.equal(row.local.sandbox, 'allow-scripts')
      assert.equal(row.local.samples.length, 3)
      assert.ok(row.local.activity.every((a) => a.pixels >= 32))
      assert.ok(row.comparisons.every((c) => c.fraction <= 0.05))
      assert.equal(row.local.errors.length, 0)
      assert.equal(row.local.blockedRequests.length, 0)
      for (const s of [...row.local.samples, ...row.reference.samples])
        assert.equal(sha(await readFile(s.capture.path)), s.capture.sha256)
    }
    assert.equal(r.proofSha256, sha(await readFile(r.proofPath)))
    assert.deepEqual(JSON.parse(await readFile(r.proofPath, 'utf8')), r.proof)
    assert.equal('proofSha256' in r.proof, false)
    assert.equal(r.thumbnailPath, r.proof.rows[0].local.samples[0].capture.path)
  } finally {
    await f.cleanup()
  }
})
test('static and generic button changes do not qualify as automatic motion', async () => {
  const r = await runHeld(
    '<style>body{margin:0}button{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:150px;height:90px}</style><h1>Static</h1><button onclick="this.textContent=String(Number(this.textContent)+1)">1</button>',
    'SNAPSHOT_NATIVE_PROOF_REQUIRED',
  )
  assert.equal(r.proof.rows[0].local.automaticMotion, false)
  assert.deepEqual(
    r.proof.rows[0].local.inputObservations.map((x) => x.kind),
    ['hover', 'click', 'key', 'scroll'],
  )
  assert.ok(r.proof.rows[0].local.inputObservations.every((x) => x.approvalBasis === false))
  const click = r.proof.rows[0].local.inputObservations.find((x) => x.kind === 'click')
  assert.notEqual(click.before.text, click.after.text)
})
test('same bytes rendering differently at the original URL exceed visual 5% gate', async () => {
  await runHeld(
    '<style>body{margin:0;background:#fa1144}div{height:80vh;background:#34bfa2}</style><h1>Origin-dependent fixture</h1><div></div><script>if(location.pathname.includes("reference"))document.querySelector("div").style.background="#3118e8"</script>',
    'SNAPSHOT_ORIGINAL_VISUAL_MISMATCH',
  )
})
test('console error is held, never published', async () => {
  await runHeld(
    moving + '<script>console.error("fixture execution error")</script>',
    'SNAPSHOT_RUNTIME_ERRORS',
  )
})
test('unintended document horizontal overflow is held', async () => {
  await runHeld(
    moving + '<div style="width:1800px;height:20px">overflow</div>',
    'SNAPSHOT_HORIZONTAL_OVERFLOW',
  )
})
test('unsafe parent/API/obvious infinite loop are rejected before browser/source requests', async () => {
  for (const js of [
    'window.parent.document.body.textContent="escape"',
    'window.open("https://example.invalid")',
    'while(true){}',
  ]) {
    const f = await fixture(moving + '<script>' + js + '</script>')
    try {
      const r = await validateAutomaticSnapshot(f.artifact, f.options)
      assert.equal(r.status, 'held')
      assert.match(r.code, /SNAPSHOT_UNSAFE_|SNAPSHOT_UNBOUNDED_LOOP/)
      assert.equal(f.calls(), 0)
    } finally {
      await f.cleanup()
    }
  }
})
test('mismatched packaged bytes are held before source HTTP', async () => {
  const f = await fixture(moving, {
    mutateArtifact: async (a, d) => {
      await writeFile(path.join(d, 'index.html'), 'changed')
    },
  })
  try {
    const r = await validateAutomaticSnapshot(f.artifact, f.options)
    assert.equal(r.code, 'SNAPSHOT_FILE_HASH_MISMATCH')
    assert.equal(f.calls(), 0)
  } finally {
    await f.cleanup()
  }
})
test('source changed after acquisition is held with actual response SHA binding', async () => {
  await runHeld(moving, 'SNAPSHOT_REFERENCE_BYTES_CHANGED', {
    changeHtml: (s) => s + '<!-- changed -->',
  })
})
test('reference 403 stops its origin and a later call does not retry another route', async () => {
  const f = await fixture(moving, { status: 403 }),
    blockedReferenceOrigins = new Set()
  try {
    const r = await validateAutomaticSnapshot(f.artifact, { ...f.options, blockedReferenceOrigins })
    assert.equal(r.code, 'SNAPSHOT_REFERENCE_ACCESS_DENIED_403')
    assert.ok(blockedReferenceOrigins.has(f.origin))
    assert.equal(f.calls(), 1)
    f.setStatus(200)
    const again = await validateAutomaticSnapshot(f.artifact, {
      ...f.options,
      blockedReferenceOrigins,
    })
    assert.equal(again.code, 'SNAPSHOT_REFERENCE_ORIGIN_BLOCKED')
    assert.equal(f.calls(), 1)
  } finally {
    await f.cleanup()
  }
})
test('runtime does not contact CodePen or arbitrary hosts', async () => {
  const r = await runHeld(
    moving + '<img src="https://codepen.io/not-requested.png">',
    'SNAPSHOT_RUNTIME_ERRORS',
  )
  assert.ok(
    r.proof.lastCapture.errors.some((x) =>
      /Content Security Policy|content security policy/i.test(x),
    ),
  )
})
test('dynamic CPU loop is forcibly bounded without pretending it passed', async () => {
  const f = await fixture(moving + '<script>let running=true;while(running){}</script>')
  try {
    const start = Date.now(),
      r = await validateAutomaticSnapshot(f.artifact, {
        ...f.options,
        timeoutMs: 1200,
        navigationTimeoutMs: 10000,
      })
    assert.equal(r.status, 'held')
    assert.equal(r.code, 'SNAPSHOT_TARGET_TIMEOUT')
    assert.ok(Date.now() - start < 8000)
    assert.equal(f.calls(), 0)
  } finally {
    await f.cleanup()
  }
})

async function editedRuntime(artifact, runtime, edits) {
  const source = await readFile(
    path.join(artifact.provenance.sourceDirectory, 'files/index.html'),
    'utf8',
  )
  let changed = source
  for (const e of [...edits].sort((a, b) => b.start - a.start))
    changed = changed.slice(0, e.start) + e.replacement + changed.slice(e.end)
  artifact.provenance.fileTransforms.find((f) => f.path === '/index.html').edits = edits
  artifact.provenance.fileTransforms.find((f) => f.path === '/index.html').transformedSha256 =
    sha(changed)
  await writeFile(path.join(runtime, 'index.html'), changed)
  const manifest = JSON.parse(await readFile(path.join(runtime, 'SOURCE_MANIFEST.json'), 'utf8'))
  manifest.fileTransforms = artifact.provenance.fileTransforms
  await writeFile(path.join(runtime, 'SOURCE_MANIFEST.json'), JSON.stringify(manifest))
  for (const f of artifact.files) {
    const b = await readFile(path.join(runtime, f.path))
    f.sha256 = sha(b)
    f.bytes = b.length
  }
  artifact.artifactSha256 = sha(JSON.stringify(artifact.files))
}
test('only declared base insertion preserves original author code and full comparison', async () => {
  const content =
      '<!doctype html><html><head>' +
      moving.match(/<style>[\s\S]*?<\/style>/)[0] +
      '</head><body><h1>Moving fixture</h1><div class="scene"></div></body></html>',
    f = await fixture(content, {
      mutateArtifact: async (a, d) => {
        const pos = content.indexOf('<head>') + 6
        await editedRuntime(a, d, [
          {
            start: pos,
            end: pos,
            replacement: '<base href="/runtime/' + a.slug + '/' + a.version + '/index.html">',
            reason: 'html-base-insert',
          },
        ])
      },
    })
  try {
    const r = await validateAutomaticSnapshot(f.artifact, f.options)
    assert.equal(r.status, 'passed', JSON.stringify(r.proof))
    assert.ok(
      r.proof.rows.every(
        (row) =>
          row.local.opaqueSandbox === true &&
          row.reference.sandbox === 'top-level-isolated-empty-context' &&
          row.reference.topLevel === true,
      ),
    )
  } finally {
    await f.cleanup()
  }
})
test('calling a normal JS string change a module edit cannot hide changed author logic', async () => {
  const content = moving + '<script>const message="constant";</script>',
    f = await fixture(content, {
      mutateArtifact: async (a, d) => {
        const start = content.indexOf('constant')
        await editedRuntime(a, d, [
          {
            start,
            end: start + 8,
            replacement: '/runtime/' + a.slug + '/' + a.version + '/index.html',
            reason: 'js-module-specifier',
          },
        ])
      },
    })
  try {
    const r = await validateAutomaticSnapshot(f.artifact, f.options)
    assert.equal(r.code, 'SNAPSHOT_SOURCE_EDIT_CONTEXT')
    assert.equal(f.calls(), 0)
  } finally {
    await f.cleanup()
  }
})
test('real module URL edit must map the same declared original file', async () => {
  const content = moving + '<script type="module">import "./dependency.js"</script>',
    f = await fixture(content, {
      mutateArtifact: async (a, d) => {
        const start = content.indexOf('./dependency.js')
        await editedRuntime(a, d, [
          {
            start,
            end: start + 15,
            replacement: '/runtime/' + a.slug + '/' + a.version + '/index.html',
            reason: 'js-module-specifier',
          },
        ])
      },
    })
  try {
    const r = await validateAutomaticSnapshot(f.artifact, f.options)
    assert.equal(r.code, 'SNAPSHOT_SOURCE_RESOURCE_BINDING')
    assert.equal(f.calls(), 0)
  } finally {
    await f.cleanup()
  }
})
test('explicit original noncommercial condition conflicts with generic MIT metadata', async () => {
  await runHeld(
    moving + '<!-- Non-commercial distribution only -->',
    'SNAPSHOT_LICENSE_RESTRICTION',
  )
})
test('blank document has no qualifying rendered DOM', async () => {
  await runHeld('<html><body></body></html>', 'SNAPSHOT_EMPTY_RENDER')
})
test('metadata/license tampering cannot pass through updated file hashes', async () => {
  for (const type of ['metadata', 'license']) {
    const f = await fixture(moving, {
      mutateArtifact: async (a, d) => {
        if (type === 'metadata') {
          const m = JSON.parse(await readFile(path.join(d, 'SOURCE_MANIFEST.json'), 'utf8'))
          m.sourceSignature = '0'.repeat(64)
          await writeFile(path.join(d, 'SOURCE_MANIFEST.json'), JSON.stringify(m))
        } else await writeFile(path.join(d, 'LICENSE.txt'), 'MIT only')
        for (const f of a.files) {
          const b = await readFile(path.join(d, f.path))
          f.sha256 = sha(b)
          f.bytes = b.length
        }
        a.artifactSha256 = sha(JSON.stringify(a.files))
      },
    })
    try {
      const r = await validateAutomaticSnapshot(f.artifact, f.options)
      assert.equal(
        r.code,
        type === 'metadata' ? 'SNAPSHOT_METADATA_BINDING_MISMATCH' : 'SNAPSHOT_LICENSE_INVALID',
      )
      assert.equal(f.calls(), 0)
    } finally {
      await f.cleanup()
    }
  }
})
test('path traversal and false original eligibility are denied before network', async () => {
  for (const mode of ['path', 'reference']) {
    const f = await fixture()
    try {
      if (mode === 'path') {
        f.artifact.files[0].path = '/../escape.html'
        f.artifact.artifactSha256 = sha(JSON.stringify(f.artifact.files))
      }
      const r = await validateAutomaticSnapshot(f.artifact, {
        ...f.options,
        ...(mode === 'reference' ? { referenceAllowed: undefined } : {}),
      })
      assert.equal(
        r.code,
        mode === 'path' ? 'SNAPSHOT_INVALID_FILE_PATH' : 'SNAPSHOT_REFERENCE_NOT_ALLOWED',
      )
      assert.equal(f.calls(), 0)
    } finally {
      await f.cleanup()
    }
  }
})

test('full HTML attribute/style/CSS URL/module edits preserve assets and source behavior', async () => {
  const style = moving.match(/<style>[\s\S]*?<\/style>/)[0],
    attr = 'style="color:red;background:url(\'./art.svg#tile\')"',
    src = 'src="./art.svg"',
    module = '"./dependency.js"',
    url = 'url("./art.svg")',
    content =
      '<!doctype html><html><head>' +
      style +
      '<style>.sample{background-image:' +
      url +
      ';width:40px;height:40px}</style></head><body><h1>Moving fixture</h1><div class="scene" ' +
      attr +
      '></div><img width="40" height="40" ' +
      src +
      '><div class="sample"></div><script type="module">import { label } from ' +
      module +
      ';document.querySelector("h1").textContent=label;</script></body></html>',
    f = await fixture(content, {
      assets: {
        '/art.svg':
          '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect id="tile" width="128" height="128" fill="#36a1bd"/><circle cx="64" cy="64" r="35" fill="#fedb75"/></svg>',
        '/dependency.js': 'export const label="Moving fixture";',
      },
      mutateArtifact: async (a, d) => {
        const prefix = '/runtime/' + a.slug + '/' + a.version,
          base = content.indexOf('<head>') + 6,
          edits = [
            {
              start: base,
              end: base,
              replacement: '<base href="' + prefix + '/index.html">',
              reason: 'html-base-insert',
            },
            {
              start: content.indexOf(attr),
              end: content.indexOf(attr) + attr.length,
              replacement:
                'style="color:red;background:url(&quot;' + prefix + '/art.svg#tile&quot;)"',
              reason: 'html-resource-attribute',
            },
            {
              start: content.indexOf(src),
              end: content.indexOf(src) + src.length,
              replacement: 'src="' + prefix + '/art.svg"',
              reason: 'html-resource-attribute',
            },
            {
              start: content.indexOf(module),
              end: content.indexOf(module) + module.length,
              replacement: JSON.stringify(prefix + '/dependency.js'),
              reason: 'js-module-specifier',
            },
            {
              start: content.indexOf(url),
              end: content.indexOf(url) + url.length,
              replacement: 'url(' + JSON.stringify(prefix + '/art.svg') + ')',
              reason: 'css-resource-url',
            },
          ]
        await editedRuntime(a, d, edits)
      },
    })
  try {
    const r = await validateAutomaticSnapshot(f.artifact, f.options)
    assert.equal(r.status, 'passed', JSON.stringify(r.proof))
    assert.equal(r.proof.rows.length, 4)
    assert.ok(
      r.proof.rows.every((row) =>
        ['/index.html', '/art.svg', '/dependency.js'].every((file) =>
          row.reference.responseBindings.some(
            (b) => b.path === file && b.sha256 === b.expectedSha256,
          ),
        ),
      ),
    )
  } finally {
    await f.cleanup()
  }
})
test('whole inline style URL edits cannot also change unrelated CSS declarations', async () => {
  const attr = 'style="color:red;background:url(\'#tile\')"',
    content = moving + '<div ' + attr + '>Text</div>',
    f = await fixture(content, {
      mutateArtifact: async (a, d) => {
        const start = content.indexOf(attr)
        await editedRuntime(a, d, [
          {
            start,
            end: start + attr.length,
            replacement: 'style="color:blue;background:url(\'#tile\')"',
            reason: 'html-resource-attribute',
          },
        ])
      },
    })
  try {
    const r = await validateAutomaticSnapshot(f.artifact, f.options)
    assert.equal(r.code, 'SNAPSHOT_SOURCE_EDIT_LOGIC_CHANGE')
    assert.equal(f.calls(), 0)
  } finally {
    await f.cleanup()
  }
})

const importmap =
  '<script type="importmap">{"imports":{"react":"https://esm.sh/react@19","clsx":"https://esm.sh/clsx"}}</script>'
async function mapFixture(script = '') {
  const content =
    '<!doctype html><html><head>' +
    importmap +
    moving.match(/<style>[\s\S]*?<\/style>/)[0] +
    '</head><body><h1>Moving fixture</h1><div class="scene"></div>' +
    script +
    '</body></html>'
  return fixture(content, {
    mutateArtifact: async (a, d) => {
      const start = content.indexOf(importmap)
      await editedRuntime(a, d, [
        {
          start,
          end: start + importmap.length,
          replacement: '',
          reason: 'html-unused-importmap-remove',
        },
      ])
    },
  })
}
test('unused default importmap may be removed only after whole module graph is proven unused', async () => {
  const f = await mapFixture()
  try {
    const r = await validateAutomaticSnapshot(f.artifact, f.options)
    assert.equal(r.status, 'passed', JSON.stringify(r.proof))
    assert.equal(f.calls(), 4)
    assert.equal(r.proof.sourceBinding.importMapRemoval.permitted, true)
    assert.equal(r.proof.sourceBinding.importMapRemoval.removed.length, 1)
  } finally {
    await f.cleanup()
  }
})
test('bare/computed/handler imports and dynamic script creation cannot discard importmap', async () => {
  for (const source of [
    '<script type="module">import "react"</script>',
    '<script type="module">import(window.modulePath)</script>',
    '<button onclick="import(\'clsx\')">Run</button>',
    '<script>document.createElement("script")</script>',
  ]) {
    const f = await mapFixture(source)
    try {
      const r = await validateAutomaticSnapshot(f.artifact, f.options)
      assert.equal(r.code, 'SNAPSHOT_IMPORTMAP_USAGE_UNPROVEN', r.code)
      assert.equal(f.calls(), 0)
    } finally {
      await f.cleanup()
    }
  }
})
test('local variables and object property names do not imply parent-frame access', async () => {
  const f = await fixture(
    moving +
      '<script>function label(parent){return parent.top}const data={top:1,parent:2};document.querySelector("h1").dataset.value=label(data);</script>',
  )
  try {
    const r = await validateAutomaticSnapshot(f.artifact, f.options)
    assert.equal(r.status, 'passed', JSON.stringify(r.proof))
  } finally {
    await f.cleanup()
  }
})
test('a declaration in another scope cannot hide global parent access', async () => {
  await runHeld(
    moving +
      '<script>function unused(){const parent={document:1}}const leaked=parent.document;</script>',
    'SNAPSHOT_UNSAFE_HOST_ACCESS',
  )
})
test('static creator target link is retained as sandbox-blocked auxiliary UI, not popup success', async () => {
  const f = await fixture(
    moving +
      '<footer><a target="_blank" href="https://example.invalid/creator" rel="noreferrer">Creator credit</a></footer>',
  )
  try {
    const r = await validateAutomaticSnapshot(f.artifact, f.options)
    assert.equal(r.status, 'passed', JSON.stringify(r.proof))
    assert.ok(
      r.proof.rows.every((row) =>
        row.local.samples.every((s) =>
          s.state.auxiliaryLinks[0]?.disposition.includes('sandbox-blocked'),
        ),
      ),
    )
    assert.ok(
      r.proof.rows.every((row) => row.errors.length === 0 && row.blockedRequests.length === 0),
    )
  } finally {
    await f.cleanup()
  }
})
test('native click cannot turn a static auxiliary target link into popup or top navigation', async () => {
  const { chromium } = await import('@playwright/test')
  let outsideRequests = 0,
    popups = 0
  const server = createServer((q, r) => {
    r.setHeader('Content-Type', 'text/html')
    if (q.url === '/outside') {
      outsideRequests++
      r.end('unexpected')
      return
    }
    r.end(
      q.url === '/source'
        ? '<h1>Source</h1><a id="credit" target="_blank" href="/outside">Creator</a>'
        : '<iframe sandbox="allow-scripts" src="/source"></iframe>',
    )
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const base = 'http://127.0.0.1:' + server.address().port,
    browser = await chromium.launch()
  try {
    const page = await browser.newPage(),
      messages = []
    page.on('popup', () => {
      popups++
    })
    page.on('console', (m) => {
      if (m.type() === 'error') messages.push(m.text())
    })
    await page.goto(base)
    await page.frameLocator('iframe').locator('#credit').click()
    await page.waitForTimeout(180)
    assert.equal(page.url(), base + '/')
    assert.equal(popups, 0)
    assert.equal(outsideRequests, 0)
    assert.equal(page.frames()[1].url(), base + '/source')
    assert.ok(messages.some((m) => /sandbox|allow-popups/i.test(m)))
  } finally {
    await browser.close()
    server.closeAllConnections()
    await new Promise((resolve) => server.close(resolve))
  }
})

test('frozen acquisition artifact satisfies independent static contract without contacting source', async () => {
  const { acquireAutomaticSnapshot } = await import('./automatic-snapshot-acquisition.mjs'),
    directory = await mkdtemp(path.join(testRoot, 'factory-')),
    uuid = '01a187ae-e212-756d-8f6c-a76c594987bf',
    origin = 'https://' + uuid + '.codepenusercontent.com',
    style = "color:red;background:url('./art.svg#tile')",
    fixtures = {
      '/index.html':
        '<html><head><link rel="stylesheet" href="./layout.css"></head><body><h1>Fixture</h1><div style="' +
        style +
        '">Hello</div><script type="module">import { label } from "./main.js";document.querySelector("h1").textContent=label;</script></body></html>',
      '/layout.css': '.scene{background:url("./art.svg")}',
      '/main.js': 'export const label="Fixture";const object={top:1,parent:2};',
      '/art.svg':
        '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect id="tile" width="40" height="40" fill="red"/></svg>',
    }
  let fakeCalls = 0
  try {
    const acquired = await acquireAutomaticSnapshot(
      {
        slug: 'factory-fixture',
        canonicalUrl: 'https://codepen.io/editor/fixture/pen/' + uuid,
        creatorName: 'Local fixture creator',
        licenseCode: 'MIT',
        candidateId: 'local-fixture-not-production',
        candidateVersion: 'opaque-version-3',
      },
      {
        directory,
        blockedOrigins: new Set(),
        retryWait: async () => {},
        fetcher: async (value) => {
          fakeCalls++
          const u = new URL(value),
            body = fixtures[u.pathname]
          assert.ok(body, 'unexpected mock acquisition URL')
          return new Response(body, {
            headers: {
              'content-type': u.pathname.endsWith('.css')
                ? 'text/css'
                : u.pathname.endsWith('.js')
                  ? 'application/javascript'
                  : u.pathname.endsWith('.svg')
                    ? 'image/svg+xml'
                    : 'text/html',
            },
          })
        },
      },
    )
    assert.equal(acquired.status, 'acquired', JSON.stringify(acquired))
    assert.equal(fakeCalls, 4)
    const result = await validateAutomaticSnapshot(acquired.artifact, {
      outputDirectory: path.join(directory, 'proof'),
      blockedReferenceOrigins: new Set([origin]),
    })
    assert.equal(result.status, 'held')
    assert.equal(result.code, 'SNAPSHOT_REFERENCE_ORIGIN_BLOCKED', JSON.stringify(result.proof))
    assert.equal(result.proof.rows.length, 0)
    assert.equal(result.proof.complete, false)
  } finally {
    assert.ok(directory.startsWith(testRoot + path.sep))
    await rm(directory, { recursive: true, force: true })
  }
})

test('XFO DENY reference is viewed normally without stripping original response headers', async () => {
  const f = await fixture(moving, { referenceHeaders: { 'X-Frame-Options': 'DENY' } })
  try {
    const r = await validateAutomaticSnapshot(f.artifact, f.options)
    assert.equal(r.status, 'passed', JSON.stringify(r.proof))
    assert.ok(
      r.proof.rows.every(
        (row) =>
          row.local.opaqueSandbox &&
          row.reference.topLevel &&
          row.reference.sandbox === 'top-level-isolated-empty-context',
      ),
    )
  } finally {
    await f.cleanup()
  }
})
test('reference-only WebSocket traffic is intercepted before any server handshake', async () => {
  const f = await fixture(
    moving +
      '<script>if(location.pathname.includes("reference"))new (globalThis["Web"+"Socket"])(location.origin.replace("http","ws")+"/blocked-socket");</script>',
  )
  try {
    const r = await validateAutomaticSnapshot(f.artifact, f.options)
    assert.equal(r.status, 'held')
    assert.ok(
      ['SNAPSHOT_REFERENCE_RESOURCE_BLOCKED', 'SNAPSHOT_RUNTIME_ERRORS'].includes(r.code),
      r.code,
    )
    assert.equal(r.proof.lastCapture.kind, 'reference')
    assert.ok(r.proof.lastCapture.blockedRequests.some((u) => u.endsWith('/blocked-socket')))
    assert.equal(f.upgrades(), 0)
  } finally {
    await f.cleanup()
  }
})
test('mixed-case source identity requires ASCII order rather than locale-dependent reordering', async () => {
  const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="red"/></svg>',
    f = await fixture(moving, { assets: { '/A.svg': svg, '/_base.svg': svg, '/z.svg': svg } })
  try {
    const positive = await validateAutomaticSnapshot(f.artifact, {
      ...f.options,
      blockedReferenceOrigins: new Set([f.origin]),
    })
    assert.equal(positive.code, 'SNAPSHOT_REFERENCE_ORIGIN_BLOCKED', JSON.stringify(positive.proof))
    assert.deepEqual(
      f.artifact.provenance.sourceFiles.map((x) => x.path),
      ['/A.svg', '/_base.svg', '/index.html', '/z.svg'],
    )
    const p = f.artifact.provenance
    p.sourceFiles = [p.sourceFiles[1], p.sourceFiles[0], ...p.sourceFiles.slice(2)]
    f.artifact.sourceSignature = sha(
      JSON.stringify(p.sourceFiles.map(({ path, sha256 }) => ({ path, sha256 }))),
    )
    const m = JSON.parse(
      await readFile(path.join(f.artifact.directory, 'SOURCE_MANIFEST.json'), 'utf8'),
    )
    m.sourceFiles = p.sourceFiles
    m.sourceSignature = f.artifact.sourceSignature
    await writeFile(path.join(f.artifact.directory, 'SOURCE_MANIFEST.json'), JSON.stringify(m))
    for (const file of f.artifact.files) {
      const b = await readFile(path.join(f.artifact.directory, file.path))
      file.sha256 = sha(b)
      file.bytes = b.length
    }
    f.artifact.artifactSha256 = sha(JSON.stringify(f.artifact.files))
    const negative = await validateAutomaticSnapshot(f.artifact, {
      ...f.options,
      blockedReferenceOrigins: new Set([f.origin]),
    })
    assert.equal(negative.code, 'SNAPSHOT_SOURCE_FILE_ORDER')
    assert.equal(f.calls(), 0)
  } finally {
    await f.cleanup()
  }
})

const envelopeOrigin = 'https://11111111-2222-4333-8444-555555555555.codepen.dev',
  envelopeSdk =
    '<script id="codepen-helper" src="https://helper.codepen.dev/cpe/helper/' +
    'a'.repeat(30) +
    '/index.js"></script>',
  envelopeMeta =
    '<meta property="og:title" content="Fixture title">\n<meta property="og:description" content="Fixture description">\n<meta property="og:image" content="' +
    envelopeOrigin +
    '/.codepen/screenshots/' +
    'b'.repeat(64) +
    '/1280.jpg">\n<meta name="twitter:card" content="summary_large_image">\n<link rel="icon" href="https://public.codepenassets.com/favicon/favicon.ico">\n'
test('official exact title plus five head nodes retain author bytes under separate policy', () => {
  const raw = '<html><head>\n<title>Author</title></head><body>Author body</body></html>',
    actual = raw.replace('<head>', '<head>' + envelopeSdk + '\n' + envelopeMeta)
  const n = normalizeAutomaticReferenceHtml(
    Buffer.from(raw),
    Buffer.from(actual),
    envelopeOrigin + '/',
  )
  assert.equal(n.policy, 'official-codepen-title-head-envelope-v1')
  assert.equal(n.removedNodes.length, 6)
  assert.equal(n.normalizedActualSha256, sha(raw))
})
test('headless malformed source allows exact platform metadata and SDK split, retaining whole raw bytes', () => {
  const raw = '<html>\n  <body bgcolor=black>\n    <marquee>Author motion</marquee>',
    actual = raw
      .replace('<html>', '<html>\n' + envelopeMeta)
      .replace('<body bgcolor=black>', '<body bgcolor=black>\n' + envelopeSdk)
  const n = normalizeAutomaticReferenceHtml(
    Buffer.from(raw),
    Buffer.from(actual),
    envelopeOrigin + '/',
  )
  assert.equal(n.policy, 'official-codepen-split-body-envelope-v1')
  assert.equal(n.insertions.length, 2)
  assert.equal(n.normalizedActualSha256, sha(raw))
  const iframe = raw.replace('<body bgcolor=black>', '<body bgcolor=black>\n' + envelopeSdk)
  assert.equal(
    normalizeAutomaticReferenceHtml(Buffer.from(raw), Buffer.from(iframe), envelopeOrigin + '/')
      .policy,
    'official-codepen-iframe-body-envelope-v1',
  )
})
test('title envelope rejects wrong origin, payload, unknown attributes, partial sets and author mutation', () => {
  const raw = '<html><head>\n<title>Author</title></head><body>Author body</body></html>',
    actual = raw.replace('<head>', '<head>' + envelopeSdk + '\n' + envelopeMeta)
  for (const bad of [
    actual.replace(envelopeOrigin, 'https://other.invalid'),
    actual.replace('Fixture title', '&lt;script&gt;payload&lt;/script&gt;'),
    actual.replace('property="og:title"', 'property="og:title" onclick="alert(1)"'),
    actual.replace('<meta property="og:description" content="Fixture description">', ''),
    actual.replace('Author body', 'Changed body'),
  ])
    assert.throws(
      () =>
        normalizeAutomaticReferenceHtml(Buffer.from(raw), Buffer.from(bad), envelopeOrigin + '/'),
      /SNAPSHOT_REFERENCE_BYTES_CHANGED/,
    )
})
test('split envelope rejects arbitrary extra nodes, helper relocation and author mutation', () => {
  const raw = '<html>\n  <body bgcolor=black>\n    <marquee>Author motion</marquee>',
    actual = raw
      .replace('<html>', '<html>\n' + envelopeMeta)
      .replace('<body bgcolor=black>', '<body bgcolor=black>\n' + envelopeSdk)
  for (const bad of [
    actual.replace(envelopeMeta, envelopeMeta + '<meta name="unknown" content="bad">'),
    actual.replace(envelopeSdk, '').replace('<marquee>', envelopeSdk + '<marquee>'),
    actual.replace('Author motion', 'Different motion'),
  ])
    assert.throws(
      () =>
        normalizeAutomaticReferenceHtml(Buffer.from(raw), Buffer.from(bad), envelopeOrigin + '/'),
      /SNAPSHOT_REFERENCE_BYTES_CHANGED/,
    )
})

test('platform normalization has a finite insertion-size and search budget', () => {
  const raw =
    '<html><head>' + ' '.repeat(700) + '<title>Author</title></head><body>Author</body></html>'
  const actual = raw.replace('<head>', '<head>' + envelopeSdk)
  assert.throws(
    () =>
      normalizeAutomaticReferenceHtml(Buffer.from(raw), Buffer.from(actual), envelopeOrigin + '/'),
    /SNAPSHOT_REFERENCE_BYTES_CHANGED/,
  )
  const short = '<html><head></head><body>Author</body></html>'
  const oversized = short.replace('<head>', '<head>' + envelopeSdk + ' '.repeat(17000))
  assert.throws(
    () =>
      normalizeAutomaticReferenceHtml(
        Buffer.from(short),
        Buffer.from(oversized),
        envelopeOrigin + '/',
      ),
    /SNAPSHOT_REFERENCE_BYTES_CHANGED/,
  )
})
