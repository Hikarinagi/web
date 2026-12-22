import type { ReferenceVersion } from '~/features/developer/versions'
import type { ReferenceLocale } from '~~/i18n/reference'
import { highlightCode } from '../../../utils/code-highlight'
import { exampleBuilder } from './examples'
import { schemaReader } from './schema'
import { referenceText } from './text'
import type {
  ReferenceEntry,
  ReferenceOperation,
  ReferenceTag,
  SpecOperation,
  SpecParameter,
} from './types'
import { counterpartsOf, REFERENCE_SPECS, TAG_AUTH } from './versions'

export * from './types'

interface Reference {
  tags: ReferenceTag[]
  operations: ReferenceOperation[]
}

function build(version: ReferenceVersion, locale: ReferenceLocale, base: string): Reference {
  const spec = REFERENCE_SPECS[version]
  const text = referenceText(version, locale)
  const reader = schemaReader(spec, text)
  const examples = exampleBuilder(reader)

  const paramOf = (param: SpecParameter) => {
    const schema = param.schema ?? {}
    const codes = param['x-hikari-codes']
    const values = reader.enumValues(schema, codes)
    return {
      name: param.name,
      in: param.in,
      required: param.required ?? false,
      type: reader.typeLabel(schema, codes),
      description: text.inline(param.description),
      ...(schema.default !== undefined ? { defaultValue: String(schema.default) } : {}),
      ...(values ? { enumValues: values } : {}),
      control: reader.control(schema, codes),
    }
  }

  const operationOf = (
    tag: string,
    method: string,
    path: string,
    op: SpecOperation,
  ): ReferenceOperation => {
    const id = op.operationId ?? `${method}-${path}`
    const response = op.responses?.['200']?.content?.['application/json']?.schema
    const responseSchema = response?.type === 'array' ? response.items : response
    const requestSchema = op.requestBody?.content?.['application/json']?.schema
    const properties = responseSchema && reader.resolve(responseSchema).schema.properties
    return {
      id,
      version,
      method,
      path,
      summary: text.line(op.summary) || id,
      description: text.block(op.description),
      tag,
      auth: TAG_AUTH[tag] ?? 'app',
      scopes: op['x-hikari-scopes'] ?? [],
      counterparts: counterpartsOf(version, id),
      params: (op.parameters ?? [])
        .map(paramOf)
        .sort((a, b) => Number(b.required) - Number(a.required)),
      paginated: Boolean(properties?.items && properties.meta),
      responseIsArray: response?.type === 'array',
      ...(requestSchema ? { request: reader.fields(requestSchema) } : {}),
      ...(responseSchema ? { response: reader.fields(responseSchema) } : {}),
      ...(op['x-snapshot-line']
        ? {
            lines: Object.entries(op['x-snapshot-line']).map(([name, schema]) => ({
              name,
              type: reader.typeLabel(schema),
              required: true,
              children: reader.fields(schema),
            })),
          }
        : {}),
      statuses: Object.keys(op.responses ?? {})
        .sort()
        .map(code => ({ code })),
      curl: examples.curl(method, path, op, base),
      js: examples.js(method, path, op, base),
      curlHtml: '',
      jsHtml: '',
      ...(response ? { responseExample: JSON.stringify(examples.example(response), null, 2) } : {}),
    }
  }

  const tags = spec.tags ?? []
  return {
    tags: tags.map(tag => ({
      tag: tag.name,
      auth: TAG_AUTH[tag.name] ?? 'app',
      description: text.inline(tag.description),
    })),
    operations: tags.flatMap(tag =>
      Object.entries(spec.paths).flatMap(([path, methods]) =>
        Object.entries(methods)
          .filter(([, op]) => op.tags?.includes(tag.name))
          .map(([method, op]) => operationOf(tag.name, method.toUpperCase(), path, op)),
      ),
    ),
  }
}

const built = new Map<string, Reference>()

export function reference(
  version: ReferenceVersion,
  locale: ReferenceLocale,
  base: string,
): Reference {
  const key = `${version} ${locale} ${base}`
  const cached = built.get(key)
  if (cached) return cached
  const made = build(version, locale, base)
  built.set(key, made)
  return made
}

export function referenceEntry(operation: ReferenceOperation): ReferenceEntry {
  const { id, method, path, summary, tag, auth, scopes, paginated, counterparts } = operation
  return { id, method, path, summary, tag, auth, scopes, paginated, counterparts }
}

export async function highlightOperation(
  operation: ReferenceOperation,
): Promise<ReferenceOperation> {
  return {
    ...operation,
    curlHtml: await highlightCode(operation.curl, 'bash'),
    jsHtml: await highlightCode(operation.js, 'javascript'),
    ...(operation.responseExample
      ? { responseHtml: await highlightCode(operation.responseExample, 'json') }
      : {}),
  }
}
