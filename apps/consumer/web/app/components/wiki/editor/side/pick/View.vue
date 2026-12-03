<script setup lang="ts">
  import type { EditorPick } from '~/features/wiki/editor/route'

  defineOptions({ name: 'WikiEditorSidePickView' })

  defineProps<{ pick: EditorPick }>()
</script>

<template>
  <WikiEditorSidePickPerson v-if="pick.kind === 'person'" :key="pick.value" :value="pick.value" />
  <WikiEditorSidePickCharacter
    v-else
    :key="pick.kind === 'character' ? pick.appearance : 'cast'"
    :appearance="pick.kind === 'character' ? pick.appearance : null"
  />
</template>
