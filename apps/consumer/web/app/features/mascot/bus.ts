import type { ParticleKind } from '@hikarinagi/live2d-core'
import type { MessageKey } from '~~/i18n/keys'

export type MascotCharacterId = string
export type MascotMode = 'expanded' | 'bookmark' | 'hidden'
export type MascotDockSide = 'left' | 'right'
export type MascotParticleKind = ParticleKind
export type MascotClipId = string

export type MascotHitZone = string

export interface MascotSpeechAction {
  kind: 'checkin' | 'navigate' | 'fortune'
  labelKey: MessageKey
  to?: string
}

export interface MascotSpeakEvent {
  key: MessageKey
  params?: Record<string, string | number>
  expression?: string
  clip?: MascotClipId
  fx?: MascotParticleKind
  tempProp?: { id: string; durationMs: number }
  action?: MascotSpeechAction
}

export interface MascotEventMap {
  'checkin:success': { points?: number; streak?: number }
  'lottery:win': { title?: string }
  'lottery:miss': { title?: string }
  'nsfw:toggle': { revealed: boolean; count?: number }
  'fortune:draw': Record<never, never>
  'fortune:reveal': { again: boolean }
  'fortune:miss': Record<never, never>
  'newYear:wish': Record<never, never>
  speak: MascotSpeakEvent
}

export type MascotEventName = keyof MascotEventMap
type Listener<K extends MascotEventName> = (payload: MascotEventMap[K]) => void

const listeners = new Map<MascotEventName, Set<Listener<MascotEventName>>>()

export function emitMascotEvent<K extends MascotEventName>(
  event: K,
  payload: MascotEventMap[K],
): void {
  const bucket = listeners.get(event)
  if (!bucket || bucket.size === 0) return
  for (const fn of [...bucket]) {
    fn(payload)
  }
}

export function onMascotEvent<K extends MascotEventName>(
  event: K,
  listener: Listener<K>,
): () => void {
  let bucket = listeners.get(event)
  if (!bucket) {
    bucket = new Set()
    listeners.set(event, bucket)
  }
  const wrapped = listener as Listener<MascotEventName>
  bucket.add(wrapped)
  return () => {
    bucket.delete(wrapped)
    if (bucket.size === 0) listeners.delete(event)
  }
}

export function clearMascotBus(): void {
  listeners.clear()
}
