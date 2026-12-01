<script setup lang="ts">
  import { Button, Inline, Link, Stack, Text } from '@hina-ui/vue'
  import { NuxtLink } from '#components'

  defineOptions({ name: 'WikiWorkCastNotes' })

  const props = defineProps<{ appearance: number; twins: number[] }>()
  const cast = useCastEntry(() => props.appearance)
  const { t } = useLocaleText()
</script>

<template>
  <Stack gap="xs">
    <WikiFieldBefore
      v-if="cast.touched('NAME') && cast.field('NAME')"
      :view="cast.view('NAME')"
      :definition="cast.field('NAME')!"
    />
    <Text v-if="cast.others.value" size="xs" tone="muted">
      {{ t('wiki.compose.otherNames', { count: cast.others.value }) }}
    </Text>
    <Inline v-if="cast.linked.value" gap="sm" align="baseline">
      <Text size="xs" tone="accent" lang="ja">
        {{
          cast.linked.value.target.id < 0
            ? t('wiki.compose.detachedNote')
            : t('wiki.compose.linkedNote', { name: cast.linked.value.target.label })
        }}
      </Text>
      <Button v-if="cast.linked.value.changed" size="sm" variant="link" @click="cast.unlink()">
        {{ t('wiki.compose.unlink') }}
      </Button>
    </Inline>
    <WikiFieldIssues :entry="appearance" />
    <Inline v-if="twins.length && cast.name.value" gap="sm" align="baseline">
      <Text size="xs" tone="warning">
        {{ t('wiki.compose.twins', { count: twins.length }) }}
      </Text>
      <Link
        v-if="appearance > 0 && twins[0]! > 0"
        :as="NuxtLink"
        :to="`/entries/${appearance}/merge/${twins[0]}`"
        class="text-xs"
      >
        {{ t('wiki.compose.merge') }}
      </Link>
    </Inline>
  </Stack>
</template>
