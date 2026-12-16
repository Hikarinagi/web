<script setup lang="ts">
  import {
    Card,
    Center,
    Grid,
    IconButton,
    Image,
    Inline,
    Popover,
    Ripple,
    Stack,
    Text,
  } from '@hina-ui/vue'
  import { Check, Shirt } from '@lucide/vue'
  import { getOutfits } from '~/features/mascot/config'
  import { cn } from '~/utils/cn'

  defineOptions({ name: 'MascotWardrobePopover' })

  defineProps<{
    suppressTooltips?: boolean
  }>()

  const open = defineModel<boolean>('open', { default: false })

  const store = useMascotStore()
  const { t } = useLocaleText()

  const outfitList = computed(() => getOutfits(store.character))
  const popoverSide = computed(() => (store.dockSide === 'left' ? 'right' : 'left'))

  function cardClass(active: boolean) {
    return cn(
      'group hn-state-layer relative flex hn-interactive flex-col overflow-hidden rounded-xl transition-all hn-press-lg',
      active
        ? 'border-accent bg-accent-soft/15 shadow-xs ring-1 ring-accent/45'
        : 'border-line bg-surface hover:border-line-strong',
    )
  }

  function stageClass(active: boolean) {
    return cn(
      'relative aspect-3/5 w-full overflow-hidden',
      active
        ? 'bg-linear-to-b from-accent-soft/75 via-inset/50 to-surface'
        : 'bg-linear-to-b from-inset via-subtle/75 to-surface',
    )
  }
</script>

<template>
  <Popover
    v-model:open="open"
    :padded="false"
    :side="popoverSide"
    align="end"
    :side-offset="8"
    class="w-60 overflow-hidden rounded-2xl border border-line bg-surface/95 shadow-lg backdrop-blur-md"
  >
    <IconButton
      :label="t('mascot.controls.outfits')"
      :tooltip="!suppressTooltips"
      :side="popoverSide"
      size="xs"
      variant="ghost"
      tone="neutral"
      pill
    >
      <Shirt aria-hidden="true" />
    </IconButton>

    <template #content>
      <Stack gap="none">
        <Inline gap="xs" align="center" class="border-b border-line/70 bg-subtle/45 px-3 py-2">
          <Center class="size-5 rounded-md bg-accent-soft text-accent-text">
            <Shirt class="size-3" aria-hidden="true" />
          </Center>
          <Text size="xs" weight="semibold">{{ t('mascot.controls.outfitsTitle') }}</Text>
        </Inline>

        <Grid :cols="2" gap="sm" class="p-2">
          <Card
            v-for="item in outfitList"
            :key="item.id"
            as="button"
            type="button"
            :padded="false"
            :aria-pressed="item.id === store.currentOutfit"
            :class="cardClass(item.id === store.currentOutfit)"
            @click="store.setOutfit(item.id)"
          >
            <Center :class="stageClass(item.id === store.currentOutfit)">
              <Image
                v-if="item.previewUrl"
                :src="item.previewUrl"
                :alt="t(item.labelKey)"
                fit="contain"
                :lazy="false"
                :skeleton="false"
                :draggable="false"
                class="size-full px-1 pt-1"
                image-class="object-bottom drop-shadow-xs transition-transform duration-200 group-hover:scale-105"
              />
              <Shirt v-else class="size-7 text-faint" aria-hidden="true" />

              <Center
                v-if="item.id === store.currentOutfit"
                class="absolute top-1.5 right-1.5 size-4.5 rounded-full bg-accent text-neutral-0 shadow-xs"
              >
                <Check class="size-2.5" aria-hidden="true" />
              </Center>
            </Center>

            <Center class="w-full border-t border-line/60 bg-surface/90 px-2 py-1.5">
              <Text
                size="xs"
                :weight="item.id === store.currentOutfit ? 'semibold' : 'medium'"
                :tone="item.id === store.currentOutfit ? 'accent' : 'default'"
                truncate
              >
                {{ t(item.labelKey) }}
              </Text>
            </Center>

            <Ripple />
          </Card>
        </Grid>
      </Stack>
    </template>
  </Popover>
</template>
