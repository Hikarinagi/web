import type { ReferenceVersion } from '~/features/developer/versions'

export interface ReferenceText {
  text: string
  html: string
}

export interface ReferenceEnumValue {
  value: string
  label: string
}

export type ReferenceControl =
  | { kind: 'string'; maxLength?: number }
  | { kind: 'number'; min?: number; max?: number }
  | { kind: 'boolean' }
  | { kind: 'enum'; multiple: boolean; options: ReferenceEnumValue[] }

export interface ReferenceParam {
  name: string
  in: string
  required: boolean
  type: string
  description?: ReferenceText
  defaultValue?: string
  enumValues?: ReferenceEnumValue[]
  control: ReferenceControl
}

export interface ReferenceField {
  name: string
  type: string
  required: boolean
  description?: ReferenceText
  enumValues?: ReferenceEnumValue[]
  children?: ReferenceField[]
}

export type ReferenceAuth = 'app' | 'user'

export interface ReferenceEntry {
  id: string
  method: string
  path: string
  summary: string
  tag: string
  auth: ReferenceAuth
  scopes: string[]
  paginated: boolean
  counterparts: string[]
}

export interface ReferenceOperation extends ReferenceEntry {
  version: ReferenceVersion
  description?: ReferenceText
  params: ReferenceParam[]
  request?: ReferenceField[]
  response?: ReferenceField[]
  responseIsArray: boolean
  lines?: ReferenceField[]
  statuses: { code: string }[]
  curl: string
  js: string
  curlHtml: string
  jsHtml: string
  responseExample?: string
  responseHtml?: string
}

export interface ReferenceTag {
  tag: string
  auth: ReferenceAuth
  description?: ReferenceText
}

export interface ReferenceNavGroup extends ReferenceTag {
  operations: ReferenceEntry[]
}

export interface SpecSchema {
  type?: string
  allOf?: SpecSchema[]
  oneOf?: SpecSchema[]
  properties?: Record<string, SpecSchema>
  required?: string[]
  items?: SpecSchema
  $ref?: string
  nullable?: boolean
  enum?: (string | number)[]
  'x-enum-descriptions'?: Record<string, string>
  'x-hikari-codes'?: string
  description?: string
  additionalProperties?: SpecSchema | boolean
  default?: string | number | boolean
  example?: unknown
  minimum?: number
  maximum?: number
  maxLength?: number
}

export interface SpecParameter {
  name: string
  in: string
  required?: boolean
  description?: string
  schema?: SpecSchema
  'x-hikari-codes'?: string
}

export interface SpecOperation {
  operationId?: string
  summary?: string
  description?: string
  tags?: string[]
  'x-hikari-scopes'?: string[]
  'x-snapshot-line'?: Record<string, SpecSchema>
  parameters?: SpecParameter[]
  requestBody?: { content?: Record<string, { schema?: SpecSchema }> }
  responses?: Record<string, { content?: Record<string, { schema?: SpecSchema }> }>
}

export interface SpecDoc {
  paths: Record<string, Record<string, SpecOperation>>
  components: { schemas: Record<string, SpecSchema> }
  tags?: { name: string; description?: string }[]
}
