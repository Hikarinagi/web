import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'

const h3 = dirname(dirname(createRequire(fileURLToPath(import.meta.resolve('nuxt'))).resolve('h3')))

export default defineConfig({
  plugins: [
    vue(),
    AutoImport({
      imports: [
        'vue',
        '@vueuse/core',
        {
          '~/utils/i18n': [
            'translate',
            'tryTranslate',
            'issueMessage',
            'formatList',
            'currentLocale',
            'codeText',
            'codeOptions',
          ],
        },
        { '~/composables/useLocaleText': ['useLocaleText'] },
      ],
      dts: false,
    }),
    {
      name: 'nuxt-env-flags',
      transform: (code, id) => {
        if (!code.includes('import.meta.client') && !code.includes('import.meta.server')) return
        const server = id.endsWith('?server')
        return code
          .replaceAll('import.meta.client', String(!server))
          .replaceAll('import.meta.server', String(server))
      },
    },
  ],
  resolve: {
    alias: {
      h3,
      '#components': fileURLToPath(new URL('./tests/stubs/components.ts', import.meta.url)),
      '#imports': fileURLToPath(new URL('./tests/stubs/imports.ts', import.meta.url)),
      '@unhead/schema-org/vue': fileURLToPath(
        new URL('./tests/stubs/schema-org.ts', import.meta.url),
      ),
      '#shared': fileURLToPath(new URL('./shared', import.meta.url)),
      '~': fileURLToPath(new URL('./app', import.meta.url)),
      '~~': fileURLToPath(new URL('.', import.meta.url)),
    },
  },
  test: {
    environment: 'happy-dom',
    include: ['tests/**/*.spec.ts'],
    setupFiles: ['tests/stubs/i18n.ts'],
    globals: true,
  },
})
