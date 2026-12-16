import type {
  ArtMeshSpec,
  DeformerSpec,
  Live2DModelSpec,
  ParamAxisSpec,
  SchemaValidationIssue,
  SchemaValidationResult,
} from './types.js'

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v)
}

function isNonEmptyStr(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0
}

function isVec2(v: unknown): v is readonly [number, number] {
  return Array.isArray(v) && v.length === 2 && isFiniteNum(v[0]) && isFiniteNum(v[1])
}

function validateAxes(
  axes: readonly ParamAxisSpec[] | undefined,
  paramIds: ReadonlySet<string>,
  path: string,
  push: (p: string, msg: string) => void,
): number {
  if (!axes || axes.length === 0) return 0
  let total = 1
  for (let i = 0; i < axes.length; i++) {
    const axis = axes[i]
    const ap = `${path}[${i}]`
    if (!axis || !isNonEmptyStr(axis.paramId)) {
      push(`${ap}.paramId`, 'axis paramId must be non-empty string')
      return 0
    }
    if (!paramIds.has(axis.paramId)) {
      push(`${ap}.paramId`, `unknown parameter "${axis.paramId}"`)
    }
    if (!Array.isArray(axis.keys) || axis.keys.length === 0) {
      push(`${ap}.keys`, 'axis keys must be non-empty array')
      return 0
    }
    for (let k = 0; k < axis.keys.length; k++) {
      const kv = axis.keys[k]
      if (!isFiniteNum(kv)) {
        push(`${ap}.keys[${k}]`, 'axis key must be finite number')
      } else if (k > 0 && kv <= axis.keys[k - 1]!) {
        push(`${ap}.keys[${k}]`, 'axis keys must be strictly ascending')
      }
    }
    total *= axis.keys.length
  }
  return total
}

function validateBlendShapes(
  layers:
    | readonly {
        readonly axes: readonly ParamAxisSpec[]
        readonly keyforms: readonly (readonly number[])[]
      }[]
    | undefined,
  stride: number,
  paramIds: ReadonlySet<string>,
  path: string,
  push: (p: string, msg: string) => void,
): void {
  if (!layers || layers.length === 0) return
  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i]
    const lp = `${path}[${i}]`
    if (!layer) {
      push(lp, 'blendShape layer must be an object')
      continue
    }
    const expected = validateAxes(layer.axes, paramIds, `${lp}.axes`, push)
    if (expected === 0) {
      push(`${lp}.axes`, 'blendShape layer requires non-empty axes')
      continue
    }
    if (!Array.isArray(layer.keyforms) || layer.keyforms.length !== expected) {
      push(`${lp}.keyforms`, `expected ${expected} blendShape keyforms`)
    } else {
      for (let k = 0; k < layer.keyforms.length; k++) {
        const kf = layer.keyforms[k]
        if (!Array.isArray(kf) || kf.length !== stride || !kf.every(isFiniteNum)) {
          push(`${lp}.keyforms[${k}]`, `expected ${stride} finite floats`)
        }
      }
    }
  }
}

