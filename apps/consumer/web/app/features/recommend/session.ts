import { VISITOR_COOKIE } from '#shared/utils/visitor'

const VISITOR_KEY = 'hikari:visitor'
const RECENT_LIMIT = 3

export type RecommendKind = 'galgame' | 'light_novel' | 'manga'

function read(storage: Storage, key: string) {
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

function write(storage: Storage, key: string, value: string) {
  try {
    storage.setItem(key, value)
  } catch {
    /* empty */
  }
}

let fresh = false

export function visitorId(): string | undefined {
  const stored = read(localStorage, VISITOR_KEY)
  if (!stored) {
    write(localStorage, VISITOR_KEY, crypto.randomUUID())
    fresh = true
  }
  const id = stored ?? read(localStorage, VISITOR_KEY) ?? undefined
  if (id && !document.cookie.includes(`${VISITOR_COOKIE}=${id}`))
    document.cookie = `${VISITOR_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`
  return id
}

export function knownVisitor(): string | undefined {
  const id = visitorId()
  return fresh ? undefined : id
}

export function settleVisitor() {
  fresh = false
}

function recentKey(kind: RecommendKind) {
  return `hikari:recent:${kind}`
}

export function recentWorks(kind: RecommendKind, current: number): number[] {
  const stored = read(sessionStorage, recentKey(kind))
  const list = stored ? (JSON.parse(stored) as number[]) : []
  return list.filter(id => id !== current).slice(0, RECENT_LIMIT - 1)
}

export function pushRecent(kind: RecommendKind, id: number) {
  write(
    sessionStorage,
    recentKey(kind),
    JSON.stringify([id, ...recentWorks(kind, id)].slice(0, RECENT_LIMIT)),
  )
}

function clickKey(kind: RecommendKind, id: number) {
  return `hikari:recommended:${kind}:${id}`
}

export function markRecommended(kind: RecommendKind, id: number) {
  write(sessionStorage, clickKey(kind, id), '1')
}

export function takeRecommended(kind: RecommendKind, id: number) {
  const key = clickKey(kind, id)
  const marked = read(sessionStorage, key) === '1'
  if (marked) sessionStorage.removeItem(key)
  return marked
}
