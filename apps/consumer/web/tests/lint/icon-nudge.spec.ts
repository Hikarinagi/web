// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { ESLint } from 'eslint'
import { beforeAll, describe, expect, it } from 'vitest'

const eslint = new ESLint({ cwd: fileURLToPath(new URL('../..', import.meta.url)) })

async function reports(code: string, filePath = 'app/components/Example.vue') {
  const [result] = await eslint.lintText(code, { filePath })
  const fatal = result!.messages.find(message => message.fatal)
  if (fatal) throw new Error(fatal.message)
  return result!.messages
    .filter(message => message.ruleId === 'hikari-ui/no-icon-nudge')
    .map(message => message.line)
}

const component = (template: string, script = '') =>
  `<script setup lang="ts">\n${script}\n</script>\n\n<template>\n${template}\n</template>\n`

describe('hikari-ui/no-icon-nudge', () => {
  beforeAll(async () => {
    await eslint.lintText(component(''), { filePath: 'app/components/Example.vue' })
    await eslint.lintText('export {}\n', { filePath: 'app/utils/example.ts' })
  }, 30_000)

  it('fails on an icon size and a small vertical nudge in one static class', async () => {
    expect(
      await reports(
        component(
          [
            '  <Lock class="mt-0.5 size-3.5 shrink-0" />',
            '  <Lock class="-mt-px size-4" />',
            '  <Lock class="size-4 translate-y-px" />',
            '  <Lock class="relative top-px size-4" />',
            '  <Lock class="mb-0.5 h-4 w-4" />',
            '  <Lock class="size-4 md:-translate-y-0.5" />',
          ].join('\n'),
        ),
      ),
    ).toEqual([6, 7, 8, 9, 10, 11])
  })

  it('reads a class list split across lines and merged with :class', async () => {
    expect(
      await reports(
        component(
          [
            '  <Lock',
            '    class="size-3.5 shrink-0',
            '      text-faint mt-0.5"',
            '  />',
            '  <Lock class="size-3.5" :class="open ? \'mt-0.5\' : undefined" />',
            '  <Lock :class="cn(\'mt-0.5 size-3.5 shrink-0\', tone)" />',
            "  <Lock :class=\"['size-4', { '-mt-px': open }]\" />",
          ].join('\n'),
          "import { cn } from '~/utils/cn'\nconst open = true\nconst tone = ''",
        ),
      ),
    ).toEqual([8, 12, 13, 14])
  })

  it('fails on cn arguments in script', async () => {
    expect(
      await reports(
        [
          "import { cn } from '~/utils/cn'",
          "export const icon = (open: boolean) => cn('size-4 shrink-0', open && 'translate-y-px')",
        ].join('\n'),
        'app/features/example.ts',
      ),
    ).toEqual([2])
  })

  it('leaves structural alignment, positioned badges and spacing alone', async () => {
    expect(
      await reports(
        component(
          [
            '  <Center class="h-(--text-sm--line-height) shrink-0"><Lock class="size-3.5" /></Center>',
            '  <Lock class="absolute top-1 right-1 size-5" />',
            '  <Lock class="mt-4 size-8" />',
            '  <Text class="mt-0.5 line-clamp-2 h-8 leading-4" />',
            '  <Lock class="size-4 shrink-0" />',
          ].join('\n'),
        ),
      ),
    ).toEqual([])
  })
})
