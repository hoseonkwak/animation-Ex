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
      'scripts/prepare-authored-reconstructions.mjs',
      'scripts/reconstruction-activity.mjs',
      'scripts/summarize-reconstructed-preview.mjs',
    ],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
  },
  prettier,
)
