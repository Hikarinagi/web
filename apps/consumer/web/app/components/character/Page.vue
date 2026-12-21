<script setup lang="ts">
  import { Stack } from '@hina-ui/vue'
  import type { CharacterPageData } from '~~/server/api/pages/characters/[id].get'
  import { appearancesOf, characterPath, isDefaultWork } from '~/features/character/appearances'
  import { useCast } from '~/features/character/useCast'

  defineOptions({ name: 'CharacterPage' })
  const props = defineProps<{ data: CharacterPageData }>()
  const router = useRouter()

  const list = computed(() => appearancesOf(props.data))
  const selected = ref(props.data.selected ?? '')
  const work = computed(() => list.value.find(item => item.key === selected.value) ?? null)
  const cast = useCast(props.data.cast, work)
  watch(
    selected,
    () =>
      void router.replace(
        characterPath(
          props.data.character.id,
          isDefaultWork(list.value, work.value?.key ?? null) ? null : work.value,
        ),
      ),
  )

  const external = computed(() => {
    const { vndb_id: vndb, bangumi_id: bangumi } = props.data.character
    return [
      ...(vndb ? [{ label: 'VNDB', href: `https://vndb.org/${vndb}` }] : []),
      ...(bangumi ? [{ label: 'Bangumi', href: `https://bgm.tv/character/${bangumi}` }] : []),
    ]
  })

  function show(key: string) {
    selected.value = key
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
</script>

<template>
  <Stack gap="none" class="min-h-screen bg-canvas">
    <CharacterStage
      v-model="selected"
      :character="data.character"
      :contributors="data.contributors"
      :appearances="list"
      :work="work"
      :cast="cast"
      :external="external"
    />
    <Stack gap="xl" class="mx-auto w-full max-w-(--entry-container) px-4 py-8 lg:px-6 lg:py-10">
      <CharacterRelations :character="data.character" :level="data.spoiler" />
      <CharacterAppearances
        v-if="list.length"
        :character="data.character"
        :appearances="list"
        :selected="selected"
        @show="show"
      />
      <EntryMeta
        :contributors="data.contributors"
        resource-type="character"
        :resource-id="data.character.id"
        :external="external"
        class="lg:hidden"
      />
    </Stack>
  </Stack>
</template>
