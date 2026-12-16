import { parseExp3, parsePose3 } from '../animation/motion3.js'
import type {
  CubismExp3Json,
  CubismPose3Json,
  ExpressionSpec,
  Live2DModelExpressionsFile,
  Live2DModelGeometryFile,
  Live2DModelManifest,
  Live2DModelSpec,
  ModelExpressionRef,
  Physics3Json,
  PoseSpec,
} from './types.js'

export type JsonFileLoader = (relativeFile: string) => Promise<unknown>

function isCubismPose3(raw: unknown): raw is CubismPose3Json {
  return Boolean(raw && typeof raw === 'object' && Array.isArray((raw as CubismPose3Json).Groups))
}

function expandExpressionsFile(file: Live2DModelExpressionsFile): ModelExpressionRef[] {
  const baseParts = file.baseParts ?? {}
  const defaultIn = file.defaultFadeInTime ?? 0.14
  const defaultOut = file.defaultFadeOutTime ?? 0.2
  return file.expressions.map((expr): ModelExpressionRef => {
    const mergedParts =
      Object.keys(baseParts).length > 0 || expr.partOpacities
        ? { ...baseParts, ...(expr.partOpacities ?? {}) }
        : undefined
    const spec: ExpressionSpec = {
      id: expr.id,
      fadeInTime: expr.fadeInTime ?? defaultIn,
      fadeOutTime: expr.fadeOutTime ?? defaultOut,
      parameters: expr.parameters,
      ...(mergedParts ? { partOpacities: mergedParts } : {}),
    }
    return { id: expr.id, spec }
  })
}

export async function resolveModelSpec(
  raw: Live2DModelSpec | Live2DModelManifest,
  loadJson: JsonFileLoader,
): Promise<Live2DModelSpec> {
  const manifest = raw as Live2DModelManifest
  const [geometry, poseRaw, physicsRaw, exprFileRaw] = await Promise.all([
    manifest.geometryFile
      ? (loadJson(manifest.geometryFile) as Promise<Live2DModelGeometryFile>)
      : Promise.resolve(null),
    manifest.poseFile ? loadJson(manifest.poseFile) : Promise.resolve(null),
    manifest.physicsFile
      ? (loadJson(manifest.physicsFile) as Promise<Physics3Json>)
      : Promise.resolve(null),
    manifest.expressionsFile
      ? (loadJson(manifest.expressionsFile) as Promise<Live2DModelExpressionsFile>)
      : Promise.resolve(null),
  ])

  const pose: PoseSpec | undefined = poseRaw
    ? isCubismPose3(poseRaw)
      ? parsePose3(poseRaw)
      : (poseRaw as PoseSpec)
    : manifest.pose

  const physics: Physics3Json | undefined = physicsRaw ?? manifest.physics

  let expressions: readonly ModelExpressionRef[] | undefined = exprFileRaw
    ? expandExpressionsFile(exprFileRaw)
    : manifest.expressions

  if (expressions && expressions.some(e => !e.spec && e.file)) {
    expressions = await Promise.all(
      expressions.map(async entry => {
        if (entry.spec || !entry.file) return entry
        const expJson = (await loadJson(entry.file)) as CubismExp3Json
        return { id: entry.id, file: entry.file, spec: parseExp3(expJson, entry.id) }
      }),
    )
  }

  return {
    schema: 4,
    id: manifest.id,
    version: manifest.version,
    ...(manifest.contentHash ? { contentHash: manifest.contentHash } : {}),
    canvasWidth: manifest.canvasWidth,
    canvasHeight: manifest.canvasHeight,
    textures: manifest.textures,
    parameters: geometry?.parameters ?? manifest.parameters ?? [],
    parts: geometry?.parts ?? manifest.parts ?? [],
    deformers: geometry?.deformers ?? manifest.deformers ?? [],
    meshes: geometry?.meshes ?? manifest.meshes ?? [],
    ...((geometry?.glues ?? manifest.glues) ? { glues: geometry?.glues ?? manifest.glues } : {}),
    ...((geometry?.hitAreas ?? manifest.hitAreas)
      ? { hitAreas: geometry?.hitAreas ?? manifest.hitAreas }
      : {}),
    ...((geometry?.groups ?? manifest.groups)
      ? { groups: geometry?.groups ?? manifest.groups }
      : {}),
    ...(pose ? { pose } : {}),
    ...(physics ? { physics } : {}),
    ...(expressions ? { expressions } : {}),
    ...(manifest.motions ? { motions: manifest.motions } : {}),
    ...(manifest.breath ? { breath: manifest.breath } : {}),
    ...(manifest.lookAt ? { lookAt: manifest.lookAt } : {}),
    ...(manifest.symmetry ? { symmetry: manifest.symmetry } : {}),
  }
}
