import eslint from '@eslint/js'
import prettier from 'eslint-config-prettier'
import vue from 'eslint-plugin-vue'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      '.wrangler/**',
      'public/runtime/**',
      'scripts/vendor/**',
      'content/reconstruction-dependencies/**',
      '*.config.js',
      '*.config.d.ts',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  ...vue.configs['flat/recommended'],
  {
    files: ['src/**/*.{ts,vue}', 'content/reconstructions/**/*.js'],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        parser: tseslint.parser,
      },
    },
  },
  {
    files: ['ingestion/**/*.ts', 'tests/ingestion/**/*.ts'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['server/**/*.ts'],
    languageOptions: {
      globals: globals.worker,
    },
  },
  {
    files: ['*.config.{js,ts}'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['tests/e2e/**/*.mjs'],
    languageOptions: {
      globals: {
        ...globals.node,
        fetch: 'readonly',
      },
    },
  },
  {
    files: [
      'scripts/self-hosted-pilot.mjs',
      'scripts/raw-pilot.mjs',
      'scripts/prepare-internal-preview.mjs',
      'scripts/verify-internal-preview.mjs',
      'scripts/self-hosted-paths.mjs',
      'scripts/self-hosted-catalog.mjs',
      'scripts/legacy-preview.mjs',
      'scripts/acquire-legacy-previews.mjs',
      'scripts/prepare-legacy-dependencies.mjs',
      'scripts/capture-public-editor.mjs',
      'scripts/audit-self-hosted-acquisition.mjs',
      'scripts/atomic-json.mjs',
      'scripts/import-public-editor.mjs',
      'scripts/public-editor-build.mjs',
      'scripts/summarize-self-hosted-catalog.mjs',
      'scripts/discover-preview-resources.mjs',
      'scripts/snapshot-assets.mjs',
      'scripts/preview-media.mjs',
      'scripts/capture-font-vendors.mjs',
      'scripts/repeat-internal-preview.mjs',
      'scripts/reconstruction-images.mjs',
      'scripts/deployable-assets.mjs',
      'scripts/existing-controls-repairs.mjs',
      'scripts/native-mocean-controls.mjs',
      'scripts/native-bird-controls.mjs',
      'scripts/native-terminal-controls.mjs',
      'scripts/gsap-standard-vendor.mjs',
      'scripts/repair-existing-visuals.mjs',
      'scripts/repair-existing-visuals-frozen-v1.mjs',
      'scripts/gsap-local-styles.mjs',
      'scripts/repair-vue2-static-visuals.mjs',
      'scripts/job-dashboard-controls.mjs',
      'scripts/modern-css-controls.mjs',
      'scripts/manual-focus-controls.mjs',
      'scripts/responsive-draggable-controls.mjs',
      'scripts/native-tab-controls.mjs',
      'scripts/existing-controls-small-repairs.mjs',
      'scripts/verify-existing-visuals.mjs',
      'scripts/authored-feature-proof.mjs',
      'scripts/adopt-authored-proofs.mjs',
      'scripts/reconstruction-layout.mjs',
      'scripts/verify-parallel-visuals.mjs',
      'scripts/parallel-controls-preview.mjs',
      'scripts/verify-parallel-controls.mjs',
      'scripts/verify-parallel-controls-extra.mjs',
      'scripts/reconstruction-code-repairs.mjs',
      'scripts/prepare-authored-reconstructions.mjs',
      'scripts/reconstruction-activity.mjs',
      'scripts/summarize-reconstructed-preview.mjs',
    ],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
    rules: { 'no-redeclare': ['error', { builtinGlobals: false }] },
  },
  {
    files: ['content/reconstructions/bulk-01m7a56w1x6vb913qdqh1pmnn6/main.js'],
    rules: { '@typescript-eslint/no-unused-vars': ['error', { varsIgnorePattern: '^start$' }] },
  },
  prettier,
)
