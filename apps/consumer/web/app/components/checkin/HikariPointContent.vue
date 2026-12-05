<script setup lang="ts">
  import { Card, Inline, Link, Skeleton, Stack, Text } from '@hina-ui/vue'

  defineOptions({ name: 'CheckinHikariPointContent' })

  const { t } = useLocaleText()
  const { data } = useHikariApiData('/api/v3/site/hikari-points', { lazy: true })
</script>

<template>
  <Stack gap="none" class="gap-5">
    <Stack gap="sm" class="leading-6">
      <Text size="sm">
        <LocaleMessage keypath="checkin.points.intro">
          <template #icon>
            <HikariPoint class="mx-0.5 inline-block size-4 align-text-bottom" />
          </template>
        </LocaleMessage>
      </Text>
      <Text size="sm">
        <LocaleMessage keypath="checkin.points.usage">
          <template #decoration>
            <NuxtLink v-slot="{ href, navigate }" to="/me/decoration" custom>
              <Link :href="href ?? undefined" class="mx-0.5 font-medium" @click="navigate">
                {{ t('layout.userMenu.decoration') }}
              </Link>
            </NuxtLink>
          </template>
          <template #items>
            <NuxtLink v-slot="{ href, navigate }" to="/me/items" custom>
              <Link :href="href ?? undefined" class="mx-0.5 font-medium" @click="navigate">
                {{ t('layout.userMenu.items') }}
              </Link>
            </NuxtLink>
          </template>
        </LocaleMessage>
      </Text>
    </Stack>

    <Card v-if="data" :padded="false" class="rounded-xl">
      <Inline
        align="start"
        justify="between"
        :wrap="false"
        class="border-b border-line px-4 py-3 last:border-b-0"
      >
        <Stack gap="none" class="min-w-0">
          <Text size="sm" weight="medium">{{ t('checkin.points.daily') }}</Text>
          <Text size="xs" tone="muted" class="mt-1 leading-5">
            {{ t('checkin.points.dailyHint') }}
          </Text>
        </Stack>
        <Inline as="span" gap="none" :wrap="false" class="shrink-0 gap-0.5 text-accent-text">
          <Text as="span" weight="semibold" class="text-inherit">
            +{{ data.check_in.daily_min }}~{{ data.check_in.daily_max }}
          </Text>
          <HikariPoint class="size-4" />
        </Inline>
      </Inline>

      <Inline
        v-for="c in data.channels"
        :key="c.key"
        align="start"
        justify="between"
        :wrap="false"
        class="border-b border-line px-4 py-3 last:border-b-0"
      >
        <Stack gap="none" class="min-w-0">
          <Text size="sm" weight="medium">{{ c.label }}</Text>
          <Text size="xs" tone="muted" class="mt-1 leading-5">{{ c.description }}</Text>
          <Text size="xs" tone="muted" class="mt-1">
            {{ t('checkin.points.cap', { cap: c.daily_cap }) }}
            <template v-if="c.first_time > 0">
              {{ t('checkin.points.firstTime', { amount: c.first_time }) }}
            </template>
            <template v-if="c.note">{{ t('checkin.points.note', { note: c.note }) }}</template>
          </Text>
        </Stack>
        <Inline as="span" gap="none" :wrap="false" class="shrink-0 gap-0.5 text-accent-text">
          <Text as="span" weight="semibold" class="text-inherit">+{{ c.amount }}</Text>
          <HikariPoint class="size-4" />
        </Inline>
      </Inline>
    </Card>
    <Skeleton v-else class="h-88 rounded-xl" />
    <Text v-if="data?.min_account_days" size="xs" tone="muted">
      {{ t('checkin.points.newAccount', { days: data.min_account_days }) }}
    </Text>
  </Stack>
</template>
