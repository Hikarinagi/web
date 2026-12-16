import type {
  CubismMotion3Json,
  Live2DModelManifest,
  Live2DModelSpec,
  ModelMotionRef,
} from '@hikarinagi/live2d-core'
import type { MascotCharacterId } from './bus'
import { loadManifest, resolveModelUrl, resolveRelativeUrl } from './config'

type CoreModule = typeof import('@hikarinagi/live2d-core')

const modelCache = new Map<string, Live2DModelSpec>()
const motionDocCache = new Map<string, Promise<CubismMotion3Json | null>>()

function withContentVersion(url: string, contentHash?: string): string {
  if (!contentHash) return url
  return `${url}${url.includes('?') ? '&' : '?'}v=${encodeURIComponent(contentHash)}`
}

export async function fetchModel(
  character: MascotCharacterId,
  coreMod: CoreModule,
  outfitId?: string,
): Promise<{ spec: Live2DModelSpec; modelUrl: string; baseUrl: string }> {
  await loadManifest()
  const modelUrl = resolveModelUrl(character, outfitId)
  if (!modelUrl) throw new Error(`Missing manifest entry for character "${character}"`)
  const baseUrl = modelUrl.slice(0, modelUrl.lastIndexOf('/'))
  const cached = modelCache.get(modelUrl)
  if (cached) return { spec: cached, modelUrl, baseUrl }
  const res = await fetch(modelUrl, { cache: 'no-cache' })
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${modelUrl}`)
  const raw = (await res.json()) as Live2DModelSpec | Live2DModelManifest
  const versionHash = raw.contentHash
  const resolved = await coreMod.resolveModelSpec(raw, async relFile => {
    const fileUrl = withContentVersion(resolveRelativeUrl(modelUrl, relFile), versionHash)
    const fileRes = await fetch(fileUrl)
    if (!fileRes.ok) throw new Error(`HTTP ${fileRes.status} fetching ${fileUrl}`)
    return fileRes.json()
  })
  const spec: Live2DModelSpec = versionHash
    ? {
        ...resolved,
        textures: resolved.textures.map(tex => ({
          ...tex,
          src: withContentVersion(tex.src, versionHash),
        })),
      }
    : resolved
  modelCache.set(modelUrl, spec)
  return { spec, modelUrl, baseUrl }
}

function fetchMotionDoc(url: string): Promise<CubismMotion3Json | null> {
  let cached = motionDocCache.get(url)
  if (!cached) {
    cached = fetch(url)
      .then(res => (res.ok ? (res.json() as Promise<CubismMotion3Json>) : null))
      .catch(() => null)
    motionDocCache.set(url, cached)
  }
  return cached
}

export async function fetchModelMotions(
  spec: Live2DModelSpec,
  modelUrl: string,
): Promise<Array<readonly [ModelMotionRef, CubismMotion3Json]>> {
  const entries = spec.motions ?? []
  if (entries.length === 0) return []
  const resolved = await Promise.all(
    entries.map(async entry => {
      const url = resolveRelativeUrl(modelUrl, entry.file)
      const json = await fetchMotionDoc(url)
      return json ? ([entry, json] as const) : null
    }),
  )
  return resolved.filter(
    (item): item is readonly [ModelMotionRef, CubismMotion3Json] => item !== null,
  )
}