function validateDeformer(
  def: DeformerSpec,
  idx: number,
  paramIds: ReadonlySet<string>,
  push: (p: string, msg: string) => void,
): void {
  const dp = `deformers[${idx}]`
  if (!isNonEmptyStr(def.id)) push(`${dp}.id`, 'deformer id must be non-empty string')

  if (def.kind === 'rotation') {
    if (!isVec2(def.origin)) push(`${dp}.origin`, 'origin must be [x, y]')
    const expected = validateAxes(def.axes, paramIds, `${dp}.axes`, push)
    if (expected > 0) {
      if (!Array.isArray(def.keyforms) || def.keyforms.length !== expected) {
        push(`${dp}.keyforms`, `expected ${expected} keyforms matching axes product`)
      } else {
        for (let k = 0; k < def.keyforms.length; k++) {
          const kf = def.keyforms[k]
          if (!Array.isArray(kf) || kf.length !== 5 || !kf.every(isFiniteNum)) {
            push(`${dp}.keyforms[${k}]`, 'rotation keyform must be 5 finite numbers')
          }
        }
      }
    }
    validateBlendShapes(def.blendShapes, 5, paramIds, `${dp}.blendShapes`, push)
  } else if (def.kind === 'warp') {
    if (!Number.isInteger(def.cols) || def.cols < 1) push(`${dp}.cols`, 'cols must be integer >= 1')
    if (!Number.isInteger(def.rows) || def.rows < 1) push(`${dp}.rows`, 'rows must be integer >= 1')
    if (
      !def.bounds ||
      !isFiniteNum(def.bounds.x) ||
      !isFiniteNum(def.bounds.y) ||
      !isFiniteNum(def.bounds.w) ||
      def.bounds.w <= 0 ||
      !isFiniteNum(def.bounds.h) ||
      def.bounds.h <= 0
    ) {
      push(`${dp}.bounds`, 'warp bounds must have finite x/y and positive w/h')
    }
    const ptFloats = (def.cols + 1) * (def.rows + 1) * 2
    if (def.basePoints !== undefined) {
      if (
        !Array.isArray(def.basePoints) ||
        def.basePoints.length !== ptFloats ||
        !def.basePoints.every(isFiniteNum)
      ) {
        push(`${dp}.basePoints`, `basePoints must contain ${ptFloats} finite numbers`)
      }
    }
    const expected = validateAxes(def.axes, paramIds, `${dp}.axes`, push)
    if (expected > 0) {
      if (!Array.isArray(def.keyforms) || def.keyforms.length !== expected) {
        push(`${dp}.keyforms`, `expected ${expected} warp keyforms matching axes product`)
      } else {
        for (let k = 0; k < def.keyforms.length; k++) {
          const kf = def.keyforms[k]
          if (!Array.isArray(kf) || kf.length !== ptFloats || !kf.every(isFiniteNum)) {
            push(`${dp}.keyforms[${k}]`, `warp keyform must contain ${ptFloats} finite numbers`)
          }
        }
      }
    }
    validateBlendShapes(def.blendShapes, ptFloats, paramIds, `${dp}.blendShapes`, push)
  } else {
    push(`${dp}.kind`, 'deformer kind must be "rotation" or "warp"')
  }
}

