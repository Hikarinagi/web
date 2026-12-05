import type { InjectionKey } from 'vue'
import type { BrowseChip, BrowseFilterRecall } from '~/features/browse/filter'
import { rangeText, tagConditionLabel } from '~/features/browse/labels'
import { tagConditions, withoutCondition } from '~/features/browse/tag-groups'
import { yearRanges } from '~/features/browse/years'
import { publicationStatusLabel } from '~/features/entry/status'
import type { LightNovelBrowseState } from './explore'

export function useBrowseFilter(
  state: () => LightNovelBrowseState,
  update: (next: Partial<LightNovelBrowseState>) => void,
) {
  const labels = reactive(new Map<string, string>())

  function remember(kind: string, entities: { id: number; name: string }[]) {
    for (const entity of entities) labels.set(`${kind}:${entity.id}`, entity.name)
  }

  function entityLabel(kind: string, id: number): string {
    return labels.get(`${kind}:${id}`) ?? `#${id}`
  }

  const more = computed(() => (state().publication_status ? 1 : 0) + (state().bunko_id ? 1 : 0))

  const chips = computed<BrowseChip[]>(() => {
    const s = state()
    const out: BrowseChip[] = tagConditions(s.tag_groups).map(condition => ({
      key: condition.key,
      label: tagConditionLabel(condition, id => entityLabel('tag', id)),
      tag: true,
      remove: () => update({ tag_groups: withoutCondition(s.tag_groups, condition) }),
    }))
    for (const range of yearRanges(s.years)) {
      out.push({
        key: `year:${range.from}`,
        label: rangeText(range),
        remove: () =>
          update({ years: s.years.filter(year => year < range.from || year > range.to) }),
      })
    }
    if (s.readable)
      out.push({
        key: 'readable',
        label: translate('lightNovel.browse.readable'),
        remove: () => update({ readable: false }),
      })
    if (s.publication_status)
      out.push({
        key: 'status',
        label: publicationStatusLabel(s.publication_status) ?? s.publication_status,
        remove: () => update({ publication_status: undefined }),
      })
    if (s.bunko_id) {
      const id = s.bunko_id
      out.push({
        key: `bunko:${id}`,
        label: entityLabel('bunko', id),
        remove: () => update({ bunko_id: undefined }),
      })
    }
    return out
  })

  function clearMore() {
    update({ publication_status: undefined, bunko_id: undefined })
  }

  function clear() {
    update({
      publication_status: undefined,
      bunko_id: undefined,
      readable: false,
      years: [],
      tag_groups: [],
    })
  }

  return {
    remember,
    entityLabel,
    chips,
    count: computed(() => chips.value.length),
    more,
    clearMore,
    clear,
  }
}

export type BrowseFilter = ReturnType<typeof useBrowseFilter> & BrowseFilterRecall
export const BROWSE_FILTER_KEY: InjectionKey<BrowseFilter> = Symbol('light-novel-browse-filter')
