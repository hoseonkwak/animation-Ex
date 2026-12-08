import {
  compileVue2StaticTemplates,
  readVue2StaticRuntime,
} from './repair-vue2-static-visuals-frozen-v1.mjs'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
export async function responsiveVueStaticSourceV1({
  appRoot,
  original,
  oldPrefix,
  patches,
  managedScriptUrls,
  sourceVersion,
}) {
  let working = original.replaceAll(oldPrefix, '__MOTION_RUNTIME_PREFIX__')
  for (const patch of patches) {
    if ((patch.file ?? '/index.html') !== '/index.html') continue
    const alternatives = [...new Set([patch.before, ...(patch.alternatives ?? [])])]
    const count = alternatives.reduce((sum, before) => sum + working.split(before).length - 1, 0)
    if (count !== patch.expectedCount) throw Error('VUE_PRECOMPILE_PATCH_COUNT ' + count)
    for (const before of alternatives) working = working.split(before).join(patch.after)
  }
  const binding = {
    version: '2.6.11',
    runtimeSha256: sha(
      await readFile(
        appRoot + '/content/reconstruction-dependencies/vue-2.6.11/vue.runtime.min.js',
      ),
    ),
    compilerSha256: sha(
      await readFile(appRoot + '/scripts/vendor/vue-template-compiler-2.6.11.cjs'),
    ),
    managedScriptUrls,
  }
  const assets = await readVue2StaticRuntime(appRoot, binding)
  const compiled = compileVue2StaticTemplates(working, '__MOTION_RUNTIME_PREFIX__', binding)
  if (!compiled.observations.length) throw Error('VUE_NO_COMPILED_TEMPLATE_OBSERVATION')
  return {
    patch: {
      file: '/index.html',
      before: working,
      alternatives: [working],
      after: compiled.html,
      expectedCount: 1,
    },
    provenance: {
      sourceVersion,
      runtimeVersion: binding.version,
      runtimeSha256: binding.runtimeSha256,
      compilerSha256: binding.compilerSha256,
      compilerStrategy: 'offline-static-render-functions-without-runtime-eval',
      transformer: 'scripts/repair-vue2-static-visuals-frozen-v1.mjs',
      transformerSha256: sha(
        (
          await readFile(appRoot + '/scripts/repair-vue2-static-visuals-frozen-v1.mjs', 'utf8')
        ).replaceAll('\r\n', '\n'),
      ),
      hashFormat: 'utf8-lf',
      observations: compiled.observations,
      upstreamRuntimeBytesUnmodified: true,
    },
    assets,
  }
}
