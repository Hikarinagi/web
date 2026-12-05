<script setup lang="ts">
  import { Card, Inline, Link, Rating, Space, Spoiler, Stack, Tag, Text } from '@hina-ui/vue'
  import { BookText, Clock, Star } from '@lucide/vue'
  import {
    LIGHT_NOVEL_RATE_DIMENSIONS,
    RATE_HIGHLY_RATED_LIKES,
    type LightNovelRateListItem,
  } from '~/features/light-novel/rate'
  import { pickRateDimensions } from '~/features/rate/dimensions'
  import { LIGHT_NOVEL_STATUS_ICON as STATUS_ICON } from '~/features/rate/status-icon'
  import { useRateVote } from '~/features/light-novel/useRateVote'
  import { ratePath } from '~/features/rate/permalink'
  import { timeFromNow } from '~/utils/time-format'

  defineOptions({ name: 'LightNovelRatesItem' })
  const props = defineProps<{ rate: LightNovelRateListItem; lightNovelId: number }>()
  const permalink = computed(() => ratePath('LIGHT_NOVEL', props.lightNovelId, props.rate.id))

  const { vote, votingKind } = useRateVote(props.lightNovelId)
  const { t } = useLocaleText()

  const readHours = computed(() =>
    props.rate.time_to_finish_minutes > 0 ? Math.round(props.rate.time_to_finish_minutes / 60) : 0,
  )
  const highlyRated = computed(() => props.rate.like_count >= RATE_HIGHLY_RATED_LIKES)
  const dimensions = computed(() =>
    pickRateDimensions(
      props.rate,
      LIGHT_NOVEL_RATE_DIMENSIONS.map(dimension => ({ ...dimension, label: t(dimension.label) })),
    ),
  )
  const volumeLabel = computed(() => {
    const v = props.rate.volume
    if (!v) return ''
    return v.volume_number != null
      ? t('common.volumeNumber', { number: v.volume_number })
      : v.name_cn || v.name || t('common.bookVolume')
  })
</script>

<template>
  <Card as="article" class="mb-4 break-inside-avoid">
    <Stack gap="sm">
      <Inline gap="sm" align="center" :wrap="false">
        <Avatar :user="rate.rater" card class="size-10! shrink-0" />

        <Inline gap="sm" align="center" wrap class="min-w-0 flex-1">
          <UserName :user="rate.rater" class="text-sm font-medium" />
          <NuxtLink
            v-if="rate.volume"
            v-slot="{ href, navigate }"
            :to="`/light-novel-volumes/${rate.volume.id}`"
            custom
          >
            <Tag
              as="a"
              :href="href"
              variant="outline"
              class="transition-colors duration-(--hn-duration-fast) hover:text-accent-text"
              @click="navigate"
            >
              <BookText />
              {{ volumeLabel }}
            </Tag>
          </NuxtLink>
          <Tag v-if="highlyRated" tone="warning">
            <Star class="fill-warning text-warning" />
            {{ t('common.rate.highlyRated') }}
          </Tag>
        </Inline>

        <Inline v-if="rate.rate != null" gap="xs" align="center" :wrap="false" class="shrink-0">
          <Rating :model-value="rate.rate" :max="10" :stars="5" readonly size="sm" />
          <Text as="span" size="base" weight="semibold" class="tabular-nums">{{ rate.rate }}</Text>
        </Inline>
      </Inline>

      <Inline gap="sm" align="center" wrap>
        <Text
          v-if="readHours"
          as="span"
          size="xs"
          tone="muted"
          class="inline-flex shrink-0 items-center gap-1"
        >
          <Clock class="size-3" />
          {{ t('common.hours', { hours: readHours }) }}
        </Text>
        <Text
          v-if="rate.status"
          as="span"
          size="xs"
          tone="muted"
          class="inline-flex shrink-0 items-center gap-1"
        >
          <component :is="STATUS_ICON[rate.status]" class="size-3" />
          {{ codeText('lightNovelRateStatus', rate.status) }}
        </Text>
        <NuxtLink v-slot="{ href, navigate }" :to="permalink" custom>
          <Link
            :href="href ?? undefined"
            tone="neutral"
            :underline="false"
            class="shrink-0 text-xs text-muted"
            @click="navigate"
          >
            {{ timeFromNow(rate.created_at) }}
          </Link>
        </NuxtLink>
      </Inline>

      <RateDimensionChips :dimensions="dimensions" />

      <Text
        v-if="rate.rate_content"
        as="p"
        size="sm"
        class="leading-relaxed wrap-anywhere whitespace-pre-wrap"
      >
        <Spoiler v-if="rate.is_spoiler">{{ rate.rate_content }}</Spoiler>
        <template v-else>{{ rate.rate_content }}</template>
      </Text>

      <Inline gap="lg" align="center" :wrap="false">
        <Button
          login-required
          variant="ghost"
          :tone="rate.my_value === 1 ? 'accent' : 'neutral'"
          size="sm"
          :loading="votingKind === 'like'"
          :disabled="!!votingKind"
          :aria-label="t('common.like')"
          @click="vote(rate, 'like')"
        >
          <template #icon><InteractionLikeIcon :active="rate.my_value === 1" /></template>
          {{ rate.like_count }}
        </Button>

        <Space />

        <RateReportMenu
          kind="light_novel_rate"
          :work-id="lightNovelId"
          :rate-id="rate.id"
          :rater-id="rate.rater.id"
        />
      </Inline>
    </Stack>
  </Card>
</template>
