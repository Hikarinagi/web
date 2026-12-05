import type { MessageKey } from '~~/i18n/keys'

export interface DeveloperScopeInfo {
  label: string
  description: string
  requires_user: boolean
}

export interface DeveloperScopeEntry extends DeveloperScopeInfo {
  scope: string
}

const SCOPES = [
  { scope: 'openid', requires_user: true },
  { scope: 'profile', requires_user: true },
  { scope: 'email', requires_user: true },
  { scope: 'offline_access', requires_user: true },
  { scope: 'catalog:read', requires_user: false },
  { scope: 'catalog:full', requires_user: false },
  { scope: 'catalog:sync', requires_user: false },
  { scope: 'user:read', requires_user: true },
  { scope: 'status:read', requires_user: true },
  { scope: 'status:write', requires_user: true },
  { scope: 'collection:read', requires_user: true },
  { scope: 'collection:write', requires_user: true },
] as const

export const DEVELOPER_SCOPES = SCOPES.map(entry => ({
  ...entry,
  get label() {
    return translate(`developer.scope.${entry.scope}.label`)
  },
  get description() {
    return translate(`developer.scope.${entry.scope}.description`)
  },
})) satisfies readonly DeveloperScopeEntry[]

export const DEVELOPER_SCOPE_INFO: Record<string, DeveloperScopeInfo> = Object.fromEntries(
  DEVELOPER_SCOPES.map(entry => [entry.scope, entry]),
)

const SCOPE_DOMAIN_LABEL: Record<string, MessageKey> = {
  catalog: 'developer.domain.catalog',
  user: 'developer.domain.account',
  status: 'developer.domain.status',
  collection: 'developer.domain.collection',
}

export interface DeveloperScopeGroup {
  domain: string
  label: string
  requires_user: boolean
  entries: DeveloperScopeEntry[]
}

export function developerScopeGroups(): DeveloperScopeGroup[] {
  const groups = new Map<string, DeveloperScopeEntry[]>()
  for (const entry of DEVELOPER_SCOPES) {
    const domain = entry.scope.split(':')[0] as string
    groups.set(domain, [...(groups.get(domain) ?? []), entry])
  }
  return [...groups.entries()].map(([domain, entries]) => {
    const label = SCOPE_DOMAIN_LABEL[domain]
    return {
      domain,
      label: label ? translate(label) : domain,
      requires_user: entries.some(entry => entry.requires_user),
      entries,
    }
  })
}

export function parseScopes(
  scope: string | null,
): { scope: string; info: DeveloperScopeInfo | undefined }[] {
  return (scope ?? '')
    .split(' ')
    .filter(Boolean)
    .map(value => ({ scope: value, info: DEVELOPER_SCOPE_INFO[value] }))
}