function validateMesh(
  mesh: ArtMeshSpec,
  idx: number,
  textureCount: number,
  partIds: ReadonlySet<string>,
  deformerIds: ReadonlySet<string>,
  paramIds: ReadonlySet<string>,
  push: (p: string, msg: string) => void,
): void {
  const mp = `meshes[${idx}]`
  if (!isNonEmptyStr(mesh.id)) push(`${mp}.id`, 'mesh id must be non-empty string')
  if (
    !Number.isInteger(mesh.textureIndex) ||
    mesh.textureIndex < 0 ||
    mesh.textureIndex >= textureCount
  ) {
    push(`${mp}.textureIndex`, `textureIndex must be in [0, ${textureCount - 1}]`)
  }
  if (mesh.partId !== undefined && !partIds.has(mesh.partId)) {
    push(`${mp}.partId`, `unknown partId "${mesh.partId}"`)
  }
  if (mesh.parentDeformerId !== undefined && !deformerIds.has(mesh.parentDeformerId)) {
    push(`${mp}.parentDeformerId`, `unknown parentDeformerId "${mesh.parentDeformerId}"`)
  }

  let vertCount = 0
  if (mesh.vertices !== undefined || mesh.uvs !== undefined || mesh.indices !== undefined) {
    if (
      !Array.isArray(mesh.vertices) ||
      mesh.vertices.length < 6 ||
      mesh.vertices.length % 2 !== 0 ||
      !mesh.vertices.every(isFiniteNum)
    ) {
      push(`${mp}.vertices`, 'custom vertices must have even length >= 6 of finite numbers')
    } else {
      vertCount = mesh.vertices.length / 2
    }
    if (
      !Array.isArray(mesh.uvs) ||
      mesh.uvs.length !== vertCount * 2 ||
      !mesh.uvs.every(isFiniteNum)
    ) {
      push(`${mp}.uvs`, 'custom uvs must match vertices length with finite numbers')
    }
    if (!Array.isArray(mesh.indices) || mesh.indices.length < 3 || mesh.indices.length % 3 !== 0) {
      push(`${mp}.indices`, 'custom indices length must be a positive multiple of 3')
    } else {
      for (let i = 0; i < mesh.indices.length; i++) {
        const vi = mesh.indices[i]!
        if (!Number.isInteger(vi) || vi < 0 || vi >= vertCount) {
          push(`${mp}.indices[${i}]`, `vertex index ${vi} out of range [0, ${vertCount - 1}]`)
          break
        }
      }
    }
  } else {
    if (!mesh.bounds || mesh.bounds.w <= 0 || mesh.bounds.h <= 0) {
      push(`${mp}.bounds`, 'grid mesh requires bounds with positive w/h')
    }
    if (!mesh.atlasRect || mesh.atlasRect.w <= 0 || mesh.atlasRect.h <= 0) {
      push(`${mp}.atlasRect`, 'grid mesh requires atlasRect with positive w/h')
    }
    const cols = Math.max(1, mesh.meshCols ?? 1)
    const rows = Math.max(1, mesh.meshRows ?? 1)
    vertCount = (cols + 1) * (rows + 1)
  }

  const vExpected = validateAxes(mesh.vertexAxes, paramIds, `${mp}.vertexAxes`, push)
  if (vExpected > 0) {
    if (!Array.isArray(mesh.vertexKeyforms) || mesh.vertexKeyforms.length !== vExpected) {
      push(`${mp}.vertexKeyforms`, `expected ${vExpected} vertex keyforms`)
    } else {
      for (let k = 0; k < mesh.vertexKeyforms.length; k++) {
        const kf = mesh.vertexKeyforms[k]
        if (!Array.isArray(kf) || kf.length !== vertCount * 2 || !kf.every(isFiniteNum)) {
          push(`${mp}.vertexKeyforms[${k}]`, `expected ${vertCount * 2} finite floats`)
        }
      }
    }
  }
  validateBlendShapes(
    mesh.vertexBlendShapes,
    vertCount * 2,
    paramIds,
    `${mp}.vertexBlendShapes`,
    push,
  )

  const mcExpected = validateAxes(mesh.multiplyColorAxes, paramIds, `${mp}.multiplyColorAxes`, push)
  if (mcExpected > 0) {
    if (
      !Array.isArray(mesh.multiplyColorKeyforms) ||
      mesh.multiplyColorKeyforms.length !== mcExpected
    ) {
      push(`${mp}.multiplyColorKeyforms`, `expected ${mcExpected} multiplyColor keyforms`)
    } else {
      for (let k = 0; k < mesh.multiplyColorKeyforms.length; k++) {
        const kf = mesh.multiplyColorKeyforms[k]
        if (!Array.isArray(kf) || kf.length !== 4 || !kf.every(isFiniteNum)) {
          push(`${mp}.multiplyColorKeyforms[${k}]`, 'expected 4 finite color floats')
        }
      }
    }
  }

  const scExpected = validateAxes(mesh.screenColorAxes, paramIds, `${mp}.screenColorAxes`, push)
  if (scExpected > 0) {
    if (
      !Array.isArray(mesh.screenColorKeyforms) ||
      mesh.screenColorKeyforms.length !== scExpected
    ) {
      push(`${mp}.screenColorKeyforms`, `expected ${scExpected} screenColor keyforms`)
    } else {
      for (let k = 0; k < mesh.screenColorKeyforms.length; k++) {
        const kf = mesh.screenColorKeyforms[k]
        if (!Array.isArray(kf) || kf.length !== 4 || !kf.every(isFiniteNum)) {
          push(`${mp}.screenColorKeyforms[${k}]`, 'expected 4 finite color floats')
        }
      }
    }
  }

  const oExpected = validateAxes(mesh.opacityAxes, paramIds, `${mp}.opacityAxes`, push)
  if (
    oExpected > 0 &&
    (!Array.isArray(mesh.opacityKeyforms) ||
      mesh.opacityKeyforms.length !== oExpected ||
      !mesh.opacityKeyforms.every(isFiniteNum))
  ) {
    push(`${mp}.opacityKeyforms`, `expected ${oExpected} finite opacity keyforms`)
  }

  const dExpected = validateAxes(mesh.drawOrderAxes, paramIds, `${mp}.drawOrderAxes`, push)
  if (
    dExpected > 0 &&
    (!Array.isArray(mesh.drawOrderKeyforms) ||
      mesh.drawOrderKeyforms.length !== dExpected ||
      !mesh.drawOrderKeyforms.every(isFiniteNum))
  ) {
    push(`${mp}.drawOrderKeyforms`, `expected ${dExpected} finite drawOrder keyforms`)
  }

  if (mesh.skinning !== undefined) {
    const sk = mesh.skinning
    if (!Array.isArray(sk.deformerIds) || sk.deformerIds.length === 0) {
      push(`${mp}.skinning.deformerIds`, 'skinning requires non-empty deformerIds')
    } else {
      for (let b = 0; b < sk.deformerIds.length; b++) {
        const bid = sk.deformerIds[b]!
        if (!deformerIds.has(bid)) {
          push(`${mp}.skinning.deformerIds[${b}]`, `unknown skinning deformer "${bid}"`)
        }
      }
    }
    if (!Array.isArray(sk.weights) || sk.weights.length !== vertCount) {
      push(`${mp}.skinning.weights`, `skinning weights length must equal ${vertCount}`)
    } else {
      const boneCount = Array.isArray(sk.deformerIds) ? sk.deformerIds.length : 0
      for (let v = 0; v < sk.weights.length; v++) {
        const row = sk.weights[v]
        if (!Array.isArray(row)) {
          push(`${mp}.skinning.weights[${v}]`, 'vertex skinning weights must be array')
          break
        }
        for (let k = 0; k < row.length; k++) {
          const pair = row[k]
          if (
            !Array.isArray(pair) ||
            pair.length !== 2 ||
            !Number.isInteger(pair[0]) ||
            pair[0] < 0 ||
            pair[0] >= boneCount ||
            !isFiniteNum(pair[1]) ||
            pair[1] < 0
          ) {
            push(`${mp}.skinning.weights[${v}][${k}]`, 'invalid [boneIndex, weight] pair')
            break
          }
        }
      }
    }
  }
}

