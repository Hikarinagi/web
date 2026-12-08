// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'
import { beforeAll, describe, expect, it } from 'vitest'

const eslint = new ESLint({ cwd: fileURLToPath(new URL('../..', import.meta.url)) })

async function reports(code: string, filePath: string) {
  const [result] = await eslint.lintText(code, { filePath })
  const fatal = result!.messages.find(message => message.fatal)
  if (fatal) throw new Error(fatal.message)
  return result!.messages
    .filter(message => message.ruleId === 'hikari-i18n/no-middle-dot')
    .map(message => message.line)
}

const component = (template: string, script = '') =>
  `<script setup lang="ts">\n${script}\n</script>\n\n<template>\n${template}\n</template>\n`

describe('hikari-i18n/no-middle-dot', () => {
  beforeAll(async () => {
    await eslint.lintText(component(''), { filePath: 'app/components/Example.vue' })
    await eslint.lintText('export {}\n', { filePath: 'app/utils/example.ts' })
  }, 30_000)

  it('fails on a middle dot in a language pack string', async () => {
    expect(
      await reports(
        "export default {\n  meta: '{date} · {views} 阅读',\n}\n",
        'i18n/locales/zh-CN/example.ts',
      ),
    ).toEqual([2])
  })

  it('fails on a middle dot that joins items in script', async () => {
    expect(
      await reports(
        [
          "export const joined = (parts: string[]) => parts.join(' · ')",
          'export const line = (a: string, b: string) => `${a} · ${b}`',
          "export const swapped = (text: string) => text.replace('、', ' · ')",
          "export const last = (label: string) => label.split(' · ').pop()",
        ].join('\n'),
        'app/features/example.ts',
      ),
    ).toEqual([1, 2, 3, 4])
  })

  it('fails on a middle dot in template text, attributes and template expressions', async () => {
    expect(
      await reports(
        component(
          [
            '  <span>{{ a }} · {{ b }}</span>',
            '  <span>·</span>',
            '  <Panel title="正在玩 · 正在读" />',
            "  <span>{{ a ? '的评分 · 评分' : '评分' }}</span>",
          ].join('\n'),
          "const a = ''\nconst b = ''",
        ),
        'app/components/Example.vue',
      ),
    ).toEqual([7, 8, 9, 10])
  })

  it('leaves the katakana middle dot of Japanese names alone', async () => {
    expect(
      await reports(
        component('  <span>鳳・ミナト</span>', "const name = '鳳・ミナト'"),
        'app/components/Example.vue',
      ),
    ).toEqual([])
  })

  it('leaves patterns that read data alone', async () => {
    expect(
      await reports(
        [
          "export const joint = (name: string) => name.includes('·')",
          'export const names = (text: string) => text.split(/[·・]/)',
          "export const pattern = new RegExp('[·・]')",
          "export const bare = (name: string) => name.replace('·', '')",
        ].join('\n'),
        'app/features/example.ts',
      ),
    ).toEqual([])
  })
})
