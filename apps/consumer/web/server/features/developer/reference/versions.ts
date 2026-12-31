import v3Spec from '@hikarinagi/api-contract/openapi/open.json'
import v4Spec from '@hikarinagi/api-contract/openapi/open-v4.json'
import type { ReferenceVersion } from '~/features/developer/versions'
import type { ReferenceAuth, SpecDoc } from './types'

export const REFERENCE_SPECS: Record<ReferenceVersion, SpecDoc> = {
  v4: v4Spec as unknown as SpecDoc,
  v3: v3Spec as unknown as SpecDoc,
}

export const TAG_AUTH: Record<string, ReferenceAuth> = {
  'catalog-works': 'app',
  'catalog-entities': 'app',
  'catalog-find': 'app',
  'catalog-sync': 'app',
  'user-profile': 'user',
  'user-records': 'user',
  'user-collections': 'user',
  'user-recommendations': 'user',
  open: 'app',
  'open-user-profile': 'user',
  'open-user-rate': 'user',
  'open-user-collection': 'user',
}

export const V3_SUCCESSORS: Record<string, string[]> = {
  'catalog.changes': ['sync.changes'],
  'catalog.snapshot': ['sync.snapshot'],
  'character.get': ['catalog.character.get', 'catalog.character.appearances'],
  'galgame.get': ['catalog.galgame.get', 'catalog.galgame.releases'],
  'galgame.characters.list': ['catalog.galgame.characters'],
  'galgame.developers.list': ['catalog.galgame.credits'],
  'galgame.producers.list': ['catalog.galgame.credits'],
  'galgame.relations.list': ['catalog.galgame.relations'],
  'galgame.staff.list': ['catalog.galgame.credits'],
  'light-novel.get': ['catalog.light-novel.get'],
  'light-novel.characters.list': ['catalog.light-novel.characters'],
  'light-novel.people.list': ['catalog.light-novel.credits'],
  'light-novel.producers.list': ['catalog.light-novel.credits'],
  'light-novel.volumes.list': ['catalog.light-novel.volumes'],
  'manga.get': ['catalog.manga.get'],
  'manga.characters.list': ['catalog.manga.characters'],
  'manga.people.list': ['catalog.manga.credits'],
  'manga.producers.list': ['catalog.manga.credits'],
  'manga.volumes.list': ['catalog.manga.volumes'],
  'person.get': ['catalog.person.get'],
  'producer.get': ['catalog.producer.get'],
  search: ['catalog.search'],
  'user.profile.get': ['me.get'],
  'user.collection.list': ['me.collections.list'],
  'user.collection.create': ['me.collections.create'],
  'user.collection.remove': ['me.collections.remove'],
  'user.collection.get': ['me.collections.get'],
  'user.collection.update': ['me.collections.update'],
  'user.collection.items.list': ['me.collections.items.list'],
  'user.collection.galgame.add': ['me.collections.galgame.add'],
  'user.collection.galgame.remove': ['me.collections.galgame.remove'],
  'user.collection.light-novel.add': ['me.collections.light-novel.add'],
  'user.collection.light-novel.remove': ['me.collections.light-novel.remove'],
  'user.collection.manga.add': ['me.collections.manga.add'],
  'user.collection.manga.remove': ['me.collections.manga.remove'],
  'user.rate.list': ['me.records.list'],
  'user.rate.galgame.batch': ['me.records.galgame.batch'],
  'user.rate.galgame.withdraw': ['me.records.galgame.remove'],
  'user.rate.galgame.get': ['me.records.galgame.get'],
  'user.rate.galgame.upsert': ['me.records.galgame.save'],
  'user.rate.light-novel.batch': ['me.records.light-novel.batch'],
  'user.rate.light-novel.withdraw': ['me.records.light-novel.remove'],
  'user.rate.light-novel.get': ['me.records.light-novel.get'],
  'user.rate.light-novel.upsert': ['me.records.light-novel.save'],
  'user.rate.manga.batch': ['me.records.manga.batch'],
  'user.rate.manga.withdraw': ['me.records.manga.remove'],
  'user.rate.manga.get': ['me.records.manga.get'],
  'user.rate.manga.upsert': ['me.records.manga.save'],
}

export function counterpartsOf(version: ReferenceVersion, id: string): string[] {
  if (version === 'v3') return V3_SUCCESSORS[id] ?? []
  return Object.entries(V3_SUCCESSORS)
    .filter(([, successors]) => successors.includes(id))
    .map(([old]) => old)
}
