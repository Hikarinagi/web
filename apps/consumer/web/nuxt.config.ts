import { createRequire } from 'node:module'
import tailwindcss from '@tailwindcss/vite'
import { readerProtection } from './build/reader-protection'

const requirePkg = createRequire(import.meta.url)
const ritoVersion = {
  core: (requirePkg('@ritojs/core/package.json') as { version: string }).version,
  kit: (requirePkg('@ritojs/kit/package.json') as { version: string }).version,
}

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: [
    '@nuxtjs/i18n',
    '@nuxt/eslint',
    '@nuxt/fonts',
    '@nuxtjs/color-mode',
    '@pinia/nuxt',
    '@nuxt/image',
    '@nuxt/icon',
    'motion-v/nuxt',
    '@vueuse/nuxt',
    '@nuxtjs/sitemap',
    '@nuxtjs/robots',
    'nuxt-schema-org',
    '@nuxt/content',
    '@hikarinagi/apm-browser/nuxt',
  ],

  i18n: {
    strategy: 'no_prefix',
    defaultLocale: 'zh-CN',
    locales: [{ code: 'zh-CN', language: 'zh-CN', file: 'zh-CN/index.ts' }],
    detectBrowserLanguage: false,
    autoDeclare: false,
    vueI18n: './i18n.config.ts',
  },

  site: { url: 'https://www.hikarinagi.org', name: 'Hikarinagi' },

  schemaOrg: {
    identity: {
      type: 'Organization',
      name: 'Hikarinagi',
      sameAs: ['https://t.me/hikari_nagi', 'https://github.com/Hikarinagi'],
    },
  },

  sitemap: {
    defaultSitemapsChunkSize: 50000,
    sitemaps: {
      galgames: { sources: ['/api/__sitemap__/galgames'], chunks: true },
      'galgame-downloads': { sources: ['/api/__sitemap__/galgame-downloads'], chunks: true },
      'light-novels': { sources: ['/api/__sitemap__/light-novels'], chunks: true },
      'light-novel-volumes': { sources: ['/api/__sitemap__/light-novel-volumes'], chunks: true },
      mangas: { sources: ['/api/__sitemap__/mangas'], chunks: true },
      posts: { sources: ['/api/__sitemap__/posts'], chunks: true },
      articles: { sources: ['/api/__sitemap__/articles'], chunks: true },
      characters: { sources: ['/api/__sitemap__/characters'], chunks: true },
      people: { sources: ['/api/__sitemap__/people'], chunks: true },
      producers: { sources: ['/api/__sitemap__/producers'], chunks: true },
      topics: { sources: ['/api/__sitemap__/topics'], chunks: true },
      sections: { sources: ['/api/__sitemap__/sections'], chunks: true },
      pages: { urls: ['/', '/galgames', '/light-novels', '/mangas'] },
    },
  },

  robots: {
    disallow: [
      '/auth',
      '/health',
      '/login',
      '/register',
      '/promotions',
      '/create',
      '/challenge',
      '/nagi',
      '/api/',
      '/*/*/revisions',
      '/*/browse?*sort=',
      '/*/browse?*years=',
      '/*/browse?*periods=',
      '/*/browse?*from=',
      '/*/browse?*to=',
      '/*/browse?*decade=',
      '/*/browse?*platforms=',
      '/*/browse?*lang=',
      '/*/browse?*producers=',
      '/*/browse?*staff=',
      '/*/browse?*staff_role=',
      '/*/browse?*dev=',
      '/*/browse?*status=',
      '/*/browse?*readable=',
      '/*/browse?*bunko_id=',
      '/*/browse?*region=',
      '/*/browse?*audience=',
      '/*/browse?*magazine_id=',
      '/*/browse?*tag=',
      '/*/browse?*tag_groups=',
      '/*/browse?*genre=',
      '/*/browse?*search=',
    ],
    allow: ['/api/v3/*/recommendations'],
  },

  routeRules: {
    '/setting/decoration': { redirect: { to: '/me/decoration', statusCode: 301 } },
    '/setting/items': { redirect: { to: '/me/items', statusCode: 301 } },
    '/create/contributions/**': {
      redirect: { to: '/create/wiki/changes?f=mine', statusCode: 301 },
    },
  },

  nitro: {
    externals: {
      inline: ['valibot'],
    },
  },

  icon: {
    serverBundle: {
      collections: ['simple-icons'],
    },
  },

  css: ['@bprogress/core/css', '~/assets/css/main.css'],

  imports: {
    dirs: ['~/features/**/composables/*', '~/labels/*'],
    imports: [
      {
        from: '~/utils/api/hikari-request',
        name: 'hikariRequest',
      },
    ],
  },

  content: {
    renderer: { anchorLinks: false },
  },

  components: [
    {
      path: '~/components/content',
      pathPrefix: false,
      global: true,
      pattern: '*.vue',
    },
    {
      path: '~/components/ui',
      pathPrefix: false,
      pattern: '*.vue',
    },
    {
      path: '~/components',
      pattern: '**/*.vue',
      ignore: ['ui/**', 'content/**', 'hikari-editor/legacy/**'],
    },
  ],

  typescript: {
    tsConfig: {
      exclude: ['../app/components/hikari-editor/legacy/**'],
    },
  },

  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: ['@hikarinagi/shared'],
      exclude: ['@ritojs/core', '@ritojs/kit'],
    },
  },

  hooks: {
    'vite:extendConfig'(config, { isClient }) {
      if (isClient) config.plugins?.push(readerProtection())
    },
  },

  fonts: {
    families: [
      {
        name: 'Noto Sans SC',
        provider: 'google',
        weights: [400, 500, 600, 700],
        styles: ['normal'],
        global: true,
      },
      {
        name: 'Noto Serif SC',
        provider: 'google',
        weights: [700],
        styles: ['normal'],
        global: true,
      },
      {
        name: 'Ma Shan Zheng',
        provider: 'google',
        weights: [400],
        styles: ['normal'],
      },
      {
        name: 'JetBrains Mono',
        provider: 'google',
        weights: [400, 600, 800],
        styles: ['normal'],
      },
    ],
  },

  runtimeConfig: {
    apiBase: 'http://localhost:5003/api/v3',
    site: { indexable: true },
    oidc: {
      issuer: 'http://localhost:5010/oidc',
      clientId: 'consumer-web',
      redirectUri: 'http://localhost:3628/auth/callback',
      scopes: 'openid profile email offline_access',
    },
    risk: {
      capUrl: '',
      capSiteKey: '',
      deviceSecret: '',
      deviceCookie: 'hk_device',
      deviceCookieDomain: '',
    },
    public: {
      apiBase: '/api/v3',
      siteUrl: '',
      openApiBase: 'https://api.hikarinagi.org',
      wsBase: '',
      cdnHost: '',
      imageProcessorHost: '',
      ogServiceUrl: '',
      appVersion: process.env.APP_VERSION || 'dev',
      buildTime: process.env.BUILD_TIME || '',
      ritoVersion,
      apm: { endpoint: '/nagi' },
    },
  },

  colorMode: {
    preference: 'system',
    fallback: 'light',
    classPrefix: '',
    classSuffix: '',
    storage: 'cookie',
    storageKey: 'hikari-color-mode',
  },

  image: {
    provider: 'none',
  },
})
