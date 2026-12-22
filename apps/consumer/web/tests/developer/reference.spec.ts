import { describe, expect, it } from 'vitest'
import { REFERENCE_VERSIONS } from '../../app/features/developer/versions'
import { REFERENCE_MESSAGES, type ReferenceLocale } from '../../i18n/reference'
import { reference } from '../../server/features/developer/reference'
import { schemaName } from '../../server/features/developer/reference/schema'
import type { ReferenceField, SpecSchema } from '../../server/features/developer/reference/types'
import { referenceText } from '../../server/features/developer/reference/text'
import {
  counterpartsOf,
  REFERENCE_SPECS,
  TAG_AUTH,
  V3_SUCCESSORS,
} from '../../server/features/developer/reference/versions'

const BASE = 'https://api.example'
const locales = Object.keys(REFERENCE_MESSAGES) as ReferenceLocale[]

function sources(version: (typeof REFERENCE_VERSIONS)[number]) {
  const spec = REFERENCE_SPECS[version]
  const found = new Set<string>()
  const add = (text: string | undefined) => {
    if (text) found.add(text)
  }
  for (const tag of spec.tags ?? []) add(tag.description)
  for (const methods of Object.values(spec.paths))
    for (const op of Object.values(methods)) {
      add(op.summary)
      add(op.description)
      for (const param of op.parameters ?? []) add(param.description)
    }
  for (const schema of Object.values(spec.components.schemas)) {
    add(schema.description)
    for (const property of Object.values(schema.properties ?? {})) add(property.description)
  }
  return found
}

describe.each(locales.flatMap(locale => REFERENCE_VERSIONS.map(version => ({ locale, version }))))(
  'reference copy for $version in $locale',
  ({ locale, version }) => {
    const messages: { text: Record<string, string>; codes: Record<string, unknown> } =
      REFERENCE_MESSAGES[locale][version]

    it('translates every description of the contract and keeps none that is gone', () => {
      const wanted = sources(version)
      expect([...wanted].filter(text => !messages.text[text])).toEqual([])
      expect(Object.keys(messages.text).filter(text => !wanted.has(text))).toEqual([])
    })

    it('names every value of an enum that asks for names', () => {
      const text = referenceText(version, locale)
      const spec = REFERENCE_SPECS[version]
      const unnamed: string[] = []
      const families = new Set<string>()
      const check = (where: string, schema: SpecSchema, codes?: string) => {
        const family = codes ?? schema['x-hikari-codes']
        if (!family) return
        families.add(family)
        const labels = text.codes(family)
        const values = (schema.enum ?? schema.items?.enum ?? Object.keys(labels)).map(String)
        if (!values.length) unnamed.push(where)
        unnamed.push(...values.filter(value => !labels[value]).map(value => `${where} ${value}`))
      }
      for (const [name, schema] of Object.entries(spec.components.schemas))
        for (const [field, property] of Object.entries(schema.properties ?? {}))
          check(`${name}.${field}`, property)
      for (const methods of Object.values(spec.paths))
        for (const op of Object.values(methods))
          for (const param of op.parameters ?? [])
            check(`${op.operationId}?${param.name}`, param.schema ?? {}, param['x-hikari-codes'])

      expect(unnamed).toEqual([])
      expect(Object.keys(messages.codes).filter(family => !families.has(family))).toEqual([])
    })
  },
)