function hasParentCycle(parentMap: ReadonlyMap<string, string | undefined>): string | null {
  const state = new Map<string, 1 | 2>()
  for (const id of parentMap.keys()) {
    if (state.has(id)) continue
    let cur: string | undefined = id
    const path: string[] = []
    while (cur !== undefined) {
      const s = state.get(cur)
      if (s === 1) return cur
      if (s === 2) break
      state.set(cur, 1)
      path.push(cur)
      cur = parentMap.get(cur)
    }
    for (const visited of path) state.set(visited, 2)
  }
  return null
}

export function validateModelSpec(input: unknown): SchemaValidationResult {
  const issues: SchemaValidationIssue[] = []
  const push = (path: string, message: string): void => {
    issues.push({ path, message })
  }

  if (!input || typeof input !== 'object') {
    push('$', 'model spec must be a non-null object')
    return { valid: false, issues }
  }

  const spec = input as Partial<Live2DModelSpec>
  if (spec.schema !== 4) push('schema', 'schema must be 4')
  if (!isNonEmptyStr(spec.id)) push('id', 'id must be non-empty string')
  if (!isNonEmptyStr(spec.version)) push('version', 'version must be non-empty string')
  if (!isFiniteNum(spec.canvasWidth) || spec.canvasWidth <= 0) {
    push('canvasWidth', 'canvasWidth must be positive number')
  }
  if (!isFiniteNum(spec.canvasHeight) || spec.canvasHeight <= 0) {
    push('canvasHeight', 'canvasHeight must be positive number')
  }

  const textures = Array.isArray(spec.textures) ? spec.textures : []
  if (textures.length === 0) push('textures', 'textures must be non-empty array')
  for (let i = 0; i < textures.length; i++) {
    const tex = textures[i]
    if (!tex || !isNonEmptyStr(tex.src)) push(`textures[${i}].src`, 'texture src must be non-empty')
    if (!tex || !isFiniteNum(tex.width) || tex.width <= 0) {
      push(`textures[${i}].width`, 'texture width must be positive')
    }
    if (!tex || !isFiniteNum(tex.height) || tex.height <= 0) {
      push(`textures[${i}].height`, 'texture height must be positive')
    }
  }

  const paramIds = new Set<string>()
  const parameters = Array.isArray(spec.parameters) ? spec.parameters : []
  for (let i = 0; i < parameters.length; i++) {
    const p = parameters[i]
    const pp = `parameters[${i}]`
    if (!p || !isNonEmptyStr(p.id)) {
      push(`${pp}.id`, 'parameter id must be non-empty')
      continue
    }
    if (paramIds.has(p.id)) push(`${pp}.id`, `duplicate parameter id "${p.id}"`)
    paramIds.add(p.id)
    if (!isFiniteNum(p.min) || !isFiniteNum(p.max) || p.min > p.max) {
      push(`${pp}.min`, 'parameter requires finite min <= max')
    }
    if (!isFiniteNum(p.defaultValue)) {
      push(`${pp}.defaultValue`, 'parameter defaultValue must be finite')
    }
  }

  const partIds = new Set<string>()
  const partParentMap = new Map<string, string | undefined>()
  const parts = Array.isArray(spec.parts) ? spec.parts : []
  for (let i = 0; i < parts.length; i++) {
    const pt = parts[i]
    if (!pt || !isNonEmptyStr(pt.id)) {
      push(`parts[${i}].id`, 'part id must be non-empty')
      continue
    }
    if (partIds.has(pt.id)) push(`parts[${i}].id`, `duplicate part id "${pt.id}"`)
    partIds.add(pt.id)
    partParentMap.set(pt.id, pt.parentId)
  }
  for (let i = 0; i < parts.length; i++) {
    const pt = parts[i]
    if (pt?.parentId !== undefined && !partIds.has(pt.parentId)) {
      push(`parts[${i}].parentId`, `unknown part parentId "${pt.parentId}"`)
    }
  }
  const partCycle = hasParentCycle(partParentMap)
  if (partCycle) push('parts', `cycle detected in part hierarchy involving "${partCycle}"`)

  const deformerIds = new Set<string>()
  const defParentMap = new Map<string, string | undefined>()
  const deformers = Array.isArray(spec.deformers) ? spec.deformers : []
  for (let i = 0; i < deformers.length; i++) {
    const d = deformers[i]!
    if (isNonEmptyStr(d?.id)) {
      if (deformerIds.has(d.id)) push(`deformers[${i}].id`, `duplicate deformer id "${d.id}"`)
      deformerIds.add(d.id)
      defParentMap.set(d.id, d.parentId)
    }
    if (d) validateDeformer(d, i, paramIds, push)
  }
  for (let i = 0; i < deformers.length; i++) {
    const d = deformers[i]
    if (d?.parentId !== undefined && !deformerIds.has(d.parentId)) {
      push(`deformers[${i}].parentId`, `unknown deformer parentId "${d.parentId}"`)
    }
  }
  const defCycle = hasParentCycle(defParentMap)
  if (defCycle) push('deformers', `cycle detected in deformer hierarchy involving "${defCycle}"`)

  const meshIds = new Set<string>()
  const meshVertCounts = new Map<string, number>()
  const meshes = Array.isArray(spec.meshes) ? spec.meshes : []
  if (meshes.length === 0) push('meshes', 'meshes must be non-empty array')
  for (let i = 0; i < meshes.length; i++) {
    const m = meshes[i]!
    if (isNonEmptyStr(m?.id)) {
      if (meshIds.has(m.id)) push(`meshes[${i}].id`, `duplicate mesh id "${m.id}"`)
      meshIds.add(m.id)
      const vc =
        Array.isArray(m.vertices) && m.vertices.length >= 6
          ? Math.floor(m.vertices.length / 2)
          : (Math.max(1, m.meshCols ?? 1) + 1) * (Math.max(1, m.meshRows ?? 1) + 1)
      meshVertCounts.set(m.id, vc)
    }
    if (m) validateMesh(m, i, textures.length, partIds, deformerIds, paramIds, push)
  }
  for (let i = 0; i < meshes.length; i++) {
    const m = meshes[i]
    if (m?.maskIds) {
      for (let j = 0; j < m.maskIds.length; j++) {
        const maskId = m.maskIds[j]!
        if (!meshIds.has(maskId)) {
          push(`meshes[${i}].maskIds[${j}]`, `unknown mask mesh "${maskId}"`)
        }
      }
    }
  }

  if (spec.glues) {
    const glueIds = new Set<string>()
    for (let i = 0; i < spec.glues.length; i++) {
      const g = spec.glues[i]
      const gp = `glues[${i}]`
      if (!g || !isNonEmptyStr(g.id)) {
        push(`${gp}.id`, 'glue id must be non-empty string')
        continue
      }
      if (glueIds.has(g.id)) push(`${gp}.id`, `duplicate glue id "${g.id}"`)
      glueIds.add(g.id)
      if (!meshIds.has(g.meshA)) push(`${gp}.meshA`, `unknown mesh "${g.meshA}"`)
      if (!meshIds.has(g.meshB)) push(`${gp}.meshB`, `unknown mesh "${g.meshB}"`)
      if (!Array.isArray(g.bindings) || g.bindings.length === 0) {
        push(`${gp}.bindings`, 'glue bindings must be non-empty')
      } else {
        const vcA = meshVertCounts.get(g.meshA) ?? 0
        const vcB = meshVertCounts.get(g.meshB) ?? 0
        for (let b = 0; b < g.bindings.length; b++) {
          const bind = g.bindings[b]
          if (
            !bind ||
            !Number.isInteger(bind.vertexA) ||
            bind.vertexA < 0 ||
            (vcA > 0 && bind.vertexA >= vcA) ||
            !Number.isInteger(bind.vertexB) ||
            bind.vertexB < 0 ||
            (vcB > 0 && bind.vertexB >= vcB) ||
            !isFiniteNum(bind.weightA) ||
            bind.weightA < 0 ||
            bind.weightA > 1 ||
            !isFiniteNum(bind.weightB) ||
            bind.weightB < 0 ||
            bind.weightB > 1
          ) {
            push(`${gp}.bindings[${b}]`, 'invalid glue vertex index or weight')
            break
          }
        }
      }
    }
  }

  if (spec.hitAreas) {
    for (let i = 0; i < spec.hitAreas.length; i++) {
      const ha = spec.hitAreas[i]
      if (!ha || !isNonEmptyStr(ha.id)) push(`hitAreas[${i}].id`, 'hitArea id must be non-empty')
      if (!ha || !isNonEmptyStr(ha.name))
        push(`hitAreas[${i}].name`, 'hitArea name must be non-empty')
      if (!ha || !Array.isArray(ha.meshIds) || ha.meshIds.length === 0) {
        push(`hitAreas[${i}].meshIds`, 'hitArea meshIds must be non-empty')
      } else {
        for (const mid of ha.meshIds) {
          if (!meshIds.has(mid)) push(`hitAreas[${i}].meshIds`, `unknown mesh "${mid}"`)
        }
      }
    }
  }

  if (spec.groups) {
    for (let i = 0; i < spec.groups.length; i++) {
      const grp = spec.groups[i]
      if (!grp || !isNonEmptyStr(grp.name))
        push(`groups[${i}].name`, 'group name must be non-empty')
      if (grp?.target === 'Parameter' && Array.isArray(grp.ids)) {
        for (const pid of grp.ids) {
          if (!paramIds.has(pid)) push(`groups[${i}].ids`, `unknown parameter "${pid}"`)
        }
      }
    }
  }

  if (spec.pose) {
    for (let g = 0; g < spec.pose.groups.length; g++) {
      const grp = spec.pose.groups[g]!
      for (let e = 0; e < grp.length; e++) {
        const entry = grp[e]!
        if (!partIds.has(entry.id) && !paramIds.has(entry.id)) {
          push(`pose.groups[${g}][${e}].id`, `unknown pose part/param "${entry.id}"`)
        }
        for (const lid of entry.link ?? []) {
          if (!partIds.has(lid)) {
            push(`pose.groups[${g}][${e}].link`, `unknown pose link part "${lid}"`)
          }
        }
      }
    }
  }

  if (spec.symmetry) {
    for (const pid of spec.symmetry.negateParams ?? []) {
      if (!paramIds.has(pid)) push('symmetry.negateParams', `unknown parameter "${pid}"`)
    }
    for (const pair of spec.symmetry.swapParams ?? []) {
      if (!Array.isArray(pair) || pair.length !== 2) {
        push('symmetry.swapParams', 'swapParams entries must be [paramA, paramB]')
      } else {
        if (!paramIds.has(pair[0])) push('symmetry.swapParams', `unknown parameter "${pair[0]}"`)
        if (!paramIds.has(pair[1])) push('symmetry.swapParams', `unknown parameter "${pair[1]}"`)
      }
    }
    for (const pair of spec.symmetry.swapParts ?? []) {
      if (!Array.isArray(pair) || pair.length !== 2) {
        push('symmetry.swapParts', 'swapParts entries must be [partA, partB]')
      } else {
        if (!partIds.has(pair[0])) push('symmetry.swapParts', `unknown part "${pair[0]}"`)
        if (!partIds.has(pair[1])) push('symmetry.swapParts', `unknown part "${pair[1]}"`)
      }
    }
  }

  return { valid: issues.length === 0, issues }
}

export function assertValidModelSpec(input: unknown): Live2DModelSpec {
  const result = validateModelSpec(input)
  if (!result.valid) {
    const summary = result.issues
      .slice(0, 8)
      .map(i => `${i.path}: ${i.message}`)
      .join('; ')
    throw new Error(`Invalid Live2DModelSpec (${result.issues.length} issues): ${summary}`)
  }
  return input as Live2DModelSpec
}
