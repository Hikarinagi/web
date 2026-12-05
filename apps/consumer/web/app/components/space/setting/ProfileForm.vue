<script setup lang="ts">
  import {
    Button,
    Divider,
    Form,
    FormField,
    Inline,
    Input,
    Panel,
    Stack,
    Textarea,
  } from '@hina-ui/vue'
  import { profileSchema } from '~/features/space/schemas/setting.schema'
  import { useProfileForm } from '~/features/space/useProfileForm'
  import type { CurrentUser } from '~/types/auth'

  defineOptions({ name: 'SpaceSettingProfileForm' })

  const props = defineProps<{ user: CurrentUser }>()
  const { t } = useLocaleText()
  const { form, values, submitting, avatar, headCover, submit, reset } = useProfileForm(props.user)

  const usernameDialog = ref(false)
  const usernameHint = computed(() =>
    props.user.username_changed
      ? t('space.setting.profile.usernameLocked')
      : t('space.setting.profile.usernameOnce'),
  )
</script>

<template>
  <Panel
    :title="t('space.setting.nav.profile')"
    :description="t('space.setting.profile.description')"
  >
    <Stack gap="lg">
      <SpaceSettingImageField
        v-model="avatar"
        shape="circle"
        :label="t('common.avatar')"
        :hint="t('space.setting.profile.avatarHint')"
        :button-label="t('space.setting.profile.avatarButton')"
        :crop-title="t('space.setting.profile.avatarCrop')"
      />

      <Divider />

      <SpaceSettingImageField
        v-model="headCover"
        shape="banner"
        :label="t('space.setting.profile.cover')"
        :hint="t('space.setting.profile.coverHint')"
        :button-label="t('common.replaceCover')"
        :crop-title="t('space.setting.profile.coverCrop')"
      />

      <Divider />

      <FormField
        :label="t('space.setting.profile.username')"
        :description="usernameHint"
        description-placement="control"
      >
        <Inline gap="sm" align="center" :wrap="false">
          <Input :model-value="user.name" disabled class="flex-1" />
          <Button
            v-if="!user.username_changed"
            variant="outline"
            tone="neutral"
            class="shrink-0"
            @click="usernameDialog = true"
          >
            {{ t('common.modify') }}
          </Button>
        </Inline>
      </FormField>

      <Divider />

      <Form
        ref="form"
        :values="values"
        :rules="profileSchema"
        :disabled="submitting"
        @submit="submit"
      >
        <FormField
          name="nickname"
          :label="t('common.nickname')"
          :description="t('space.setting.profile.nicknameHint')"
          description-placement="control"
        >
          <Input v-model="values.nickname" autocomplete="off" />
        </FormField>

        <FormField
          name="signature"
          :label="t('space.setting.profile.signature')"
          :description="t('space.setting.profile.signatureHint')"
          description-placement="control"
        >
          <Input v-model="values.signature" autocomplete="off" />
        </FormField>

        <FormField
          name="bio"
          :label="t('common.intro')"
          :description="t('space.setting.profile.bioHint')"
          description-placement="control"
        >
          <Textarea v-model="values.bio" :autosize="{ minRows: 4 }" />
        </FormField>

        <Divider />

        <Inline gap="sm">
          <Button type="submit" :loading="submitting">{{ t('common.saveChanges') }}</Button>
          <Button variant="ghost" tone="neutral" :disabled="submitting" @click="reset">
            {{ t('common.cancel') }}
          </Button>
        </Inline>
      </Form>
    </Stack>

    <UserChangeUsernameDialog v-model:visible="usernameDialog" :current="user.name" />
  </Panel>
</template>