describe('reference', () => {
  it('knows whom the token of every group acts for', () => {
    for (const version of REFERENCE_VERSIONS)
      expect((REFERENCE_SPECS[version].tags ?? []).filter(tag => !TAG_AUTH[tag.name])).toEqual([])
  })

  it('leads every v3 endpoint to endpoints that exist in v4, and back', () => {
    const idsOf = (version: (typeof REFERENCE_VERSIONS)[number]) =>
      reference(version, 'zh-CN', BASE).operations.map(operation => operation.id)
    const v4 = new Set(idsOf('v4'))
    expect(Object.keys(V3_SUCCESSORS).sort()).toEqual(idsOf('v3').sort())
    expect(
      Object.values(V3_SUCCESSORS)
        .flat()
        .filter(id => !v4.has(id)),
    ).toEqual([])
    expect(counterpartsOf('v4', 'catalog.galgame.credits')).toEqual([
      'galgame.developers.list',
      'galgame.producers.list',
      'galgame.staff.list',
    ])
  })

  it('renders descriptions as Markdown and keeps a plain text of them', () => {
    const { operations } = reference('v4', 'zh-CN', BASE)
    const save = operations.find(operation => operation.id === 'me.records.galgame.save')!
    expect(save.description!.html).toContain('<li>')
    const works = operations.find(operation => operation.id === 'catalog.person.works')!
    expect(works.description!.html).toContain('href="/developers/api/v4/catalog.person.voices"')
    expect(works.description!.text).not.toMatch(/[[\]`]/)
  })

  it('lists the fields in the order the API returns them', () => {
    const { operations } = reference('v4', 'zh-CN', BASE)
    const detail = operations.find(operation => operation.id === 'catalog.galgame.get')!
    expect(detail.response!.slice(0, 4).map(field => field.name)).toEqual([
      'type',
      'id',
      'url',
      'title',
    ])
    expect(detail.response!.find(field => field.name === 'platforms')).toMatchObject({
      type: 'string[]',
      enumValues: expect.arrayContaining([{ value: 'win', label: 'Windows' }]) as unknown,
    })
    expect(Object.keys(JSON.parse(detail.responseExample!) as object)[0]).toBe('type')
  })

  it.each(REFERENCE_VERSIONS)(
    'opens every object of %s down to its last field, in the fields and in the example',
    version => {
      const { schemas } = REFERENCE_SPECS[version].components
      const objects = new Set(
        Object.entries(schemas)
          .filter(([, schema]) => schema.properties)
          .map(([name]) => schemaName(name)),
      )
      const closed: string[] = []
      const walk = (where: string, fields: ReferenceField[] | undefined) => {
        for (const field of fields ?? []) {
          const type = field.type.replace(/(\[\]| \| null)+$/, '')
          if (objects.has(type) && !field.children?.length) closed.push(`${where}.${field.name}`)
          walk(`${where}.${field.name}`, field.children)
        }
      }
      for (const operation of reference(version, 'zh-CN', BASE).operations) {
        walk(operation.id, operation.request)
        walk(operation.id, operation.response)
        walk(operation.id, operation.lines)
        if (/\{\}|\[\]/.test(operation.responseExample ?? ''))
          closed.push(`${operation.id} example`)
      }
      expect(closed).toEqual([])
    },
  )

  it('opens the works of a collection down to their covers and makers', () => {
    const { operations } = reference('v4', 'zh-CN', BASE)
    const listed = operations.find(operation => operation.id === 'me.collections.items.list')!
    const items = listed.response!.find(field => field.name === 'items')!
    const work = items.children!.find(field => field.name === 'work')!
    const namesOf = (name: string) =>
      work.children!.find(field => field.name === name)!.children!.map(field => field.name)
    expect(namesOf('makers')).toEqual(['name', 'person_id', 'producer_id'])
    expect(namesOf('cover').sort()).toEqual(
      ['url', 'width', 'height', 'thumb_hash', 'sexual', 'violence'].sort(),
    )
  })

  it('shows every shape an item may take', () => {
    const { operations } = reference('v4', 'zh-CN', BASE)
    const search = operations.find(operation => operation.id === 'catalog.search')!
    const items = search.response!.find(field => field.name === 'items')!
    expect(items.children!.map(variant => [variant.name, variant.type])).toEqual([
      ['WorkSummary', 'type: GALGAME | LIGHT_NOVEL | MANGA'],
      ['VolumeSummary', 'type: LIGHT_NOVEL_VOLUME | MANGA_VOLUME'],
      ['CharacterSummary', 'type: CHARACTER'],
      ['PersonSummary', 'type: PERSON'],
      ['ProducerSummary', 'type: PRODUCER'],
    ])
    expect(items.type).toBe('object[]')
    expect(search.curl).toContain('/v4/search?q=sakura&page=1"')
    expect(search.params.find(param => param.name === 'types')).toMatchObject({
      type: 'string[]',
      control: { kind: 'enum', multiple: true },
    })
  })
})
