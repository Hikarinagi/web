import type { ApiData } from '@hikarinagi/api-contract/v3'
import type { MessageKey } from '~~/i18n/keys'
import type { EntryDefinition } from './editor/draft'
import { codeLabel } from './values'

export type ReferenceGroup = ApiData<'/api/v3/wiki/entries/{id}/references', 'get'>[number]

export interface ReferenceRow {
  key: string
  to: string
  label: string
  sub: string
}

export interface ReferenceSection {
  key: string
  title: string
  total: number
  rows: ReferenceRow[]
}

const TITLES: Record<string, MessageKey> = {
  'VOLUME:SERIES': 'wiki.reference.volumes',
  'BOOK:INCLUDED_VOLUME': 'wiki.reference.books',
  'PRODUCT:INCLUDED_GAME': 'wiki.reference.releases',
  'APPEARANCE:WORK': 'wiki.reference.cast',
  'APPEARANCE:CHARACTER': 'wiki.reference.cast',
  'APPEARANCE:CREDIT': 'wiki.reference.voiced',
  'SERIES:CREDIT': 'wiki.reference.seriesCredits',
  'BOOK:CREDIT': 'wiki.reference.bookCredits',
  'PERSON:MEMBER': 'wiki.reference.groups',
  'ORGANIZATION:MEMBER': 'wiki.reference.organizations',
  'ORGANIZATION:PARENT': 'wiki.reference.children',
}

const OWN_PARTS: Record<string, string[]> = {
  GAME: ['PRODUCT:INCLUDED_GAME', 'APPEARANCE:WORK'],
  SERIES: ['VOLUME:SERIES', 'APPEARANCE:WORK'],
}

const GAME_CREDITS = ['GAME:CREDIT', 'PRODUCT:CREDIT']

export function referenceTitle(
  group: Pick<ReferenceGroup, 'property' | 'type'>,
  definitions: EntryDefinition[],
): string {
  const title = TITLES[`${group.type}:${group.property}`]
  if (title) return translate(title)
  const owner = definitions.find(item => item.type === group.type)
  const label = owner?.properties.find(item => item.property === group.property)?.label
  return translate('wiki.reference.of', {
    owner: owner?.label ?? '',
    property: label ?? group.property,
  })
}

export function referenceSections(
  groups: ReferenceGroup[],
  type: string,
  definitions: EntryDefinition[],
): ReferenceSection[] {
  const works = new Map<number, ReferenceRow>()
  const sections: ReferenceSection[] = []
  const separator = translate('common.listSeparator')
  const untitled = translate('common.untitled')
  for (const group of groups) {
    const key = `${group.type}:${group.property}`
    if (OWN_PARTS[type]?.includes(key)) continue
    if (GAME_CREDITS.includes(key)) {
      for (const item of group.items) {
        const game = item.owner ?? item.entry
        const role = item.role || (item.code ? codeLabel('CREDIT', item.code) : '')
        const row = works.get(game.id)
        if (!row)
          works.set(game.id, {
            key: `work-${game.id}`,
            to: item.owner
              ? `/entries/${game.id}/edit/releases/${item.entry.id}`
              : `/entries/${game.id}/edit`,
            label: game.label || untitled,
            sub: role,
          })
        else if (role && !row.sub.split(separator).includes(role))
          row.sub = row.sub ? `${row.sub}${separator}${role}` : role
      }
      continue
    }
    sections.push({
      key,
      title: referenceTitle(group, definitions),
      total: group.total,
      rows: group.items.map(item => ({
        key: String(item.statement_id),
        to: `/entries/${item.entry.id}/edit`,
        label: item.entry.label || untitled,
        sub: (key === 'APPEARANCE:CREDIT' ? item.works : [...item.works, ...item.credits]).join(
          separator,
        ),
      })),
    })
  }
  if (works.size)
    sections.unshift({
      key: 'works',
      title: translate('wiki.reference.works'),
      total: works.size,
      rows: [...works.values()],
    })
  return sections
}
