<script setup lang="ts">
  import { useReader } from '~/features/light-novel-reader/context'

  defineOptions({ name: 'LightNovelReaderStageJoin' })

  const { shelf, resume, end } = useReader()
  const { offer } = shelf.join
  const { statusPrivate, pending } = shelf.rate
</script>

<template>
  <Transition
    enter-active-class="hn-transition ease-(--hn-ease-enter)"
    leave-active-class="hn-transition ease-(--hn-ease-exit)"
    enter-from-class="translate-y-2 opacity-0"
    leave-to-class="translate-y-2 opacity-0"
  >
    <ShelfJoinCard
      v-if="offer && !resume.offer.value && !end.open.value"
      kind="novel"
      :shelf="shelf.shelf"
      :join="shelf.join"
      :hidden="statusPrivate"
      :saving="pending"
      :ongoing="shelf.ongoing"
      class="absolute inset-x-3 bottom-6 z-20 mx-auto max-w-md"
      @hide="value => shelf.rate.setPrivacy(value).catch(() => {})"
    />
  </Transition>
</template>
