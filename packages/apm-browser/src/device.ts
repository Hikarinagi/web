import { newUuid } from './ids.js'
import type { SessionStorageLike } from './session.js'

export const DEVICE_STORAGE_KEY = 'hikari_apm_device'

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

export function loadDeviceId(storage: SessionStorageLike | null): string {
  try {
    const stored = storage?.getItem(DEVICE_STORAGE_KEY)
    if (stored && UUID_V4.test(stored)) return stored
  } catch {}
  const id = newUuid()
  try {
    storage?.setItem(DEVICE_STORAGE_KEY, id)
  } catch {}
  return id
}
