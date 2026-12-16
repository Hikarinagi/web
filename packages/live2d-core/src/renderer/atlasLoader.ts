import type { Live2DModelSpec, TexturePageSpec } from '../schema/types.js'
import type { GlContext } from './shaders.js'

export interface AlphaMaskBuffer {
  readonly width: number
  readonly height: number
  readonly data: Uint8Array
}

export interface LoadedAtlasPage {
  readonly index: number
  readonly width: number
  readonly height: number
  readonly texture: WebGLTexture
  readonly alphaMask: AlphaMaskBuffer | null
}

export interface LoadedAtlasPack {
  readonly key: string
  readonly pages: readonly LoadedAtlasPage[]
}

const DEFAULT_MAX_MASK_DIM = 512

function isPowerOfTwo(v: number): boolean {
  return v > 0 && (v & (v - 1)) === 0
}

export function resolveTextureUrl(src: string, baseUrl?: string): string {
  if (!baseUrl) return src
  if (/^(?:https?:|data:|blob:|\/)/i.test(src)) return src
  const trimmed = baseUrl.endsWith('/')
    ? baseUrl
    : baseUrl.endsWith('.json')
      ? baseUrl.slice(0, baseUrl.lastIndexOf('/') + 1)
      : `${baseUrl}/`
  const cleanSrc = src.startsWith('./') ? src.slice(2) : src
  return `${trimmed}${cleanSrc}`
}

export function getModelCacheKey(spec: Live2DModelSpec): string {
  return `${spec.id}::${spec.contentHash ?? spec.version}`
}

export function sampleAlphaMask(mask: AlphaMaskBuffer | null, u: number, v: number): number {
  if (!mask) return 255
  const cx = Math.max(0, Math.min(mask.width - 1, Math.floor(u * mask.width)))
  const cy = Math.max(0, Math.min(mask.height - 1, Math.floor(v * mask.height)))
  return mask.data[cy * mask.width + cx] ?? 0
}

type DecodedAtlasImage = ImageBitmap | HTMLImageElement

async function decodeImage(url: string): Promise<DecodedAtlasImage> {
  if (typeof fetch === 'function' && typeof createImageBitmap === 'function') {
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`HTTP ${response.status} loading texture ${url}`)
      const blob = await response.blob()
      return await createImageBitmap(blob)
    } catch {}
  }

  return new Promise<HTMLImageElement>((resolve, reject) => {
    if (typeof Image === 'undefined') {
      reject(new Error(`Cannot decode texture image outside browser environment: ${url}`))
      return
    }
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(
          () => resolve(img),
          () => resolve(img),
        )
      } else {
        resolve(img)
      }
    }
    img.onerror = () => reject(new Error(`Failed to load texture image: ${url}`))
    img.src = url
  })
}

function extractAlphaMask(
  source: DecodedAtlasImage,
  srcW: number,
  srcH: number,
  maxDim = DEFAULT_MAX_MASK_DIM,
): AlphaMaskBuffer | null {
  const scale = Math.min(1, maxDim / Math.max(1, srcW, srcH))
  const maskW = Math.max(1, Math.round(srcW * scale))
  const maskH = Math.max(1, Math.round(srcH * scale))

  let ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null
  try {
    if (typeof OffscreenCanvas !== 'undefined') {
      const offscreen = new OffscreenCanvas(maskW, maskH)
      ctx = offscreen.getContext('2d', { willReadFrequently: true })
    } else if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas')
      canvas.width = maskW
      canvas.height = maskH
      ctx = canvas.getContext('2d', { willReadFrequently: true })
    }
  } catch {
    return null
  }
  if (!ctx) return null

  try {
    ctx.clearRect(0, 0, maskW, maskH)
    ctx.drawImage(source, 0, 0, maskW, maskH)
    const rgba = ctx.getImageData(0, 0, maskW, maskH).data
    const alpha = new Uint8Array(maskW * maskH)
    for (let i = 0; i < alpha.length; i++) {
      alpha[i] = rgba[i * 4 + 3] ?? 0
    }
    return { width: maskW, height: maskH, data: alpha }
  } catch {
    return null
  }
}

function uploadTexture(
  gl: GlContext,
  gl2: boolean,
  source: DecodedAtlasImage,
  width: number,
  height: number,
): WebGLTexture {
  const tex = gl.createTexture()
  if (!tex) throw new Error('Failed to create WebGL texture')

  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)

  const canMipmap = gl2 || (isPowerOfTwo(width) && isPowerOfTwo(height))
  if (canMipmap) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.generateMipmap(gl.TEXTURE_2D)
  } else {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  }

  gl.bindTexture(gl.TEXTURE_2D, null)
  return tex
}

function closeDecoded(img: DecodedAtlasImage): void {
  if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) {
    img.close()
  }
}

export class AtlasResourceCache {
  private entries: LoadedAtlasPack[] = []
  private readonly maxEntries: number

  constructor(maxEntries = 3) {
    this.maxEntries = Math.max(1, maxEntries)
  }

  public get(key: string): LoadedAtlasPack | null {
    const idx = this.entries.findIndex(e => e.key === key)
    if (idx < 0) return null
    const entry = this.entries.splice(idx, 1)[0]
    if (!entry) return null
    this.entries.unshift(entry)
    return entry
  }

  public async loadPack(
    gl: GlContext,
    gl2: boolean,
    key: string,
    specs: readonly TexturePageSpec[],
    baseUrl?: string,
    isStale?: () => boolean,
  ): Promise<LoadedAtlasPack | null> {
    const existing = this.get(key)
    if (existing) return existing

    const decoded = await Promise.all(
      specs.map(spec => decodeImage(resolveTextureUrl(spec.src, baseUrl))),
    )

    if (isStale?.()) {
      for (const img of decoded) closeDecoded(img)
      return null
    }

    const recheck = this.get(key)
    if (recheck) {
      for (const img of decoded) closeDecoded(img)
      return recheck
    }

    const pages: LoadedAtlasPage[] = []
    try {
      for (let i = 0; i < specs.length; i++) {
        const spec = specs[i]
        const img = decoded[i]
        if (!spec || !img) continue
        const naturalW =
          'naturalWidth' in img ? img.naturalWidth || spec.width : img.width || spec.width
        const naturalH =
          'naturalHeight' in img ? img.naturalHeight || spec.height : img.height || spec.height
        const alphaMask = extractAlphaMask(img, naturalW, naturalH)
        const texture = uploadTexture(gl, gl2, img, naturalW, naturalH)
        pages.push({
          index: i,
          width: spec.width || naturalW,
          height: spec.height || naturalH,
          texture,
          alphaMask,
        })
      }
    } catch (err) {
      for (const p of pages) gl.deleteTexture(p.texture)
      throw err
    } finally {
      for (const img of decoded) closeDecoded(img)
    }

    const pack: LoadedAtlasPack = { key, pages }
    this.entries.unshift(pack)
    while (this.entries.length > this.maxEntries) {
      const evicted = this.entries.pop()
      if (evicted) {
        for (const p of evicted.pages) gl.deleteTexture(p.texture)
      }
    }
    return pack
  }

  public clear(gl: GlContext | null, contextLost = false): void {
    if (gl && !contextLost) {
      for (const pack of this.entries) {
        for (const p of pack.pages) gl.deleteTexture(p.texture)
      }
    }
    this.entries = []
  }

  public size(): number {
    return this.entries.length
  }
}
