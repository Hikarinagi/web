import type { DevelopersApiIndexPageData } from '~~/server/api/pages/developers/api/[version]/index.get'
import {
  CURRENT_VERSION,
  isReferenceVersion,
  referencePath,
  type ReferenceVersion,
} from './versions'

export function useReferenceNav() {
  const route = useRoute()
  const { locale } = useLocaleText()
  const version = useState<ReferenceVersion>('developer-reference-version', () => CURRENT_VERSION)

  watch(
    () => route.params.version,
    value => {
      if (isReferenceVersion(value)) version.value = value
    },
    { immediate: true },
  )

  const nav = useHikariApiData<DevelopersApiIndexPageData>(
    () => `/api/pages/developers/api/${version.value}`,
    { query: { locale } },
  )
  const last = shallowRef<DevelopersApiIndexPageData>()
  watch(nav.data, next => {
    if (next) last.value = next
  })
  const groups = computed(() => (nav.data.value ?? last.value)?.groups ?? [])

  function change(next: ReferenceVersion) {
    if (!isReferenceVersion(route.params.version)) {
      version.value = next
      return
    }
    const current = groups.value
      .flatMap(group => group.operations)
      .find(operation => operation.id === route.params.id)
    void navigateTo(referencePath(next, current?.counterparts[0]))
  }

  return { version, groups, change, nav }
}
