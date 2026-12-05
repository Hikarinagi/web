import type { InjectionKey, Ref } from 'vue'
import type { DevelopersGuidePageData } from '~~/server/api/pages/developers/guide.get'
import type { MessageKey } from '~~/i18n/keys'

export const GUIDE_DATA_KEY: InjectionKey<Ref<DevelopersGuidePageData | undefined>> =
  Symbol('developer-guide-data')

const SNIPPET_TEXT: Record<string, MessageKey> = {
  saveVerifier: 'developer.guide.saveVerifier',
  scopeMissing: 'developer.guide.scopeMissing',
}

function fillText(text: string): string {
  return text.replace(/\{\{(\w+)\}\}/g, (match, name: string) => {
    const key = SNIPPET_TEXT[name]
    return key ? translate(key) : match
  })
}

function fillSnippets(data: DevelopersGuidePageData): DevelopersGuidePageData {
  const snippets = Object.fromEntries(
    Object.entries(data.snippets).map(([name, snippet]) => [
      name,
      { code: fillText(snippet.code), html: fillText(snippet.html) },
    ]),
  ) as DevelopersGuidePageData['snippets']
  return { ...data, snippets }
}

export function provideGuideData(data: Ref<DevelopersGuidePageData | undefined>) {
  provide(
    GUIDE_DATA_KEY,
    computed(() => (data.value ? fillSnippets(data.value) : undefined)),
  )
}

export function useGuideData() {
  return inject(GUIDE_DATA_KEY, ref())
}
