import { toast } from '@hina-ui/vue'
import type { MediaValue } from '../types'

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']

export function isAcceptedImage(source: File | Blob): boolean {
  return IMAGE_TYPES.includes(source.type)
}

let limitPromise: Promise<number | null> | null = null
function getImageLimit(): Promise<number | null> {
  limitPromise ??= hikariRequest('/api/v3/uploads/images/limits')
    .then(r => r.max_image_bytes)
    .catch((): number | null => {
      limitPromise = null
      return null
    })
  return limitPromise
}

export async function validateImage(source: File | Blob): Promise<boolean> {
  if (!isAcceptedImage(source)) {
    toast.danger(translate('mediaLibrary.upload.unsupported'))
    return false
  }
  const max = await getImageLimit()
  if (max && source.size > max) {
    toast.danger(translate('mediaLibrary.upload.tooLarge', { size: Math.floor(max / 1024 / 1024) }))
    return false
  }
  return true
}

export async function uploadImage(
  source: File | Blob,
  options: { trim?: 'portrait' | 'logo' } = {},
): Promise<MediaValue | null> {
  if (!(await validateImage(source))) return null

  const form = new FormData()
  form.append('file', source)
  try {
    const result = await hikariRequest('/api/v3/uploads/images', {
      method: 'POST',
      body: form,
      query:
        options.trim === 'logo'
          ? { logo: true }
          : options.trim === 'portrait'
            ? { trim: true }
            : undefined,
    })
    return { id: result.id, src: result.src, width: result.width, height: result.height }
  } catch {
    return null
  }
}

export async function uploadProfileImage(source: File | Blob): Promise<MediaValue | null> {
  if (!(await validateImage(source))) return null

  const form = new FormData()
  form.append('file', source)
  try {
    const result = await hikariRequest('/api/v3/uploads/images/profile', {
      method: 'POST',
      body: form,
    })
    return { id: result.id, src: result.src, width: result.width, height: result.height }
  } catch {
    return null
  }
}
