export const REFERENCE_VERSIONS = ['v4', 'v3'] as const

export type ReferenceVersion = (typeof REFERENCE_VERSIONS)[number]

export const CURRENT_VERSION: ReferenceVersion = 'v4'

export const MIGRATION_GUIDE = '/developers/guide/migration'

export function isReferenceVersion(value: unknown): value is ReferenceVersion {
  return (REFERENCE_VERSIONS as readonly unknown[]).includes(value)
}

export function referencePath(version: ReferenceVersion, id?: string): string {
  return `/developers/api/${version}${id ? `/${id}` : ''}`
}
