<script setup lang="ts">
  import { favoriteStateKey, type FavoriteEntityType } from '~/features/favorite/entity'
  import FavoriteStarIcon from '~/components/favorite/StarIcon.vue'
  import FavoritePickerOverlay from '~/components/favorite/picker/Overlay.vue'

  defineOptions({ name: 'FavoriteToggle', inheritAttrs: false })

  const props = withDefaults(
    defineProps<{
      type: FavoriteEntityType
      id: number
      initialFavorited?: boolean
      variant?: 'icon' | 'bar'
      soft?: boolean
      pickerTitle?: string
    }>(),
    { initialFavorited: false, variant: 'icon', pickerTitle: undefined },
  )

  const { t } = useLocaleText()
  const favorited = useState(favoriteStateKey(props.type, props.id), () => props.initialFavorited)
  const overlay = ref<InstanceType<typeof FavoritePickerOverlay> | null>(null)
</script>

<template>
  <IconButton
    login-required
    v-if="variant === 'icon'"
    v-bind="$attrs"
    :variant="soft ? 'soft' : undefined"
    :label="favorited ? t('favorite.favorited') : t('common.favorite')"
    side="bottom"
    @click="overlay?.open($event)"
  >
    <FavoriteStarIcon :favorited="favorited" :variant="variant" />
  </IconButton>

  <IconButton
    login-required
    v-else
    v-bind="$attrs"
    :label="favorited ? t('favorite.favorited') : t('common.favorite')"
    @click="overlay?.open($event)"
  >
    <FavoriteStarIcon :favorited="favorited" :variant="variant" />
  </IconButton>

  <FavoritePickerOverlay :id="id" ref="overlay" :type="type" :picker-title="pickerTitle" />
</template>
