import type { SchemaReader } from './schema'
import type { SpecOperation, SpecSchema } from './types'

const PATH_VALUES: Record<string, string> = { id: '1', client_id: 'hkn_yourclientid' }

const VALUES: Record<string, string> = {
  date: '2016-07-29',
  precision: 'DAY',
  amount: '9800.00',
  currency: 'JPY',
  language: 'ja',
  original_language: 'ja',
  site: 'VNDB',
  value: 'v1',
  cursor: '734120-14026721',
  url: 'https://www.hikarinagi.org/',
}

const QUERY_VALUES: Record<string, string> = { q: 'sakura', values: 'v17', page: '1' }

function queryOf(op: SpecOperation): string {
  const query = (op.parameters ?? [])
    .filter(param => param.in === 'query' && (param.required || param.name === 'page'))
    .sort((a, b) => Number(a.name === 'page') - Number(b.name === 'page'))
    .map(param => {
      const value =
        QUERY_VALUES[param.name] ?? param.schema?.default ?? param.schema?.enum?.[0] ?? 'string'
      return `${param.name}=${value}`
    })
  return query.length ? `?${query.join('&')}` : ''
}

const urlOf = (path: string) =>
  path.replace(/\{(\w+)\}/g, (_, name: string) => PATH_VALUES[name] ?? '1')

export function exampleBuilder(reader: SchemaReader) {
  function example(schema: SpecSchema, name = '', above: string[] = []): unknown {
    if (schema.oneOf?.[0]) return example(schema.oneOf[0], name, above)
    const { schema: resolved, name: own } = reader.resolve(schema)
    if (resolved.example !== undefined) return resolved.example
    if (resolved.enum?.length)
      return resolved.enum.find(value => value === VALUES[name]) ?? resolved.enum[0]
    if (resolved.type === 'array') return [example(resolved.items ?? {}, name, above)]
    if (resolved.properties) {
      if (own && above.includes(own)) return {}
      const path = own ? [...above, own] : above
      const order = resolved.required ?? []
      const placeOf = (key: string) => {
        const at = order.indexOf(key)
        return at < 0 ? order.length : at
      }
      return Object.fromEntries(
        Object.entries(resolved.properties)
          .sort(([a], [b]) => placeOf(a) - placeOf(b))
          .map(([key, property]) => [key, example(property, key, path)]),
      )
    }
    if (resolved.type === 'integer' || resolved.type === 'number') return 1
    if (resolved.type === 'boolean') return false
    if (resolved.type === 'string') {
      if (/_at$/.test(name)) return '2026-08-02T00:00:00.000Z'
      if (/^(src|logo|avatar|cover)$|_url$/.test(name)) return 'https://www.hikarinagi.org/'
      return VALUES[name] ?? 'string'
    }
    return null
  }

  const bodyOf = (op: SpecOperation) => {
    const schema = op.requestBody?.content?.['application/json']?.schema
    return schema ? JSON.stringify(example(schema), null, 2).split('\n').join('\n  ') : null
  }

  function curl(method: string, path: string, op: SpecOperation, base: string): string {
    const verb = method === 'GET' ? 'curl' : `curl -X ${method}`
    const lines = [
      `${verb} "${base}${urlOf(path)}${queryOf(op)}" \\`,
      '  -H "Authorization: Bearer $ACCESS_TOKEN"',
    ]
    const body = bodyOf(op)
    if (body) {
      lines[1] += ' \\'
      lines.push('  -H "Content-Type: application/json" \\', `  -d '${body}'`)
    }
    return lines.join('\n')
  }

  function js(method: string, path: string, op: SpecOperation, base: string): string {
    const body = bodyOf(op)
    return [
      `const res = await fetch('${base}${urlOf(path)}${queryOf(op)}', {`,
      `  method: '${method}',`,
      '  headers: {',
      '    Authorization: `Bearer ${ACCESS_TOKEN}`,',
      ...(body ? ["    'Content-Type': 'application/json',"] : []),
      '  },',
      ...(body ? [`  body: JSON.stringify(${body}),`] : []),
      '})',
      'const { data } = await res.json()',
    ].join('\n')
  }

  return { example, curl, js }
}
