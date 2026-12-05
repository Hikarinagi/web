import type { MessageKey } from '~~/i18n/keys'

export type DeveloperClientType = 'confidential' | 'public'
export type DeveloperApplicationType = 'web' | 'native'

export interface DeveloperAppForm {
  value: 'server' | 'spa' | 'native'
  label: MessageKey
  hint: MessageKey
  redirect: MessageKey
  client_type: DeveloperClientType
  application_type: DeveloperApplicationType
}

export const DEVELOPER_APP_FORMS: DeveloperAppForm[] = [
  {
    value: 'server',
    label: 'developer.appForm.server.label',
    hint: 'developer.appForm.server.hint',
    redirect: 'developer.appForm.webRedirect',
    client_type: 'confidential',
    application_type: 'web',
  },
  {
    value: 'spa',
    label: 'developer.appForm.spa.label',
    hint: 'developer.appForm.spa.hint',
    redirect: 'developer.appForm.webRedirect',
    client_type: 'public',
    application_type: 'web',
  },
  {
    value: 'native',
    label: 'developer.appForm.native.label',
    hint: 'developer.appForm.native.hint',
    redirect: 'developer.appForm.nativeRedirect',
    client_type: 'public',
    application_type: 'native',
  },
]

export const DEVELOPER_AUTH_METHODS: { value: string; label: string; hint: MessageKey }[] = [
  {
    value: 'client_secret_basic',
    label: 'client_secret_basic',
    hint: 'developer.authMethod.client_secret_basic',
  },
  {
    value: 'client_secret_post',
    label: 'client_secret_post',
    hint: 'developer.authMethod.client_secret_post',
  },
]

export function appFormValue(
  clientType: string,
  applicationType: string,
): DeveloperAppForm['value'] {
  if (applicationType === 'native') return 'native'
  return clientType === 'public' ? 'spa' : 'server'
}

export function appFormOf(value: string): DeveloperAppForm {
  return (
    DEVELOPER_APP_FORMS.find(form => form.value === value) ??
    (DEVELOPER_APP_FORMS[0] as DeveloperAppForm)
  )
}
