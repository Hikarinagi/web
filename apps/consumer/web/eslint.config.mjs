// @ts-check
import {
  noCjkLiterals,
  noMiddleDots,
  noNotificationTemplates,
  noRawI18n,
} from '@hikarinagi/config/eslint/i18n'
import { noIconNudges } from '@hikarinagi/config/eslint/ui'
import withNuxt from './.nuxt/eslint.config.mjs'
import baseline from './i18n-baseline.json' with { type: 'json' }
import thirdParty from './i18n-third-party.json' with { type: 'json' }
import nativeShrinkOnlyBaseline from './native-baseline.json' with { type: 'json' }
import nativeExceptions from './native-exceptions.json' with { type: 'json' }

const LOCALE_MESSAGE = {
  element: ['i18n-t', 'I18nT', 'Translation'],
  message: '句子里要嵌组件时用 <LocaleMessage>，它的 keypath 受键名类型约束。',
}

const NATIVE_ELEMENTS = {
  element: [
    'div',
    'span',
    'p',
    'a',
    'button',
    'img',
    'ul',
    'ol',
    'li',
    'table',
    'thead',
    'tbody',
    'tfoot',
    'tr',
    'td',
    'th',
    'pre',
    'nav',
    'section',
    'header',
    'footer',
    'aside',
    'main',
    'article',
    'input',
    'textarea',
    'select',
    'option',
    'label',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'hr',
    'form',
    'code',
    'strong',
    'em',
    'small',
    'figure',
    'figcaption',
    'dl',
    'dt',
    'dd',
    'blockquote',
  ],
  message:
    '不写原生标签：布局用 Stack、Inline、Flex、Grid，文字用 Text、Heading、Link，控件、表格、图片用 hina 对应的组件（Button、Input、DataTable、Image 等）。hina 缺少的能力报给 hina 补上；native-exceptions.json 与只减不增的 native-baseline.json 都不再加文件。',
}

const LOCALE_MESSAGE_FILE = 'app/components/locale/Message.vue'
const NATIVE_FILES = [...nativeExceptions, ...nativeShrinkOnlyBaseline].map(({ file }) => file)

export default withNuxt(
  {
    rules: {
      'vue/html-self-closing': 'off',
      'vue/first-attribute-linebreak': 'off',
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
  noCjkLiterals({
    files: ['app/**/*.{ts,vue}', 'server/**/*.ts', 'shared/**/*.ts'],
    ignores: baseline,
    thirdParty,
    root: import.meta.dirname,
  }),
  noMiddleDots({
    files: ['app/**/*.{ts,vue}', 'i18n/**/*.ts', 'server/**/*.ts', 'shared/**/*.ts'],
  }),
  noNotificationTemplates({ files: ['app/**/*.{ts,vue}', 'server/**/*.ts', 'shared/**/*.ts'] }),
  noIconNudges({ files: ['app/**/*.{ts,vue}'] }),
  noRawI18n({
    files: ['app/**/*.{ts,vue}'],
    ignores: [
      'app/composables/useLocaleText.ts',
      'app/composables/useLocaleRoot.ts',
      'app/utils/i18n.ts',
    ],
    hint: '请用 useLocaleText()（组件内）或 translate()（组件外）按强类型键名取文案。',
  }),
  {
    files: ['app/**/*.{ts,vue}'],
    ignores: [LOCALE_MESSAGE_FILE],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'vue-i18n',
              importNames: ['Translation', 'I18nT'],
              message: LOCALE_MESSAGE.message,
            },
          ],
        },
      ],
      'vue/no-restricted-html-elements': ['error', LOCALE_MESSAGE],
    },
  },
  {
    files: ['app/**/*.vue'],
    ignores: [LOCALE_MESSAGE_FILE, ...NATIVE_FILES],
    rules: {
      'vue/no-restricted-html-elements': ['error', LOCALE_MESSAGE, NATIVE_ELEMENTS],
    },
  },
  {
    files: [LOCALE_MESSAGE_FILE],
    rules: {
      'vue/no-restricted-html-elements': ['error', NATIVE_ELEMENTS],
    },
  },
)
