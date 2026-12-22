import type { ReferenceTranslator } from './text'
import type {
  ReferenceControl,
  ReferenceEnumValue,
  ReferenceField,
  SpecDoc,
  SpecSchema,
} from './types'

export function schemaName(name: string): string {
  return name.replace(/^(?:Open|Catalog)(?=[A-Z])/, '').replace(/(?:Res)?Dto$/, '')
}

export function schemaReader(spec: SpecDoc, text: ReferenceTranslator) {
  const refOf = (schema: SpecSchema) =>
    (schema.$ref ?? schema.allOf?.find(entry => entry.$ref)?.$ref)?.split('/').pop()

  function resolve(schema: SpecSchema): { schema: SpecSchema; name?: string } {
    const name = refOf(schema)
    return name ? { schema: spec.components.schemas[name] ?? {}, name } : { schema }
  }

  function enumValues(schema: SpecSchema, codes?: string): ReferenceEnumValue[] | undefined {
    const inner = schema.type === 'array' ? (schema.items ?? {}) : schema
    const { schema: resolved } = resolve(inner)
    const values = (resolved.enum ?? []).map(String)
    const family = codes ?? schema['x-hikari-codes'] ?? inner['x-hikari-codes']
    const labels = family
      ? text.codes(family)
      : (schema['x-enum-descriptions'] ??
        inner['x-enum-descriptions'] ??
        resolved['x-enum-descriptions'])
    if (!labels) return undefined
    return (values.length ? values : Object.keys(labels)).map(value => ({
      value,
      label: labels[value] ?? value,
    }))
  }

  function typeLabel(schema: SpecSchema, codes?: string): string {
    const nullable = (label: string) => (schema.nullable ? `${label} | null` : label)
    if (schema.type === 'array') return `${typeLabel(schema.items ?? {}, codes)}[]`
    if (schema.oneOf) return 'object'
    const { schema: resolved, name } = resolve(schema)
    if (resolved.enum) {
      if (codes ?? schema['x-hikari-codes']) return nullable('string')
      if (name && resolved['x-enum-descriptions']) return nullable(schemaName(name))
      return nullable(resolved.enum.map(value => JSON.stringify(value)).join(' | '))
    }
    if (name) return nullable(schemaName(name))
    if (schema.additionalProperties && typeof schema.additionalProperties === 'object')
      return `Record<string, ${typeLabel(schema.additionalProperties)}>`
    return nullable(schema.type ?? 'object')
  }

  function control(schema: SpecSchema, codes?: string): ReferenceControl {
    const inner = schema.type === 'array' ? (schema.items ?? {}) : schema
    const { schema: resolved } = resolve(inner)
    if (resolved.enum?.length)
      return {
        kind: 'enum',
        multiple: schema.type === 'array',
        options:
          enumValues(schema, codes) ??
          resolved.enum.map(value => ({ value: String(value), label: String(value) })),
      }
    if (schema.type === 'boolean') return { kind: 'boolean' }
    if (schema.type === 'number' || schema.type === 'integer')
      return {
        kind: 'number',
        ...(schema.minimum !== undefined ? { min: schema.minimum } : {}),
        ...(schema.maximum !== undefined ? { max: schema.maximum } : {}),
      }
    return {
      kind: 'string',
      ...(schema.maxLength !== undefined ? { maxLength: schema.maxLength } : {}),
    }
  }

  function variant(schema: SpecSchema, above: string[]): ReferenceField {
    const types = resolve(schema).schema.properties?.type?.enum
    return {
      name: typeLabel(schema),
      type: types ? `type: ${types.join(' | ')}` : 'object',
      required: true,
      children: fields(schema, above),
    }
  }

  function fields(schema: SpecSchema, above: string[] = []): ReferenceField[] {
    const { schema: resolved, name: own } = resolve(schema)
    const path = own ? [...above, own] : above
    const order = resolved.required ?? []
    const placeOf = (name: string) => {
      const at = order.indexOf(name)
      return at < 0 ? order.length : at
    }
    return Object.entries(resolved.properties ?? {})
      .sort(([a], [b]) => placeOf(a) - placeOf(b))
      .map(([name, property]) => {
        const inner = property.type === 'array' ? (property.items ?? {}) : property
        const { schema: child, name: childName } = resolve(inner)
        const values = enumValues(property)
        return {
          name,
          type: typeLabel(property),
          required: order.includes(name),
          description: text.inline(property.description),
          ...(values ? { enumValues: values } : {}),
          ...(childName && child.properties && !path.includes(childName)
            ? { children: fields(inner, path) }
            : {}),
          ...(inner.oneOf ? { children: inner.oneOf.map(entry => variant(entry, path)) } : {}),
        }
      })
  }

  return { resolve, typeLabel, enumValues, control, fields }
}

export type SchemaReader = ReturnType<typeof schemaReader>
