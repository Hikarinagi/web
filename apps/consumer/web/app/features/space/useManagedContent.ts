import { breakpointsTailwind, useBreakpoints } from '@vueuse/core'
import type { ApiQuery } from '@hikarinagi/api-contract/v3'
import type { PaginatorPageInput } from '~/components/ui/paginator/types'
import { usePostComposerDialog } from '~/components/feed/composer/composables/usePostComposerDialog'
import { usePostOwnerActions } from '~/features/post/usePostOwnerActions'
import { useArticleOwnerActions } from '~/features/article/useArticleOwnerActions'
import {
  MANAGED_CONTENT_PAGE_SIZE,
  type ManagedContentItem,
  type ManagedContentPage,
  type ManagedStatusFilterKey,
} from './space'

type ManagedContentQuery = ApiQuery<'/api/v3/user/me/contents', 'get'>
type ManagedType = 'post' | 'article'

export function useManagedContent(initial: ManagedContentPage, type: ManagedType) {
  const router = useRouter()
  const { confirm } = useHikariConfirm()
  const composerDialog = usePostComposerDialog()
  const postActions = usePostOwnerActions()
  const articleActions = useArticleOwnerActions()
  const isDesktop = useBreakpoints(breakpointsTailwind).greaterOrEqual('md')
  const list = ref<ManagedContentPage>(initial)
  const status = ref<ManagedStatusFilterKey>('all')
  const search = ref('')
  const updatedRange = ref<{ start: string | null; end: string | null } | null>(null)
  const page = ref(initial.meta.page)
  const pending = ref(false)
  let requestSeq = 0

  const hasFilters = computed(
    () => status.value !== 'all' || search.value.trim().length > 0 || !!updatedRange.value?.start,
  )

  const query = computed<ManagedContentQuery>(() => {
    const from = updatedRange.value?.start ? new Date(`${updatedRange.value.start}T00:00:00`) : null
    const end = updatedRange.value?.end ? new Date(`${updatedRange.value.end}T23:59:59.999`) : null

    return {
      type,
      page: page.value,
      page_size: MANAGED_CONTENT_PAGE_SIZE,
      ...(status.value !== 'all' ? { status: status.value } : {}),
      ...(search.value.trim() ? { search: search.value.trim() } : {}),
      ...(from ? { updated_from: from.toISOString() } : {}),
      ...(end ? { updated_to: end.toISOString() } : {}),
    }
  })

  async function load(ready?: Promise<void>) {
    const seq = ++requestSeq
    pending.value = true
    try {
      const next = await hikariRequest('/api/v3/user/me/contents', { query: query.value })
      await ready
      if (seq === requestSeq) list.value = next
    } finally {
      if (seq === requestSeq) pending.value = false
    }
  }

  function reset() {
    status.value = 'all'
    search.value = ''
    updatedRange.value = null
    page.value = 1
  }

  function loadPage(input: PaginatorPageInput) {
    const nextPage = typeof input === 'number' ? input : input.page
    page.value = nextPage
    void load(typeof input === 'number' ? undefined : input.ready)
  }

  function create() {
    if (type === 'article') void router.push('/articles/new')
    else if (isDesktop.value) composerDialog.show()
    else void router.push('/posts/new')
  }

  function edit(item: ManagedContentItem) {
    if (item.content_type === 'post') postActions.edit(item.id)
    else articleActions.edit(item.id, item.status)
  }

  function remove(item: ManagedContentItem) {
    confirm({
      title: translate('common.delete'),
      description: translate('space.manage.deleteDescription', {
        title: item.title || translate('common.untitled'),
      }),
      confirmText: translate('common.delete'),
      cancelText: translate('common.cancel'),
      tone: 'danger',
      onConfirm: async () => {
        try {
          if (item.content_type === 'post') {
            await hikariRequest('/api/v3/posts/{id}', { method: 'delete', path: { id: item.id } })
          } else {
            await hikariRequest('/api/v3/articles/{id}', {
              method: 'delete',
              path: { id: item.id },
            })
          }
          if (list.value.items.length === 1 && page.value > 1) page.value -= 1
          await load()
        } catch {
          return
        }
      },
    })
  }

  const debouncedLoad = useDebounceFn(() => {
    page.value = 1
    void load()
  }, 300)

  watch(
    [status, updatedRange],
    () => {
      page.value = 1
      void load()
    },
    { deep: true },
  )
  watch(search, () => debouncedLoad())
  watch(composerDialog.open, (open, was) => {
    if (was && !open) void load()
  })

  return {
    list,
    status,
    search,
    updatedRange,
    hasFilters,
    pending,
    create,
    edit,
    remove,
    reset,
    loadPage,
  }
}
