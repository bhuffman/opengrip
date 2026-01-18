import * as React from 'react'

export type Vec3 = { x: number; y: number; z: number }
export type Scalar = number | string | boolean | null

export type YMode = 'center' | 'left' | 'right' | 'mirrored'
export type OriginMode = 'parent' | 'anchor'

export type RefSpec = {
  kind: 'ancestorParam'
  key: string
}

export type MassSpec =
  | { mode: 'aggregateOnly' }
  | { mode: 'manual'; value_kg: number }
  | {
      mode: 'derived'
      derivedSpec: DerivedSpec
      override_kg?: number
    }

export type TubeSpec = {
  kind: 'tube'
  od_mm: number
  wall_mm: number
  length_mm: number
  qty: number
  materialId: string
}

export type PanelSpec = {
  kind: 'panel'
  thickness_mm: number
  qty: number
  materialId: string
} & (
  | { area_mm2: number }
  | { length_mm: number; width_mm: number }
)

export type MassPerLengthSpec = {
  kind: 'massPerLength'
  kg_per_m: number
  length_mm: number
  qty: number
}

export type MassPerAreaSpec = {
  kind: 'massPerArea'
  kg_per_m2: number
  qty: number
} & (
  | { area_mm2: number }
  | { length_mm: number; width_mm: number }
)

export type DerivedSpec = TubeSpec | PanelSpec | MassPerLengthSpec | MassPerAreaSpec

export type NodeRecord = {
  id: string
  parentId: string | null
  name: string
  type: 'assembly' | 'part'
  enabled: boolean
  originMode: OriginMode
  anchorRef?: string
  localOffset: Vec3
  yMode: YMode
  yAbs_mm?: number
  mass: MassSpec
  params?: Record<string, Scalar>
  overrides?: Record<string, Scalar>
  refs?: Record<string, RefSpec>
}

export type DataSet = {
  globals: {
    anchors: Record<string, Partial<Vec3>>
  }
  materials: Record<string, { name: string; density_kg_m3: number }>
  rootId: string
  nodes: Record<string, NodeRecord>
}

export type Provenance =
  | { kind: 'ref'; fromAncestorId: string; key: string }
  | { kind: 'override'; nodeId: string }
  | { kind: 'param'; nodeId: string }
  | { kind: 'inherit'; fromAncestorId: string }
  | { kind: 'missing' }

export type MassElement = {
  nodeId: string
  pos_mm: Vec3
  mass_kg: number
}

export type NodeComputed = {
  id: string
  depth: number
  children: string[]
  world_mm: Vec3
  resolvedParams: Record<string, Scalar>
  paramProvenance?: Record<string, Provenance>
  selfMass_kg: number
  selfMassDerived_kg?: number
  selfMassElements: MassElement[]
  totalMass_kg: number
  totalMoment_mmkg: Vec3
  cg_mm?: Vec3
  selfIzz_kg_mm2?: number
  totalIzz_kg_mm2?: number
}

export type SolveOptions = {
  includeParamProvenance?: boolean
  inertiaRef_mm?: { x: number; y: number }
  yModeSignedBehavior?: 'signed' | 'magnitude'
}

export type SolveResult = {
  rootId: string
  vehicleMass_kg: number
  vehicleCG_mm: Vec3 | null
  vehicleIzz_kg_mm2: number | null
  preOrder: string[]
  postOrder: string[]
  computedById: Record<string, NodeComputed>
  errors: string[]
  warnings: string[]
}

const EMPTY_OPTS: SolveOptions = {}

function v3(x = 0, y = 0, z = 0): Vec3 {
  return { x, y, z }
}

function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }
}

function mulScalar(a: Vec3, s: number): Vec3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s }
}

function safeNumber(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n)
}

function anchorBase(anchors: Record<string, Partial<Vec3>>, ref?: string): Vec3 {
  const a = (ref && anchors[ref]) || {}
  return { x: a.x ?? 0, y: a.y ?? 0, z: a.z ?? 0 }
}

function buildChildrenMap(nodes: Record<string, NodeRecord>): Record<string, string[]> {
  const map: Record<string, string[]> = {}
  for (const id of Object.keys(nodes)) map[id] = []
  for (const n of Object.values(nodes)) {
    if (n.parentId) map[n.parentId]?.push(n.id)
  }
  return map
}

function detectCycles(rootId: string, nodes: Record<string, NodeRecord>): string[] {
  const errors: string[] = []
  const visited = new Set<string>()
  const inStack = new Set<string>()

  const dfs = (id: string) => {
    if (inStack.has(id)) {
      errors.push(`Cycle detected involving node '${id}'.`)
      return
    }
    if (visited.has(id)) return

    visited.add(id)
    inStack.add(id)

    const n = nodes[id]
    if (!n) {
      errors.push(`Missing node '${id}' referenced during traversal.`)
      inStack.delete(id)
      return
    }

    const children = Object.values(nodes)
      .filter((x) => x.parentId === id)
      .map((x) => x.id)
    for (const c of children) dfs(c)

    inStack.delete(id)
  }

  dfs(rootId)
  return errors
}

function topoOrders(rootId: string, childrenMap: Record<string, string[]>) {
  const pre: string[] = []
  const post: string[] = []
  const stack: Array<{ id: string; idx: number }> = [{ id: rootId, idx: 0 }]
  const entered = new Set<string>()

  while (stack.length) {
    const frame = stack[stack.length - 1]

    if (!entered.has(frame.id)) {
      entered.add(frame.id)
      pre.push(frame.id)
    }

    const kids = childrenMap[frame.id] ?? []
    if (frame.idx < kids.length) {
      const childId = kids[frame.idx++]
      stack[stack.length - 1] = frame
      stack.push({ id: childId, idx: 0 })
      continue
    }

    post.push(frame.id)
    stack.pop()
  }

  return { preOrder: pre, postOrder: post }
}

function validateDataset(ds: DataSet): { errors: string[]; warnings: string[] } {
  const errors: string[] = []
  const warnings: string[] = []

  if (!ds.rootId || !ds.nodes[ds.rootId]) errors.push('rootId missing or not found in nodes.')

  const roots = Object.values(ds.nodes).filter((n) => n.parentId === null)
  if (roots.length !== 1) {
    errors.push(`Expected exactly 1 root node, found ${roots.length}.`)
  } else if (roots[0].id !== ds.rootId) {
    errors.push(
      `rootId '${ds.rootId}' does not match the sole parentId=null node '${roots[0].id}'.`
    )
  }

  for (const [id, n] of Object.entries(ds.nodes)) {
    if (n.id !== id) errors.push(`Node key '${id}' does not match node.id '${n.id}'.`)
    if (n.parentId !== null && !ds.nodes[n.parentId]) {
      errors.push(`Node '${id}' has missing parentId '${n.parentId}'.`)
    }

    if (n.originMode === 'anchor') {
      if (!n.anchorRef) errors.push(`Node '${id}' originMode=anchor requires anchorRef.`)
      else if (!ds.globals.anchors[n.anchorRef]) {
        errors.push(`Node '${id}' anchorRef '${n.anchorRef}' not found in globals.anchors.`)
      }
    }

    if (n.yMode === 'mirrored' && !safeNumber(n.yAbs_mm)) {
      errors.push(`Node '${id}' yMode=mirrored requires numeric yAbs_mm.`)
    }

    if (!safeNumber(n.localOffset.x) || !safeNumber(n.localOffset.y) || !safeNumber(n.localOffset.z)) {
      errors.push(`Node '${id}' localOffset must be numeric x,y,z.`)
    }

    if (n.mass.mode === 'manual') {
      if (!safeNumber(n.mass.value_kg) || n.mass.value_kg < 0)
        errors.push(`Node '${id}' manual mass.value_kg must be >= 0.`)
    }

    if (n.mass.mode === 'derived') {
      const s = n.mass.derivedSpec as DerivedSpec
      if (!s || typeof s !== 'object' || !('kind' in s)) {
        errors.push(`Node '${id}' derived mass requires derivedSpec with kind.`)
      } else {
        switch (s.kind) {
          case 'tube': {
            if (
              !(
                safeNumber(s.od_mm) &&
                safeNumber(s.wall_mm) &&
                safeNumber(s.length_mm) &&
                safeNumber(s.qty)
              )
            )
              errors.push(`Node '${id}' tube spec fields must be numeric.`)
            else {
              if (s.od_mm <= 0) errors.push(`Node '${id}' tube od_mm must be > 0.`)
              if (s.wall_mm <= 0) errors.push(`Node '${id}' tube wall_mm must be > 0.`)
              if (s.length_mm < 0) errors.push(`Node '${id}' tube length_mm must be >= 0.`)
              if (s.qty <= 0) errors.push(`Node '${id}' tube qty must be > 0.`)
              const id_mm = s.od_mm - 2 * s.wall_mm
              if (id_mm <= 0) errors.push(`Node '${id}' tube wall too thick (ID <= 0).`)
            }
            if (!ds.materials[s.materialId])
              errors.push(`Node '${id}' tube materialId '${s.materialId}' not found.`)
            break
          }
          case 'panel': {
            if (!safeNumber(s.thickness_mm) || s.thickness_mm <= 0)
              errors.push(`Node '${id}' panel thickness_mm must be > 0.`)
            if (!safeNumber(s.qty) || s.qty <= 0) errors.push(`Node '${id}' panel qty must be > 0.`)
            const area =
              'area_mm2' in s
                ? s.area_mm2
                : safeNumber((s as { length_mm?: number }).length_mm) &&
                    safeNumber((s as { width_mm?: number }).width_mm)
                  ? (s as { length_mm: number; width_mm: number }).length_mm *
                    (s as { length_mm: number; width_mm: number }).width_mm
                  : null
            if (!safeNumber(area) || (area as number) <= 0)
              errors.push(`Node '${id}' panel must define area_mm2 or length_mm*width_mm > 0.`)
            if (!ds.materials[s.materialId])
              errors.push(`Node '${id}' panel materialId '${s.materialId}' not found.`)
            break
          }
          case 'massPerLength': {
            if (!safeNumber(s.kg_per_m) || s.kg_per_m < 0)
              errors.push(`Node '${id}' massPerLength kg_per_m must be >= 0.`)
            if (!safeNumber(s.length_mm) || s.length_mm < 0)
              errors.push(`Node '${id}' massPerLength length_mm must be >= 0.`)
            if (!safeNumber(s.qty) || s.qty <= 0)
              errors.push(`Node '${id}' massPerLength qty must be > 0.`)
            break
          }
          case 'massPerArea': {
            if (!safeNumber(s.kg_per_m2) || s.kg_per_m2 < 0)
              errors.push(`Node '${id}' massPerArea kg_per_m2 must be >= 0.`)
            if (!safeNumber(s.qty) || s.qty <= 0)
              errors.push(`Node '${id}' massPerArea qty must be > 0.`)
            const area =
              'area_mm2' in s
                ? s.area_mm2
                : safeNumber((s as { length_mm?: number }).length_mm) &&
                    safeNumber((s as { width_mm?: number }).width_mm)
                  ? (s as { length_mm: number; width_mm: number }).length_mm *
                    (s as { length_mm: number; width_mm: number }).width_mm
                  : null
            if (!safeNumber(area) || (area as number) <= 0)
              errors.push(`Node '${id}' massPerArea must define area_mm2 or length_mm*width_mm > 0.`)
            break
          }
          default:
            errors.push(`Node '${id}' derivedSpec kind '${(s as { kind?: string }).kind}' not supported.`)
        }
      }

      if (safeNumber(n.mass.override_kg) && n.mass.override_kg < 0) {
        errors.push(`Node '${id}' derived override_kg must be >= 0 if provided.`)
      }
    }

    if (n.refs) {
      for (const [k, r] of Object.entries(n.refs)) {
        if (r.kind !== 'ancestorParam') errors.push(`Node '${id}' ref '${k}' kind must be ancestorParam.`)
        if (!r.key) errors.push(`Node '${id}' ref '${k}' must include key.`)
      }
    }
  }

  if (ds.rootId && ds.nodes[ds.rootId]) {
    errors.push(...detectCycles(ds.rootId, ds.nodes))
  }

  return { errors, warnings }
}

function computeDerivedMassKg(
  spec: DerivedSpec,
  materials: DataSet['materials']
): { mass_kg: number; derived_kg: number } {
  switch (spec.kind) {
    case 'tube': {
      const density = materials[spec.materialId]?.density_kg_m3 ?? 0
      const od_m = spec.od_mm / 1000
      const wall_m = spec.wall_mm / 1000
      const id_m = od_m - 2 * wall_m
      const area_m2 = (Math.PI / 4) * (od_m * od_m - id_m * id_m)
      const length_m = spec.length_mm / 1000
      const vol_m3 = area_m2 * length_m * spec.qty
      const mass = vol_m3 * density
      return { mass_kg: mass, derived_kg: mass }
    }
    case 'panel': {
      const density = materials[spec.materialId]?.density_kg_m3 ?? 0
      const thickness_m = spec.thickness_mm / 1000
      const area_mm2 = 'area_mm2' in spec ? spec.area_mm2 : spec.length_mm * spec.width_mm
      const area_m2 = area_mm2 / 1e6
      const vol_m3 = area_m2 * thickness_m * spec.qty
      const mass = vol_m3 * density
      return { mass_kg: mass, derived_kg: mass }
    }
    case 'massPerLength': {
      const length_m = spec.length_mm / 1000
      const mass = spec.kg_per_m * length_m * spec.qty
      return { mass_kg: mass, derived_kg: mass }
    }
    case 'massPerArea': {
      const area_mm2 = 'area_mm2' in spec ? spec.area_mm2 : spec.length_mm * spec.width_mm
      const area_m2 = area_mm2 / 1e6
      const mass = spec.kg_per_m2 * area_m2 * spec.qty
      return { mass_kg: mass, derived_kg: mass }
    }
    default:
      return { mass_kg: 0, derived_kg: 0 }
  }
}

function expandMassElements(
  nodeId: string,
  world_mm: Vec3,
  yMode: YMode,
  localY_mm: number,
  yAbs_mm: number | undefined,
  selfMass_kg: number,
  yModeSignedBehavior: 'signed' | 'magnitude'
): MassElement[] {
  if (selfMass_kg <= 0) return []

  if (yMode === 'mirrored') {
    const yAbs = Math.abs(yAbs_mm ?? 0)
    return [
      { nodeId, pos_mm: { ...world_mm, y: +yAbs }, mass_kg: selfMass_kg / 2 },
      { nodeId, pos_mm: { ...world_mm, y: -yAbs }, mass_kg: selfMass_kg / 2 },
    ]
  }

  if (yMode === 'center') {
    return [{ nodeId, pos_mm: { ...world_mm, y: 0 }, mass_kg: selfMass_kg }]
  }

  if (yModeSignedBehavior === 'signed') {
    return [{ nodeId, pos_mm: { ...world_mm, y: world_mm.y }, mass_kg: selfMass_kg }]
  }

  const mag = Math.abs(localY_mm)
  const y = yMode === 'left' ? +mag : -mag
  return [{ nodeId, pos_mm: { ...world_mm, y }, mass_kg: selfMass_kg }]
}

function findAncestorParam(
  nodeId: string,
  key: string,
  parentById: Record<string, string | null>,
  computedParamsById: Record<string, Record<string, Scalar>>
): { found: boolean; value: Scalar; fromId?: string } {
  let cur = parentById[nodeId]
  while (cur) {
    const params = computedParamsById[cur]
    if (params && key in params) return { found: true, value: params[key], fromId: cur }
    cur = parentById[cur]
  }
  return { found: false, value: null }
}

export function solveVehicle(ds: DataSet, opts: SolveOptions = EMPTY_OPTS): SolveResult {
  const includeProv = !!opts.includeParamProvenance
  const yModeSignedBehavior = opts.yModeSignedBehavior ?? 'magnitude'

  const { errors, warnings } = validateDataset(ds)
  const computedById: Record<string, NodeComputed> = {}

  if (errors.length) {
    return {
      rootId: ds.rootId,
      vehicleMass_kg: 0,
      vehicleCG_mm: null,
      vehicleIzz_kg_mm2: null,
      preOrder: [],
      postOrder: [],
      computedById,
      errors,
      warnings,
    }
  }

  const childrenMap = buildChildrenMap(ds.nodes)
  const { preOrder, postOrder } = topoOrders(ds.rootId, childrenMap)

  const parentById: Record<string, string | null> = {}
  for (const n of Object.values(ds.nodes)) parentById[n.id] = n.parentId

  const computedParamsById: Record<string, Record<string, Scalar>> = {}
  const provenanceById: Record<string, Record<string, Provenance>> = {}

  for (const id of preOrder) {
    const node = ds.nodes[id]
    const parentId = node.parentId
    const parentComputed = parentId ? computedById[parentId] : undefined

    const depth = parentComputed ? parentComputed.depth + 1 : 0

    const base =
      parentId === null
        ? node.originMode === 'anchor'
          ? anchorBase(ds.globals.anchors, node.anchorRef)
          : v3(0, 0, 0)
        : node.originMode === 'anchor'
          ? anchorBase(ds.globals.anchors, node.anchorRef)
          : parentComputed?.world_mm ?? v3(0, 0, 0)

    const world_mm = add(base, node.localOffset)

    const parentParams = parentId ? computedParamsById[parentId] ?? {} : {}
    const resolved: Record<string, Scalar> = { ...parentParams }
    const prov: Record<string, Provenance> = includeProv
      ? Object.fromEntries(Object.keys(parentParams).map((k) => [k, { kind: 'inherit', fromAncestorId: parentId! }]))
      : {}

    if (node.params) {
      for (const [k, v] of Object.entries(node.params)) {
        resolved[k] = v
        if (includeProv) prov[k] = { kind: 'param', nodeId: id }
      }
    }

    if (node.overrides) {
      for (const [k, v] of Object.entries(node.overrides)) {
        resolved[k] = v
        if (includeProv) prov[k] = { kind: 'override', nodeId: id }
      }
    }

    if (node.refs) {
      for (const [k, r] of Object.entries(node.refs)) {
        if (r.kind !== 'ancestorParam') {
          errors.push(`Node '${id}' ref '${k}' has unsupported kind '${(r as { kind?: string }).kind}'.`)
          continue
        }
        const found = findAncestorParam(id, r.key, parentById, computedParamsById)
        if (!found.found) {
          errors.push(`Node '${id}' ref '${k}' could not resolve ancestor param '${r.key}'.`)
          continue
        }
        resolved[k] = found.value
        if (includeProv) prov[k] = { kind: 'ref', fromAncestorId: found.fromId!, key: r.key }
      }
    }

    computedParamsById[id] = resolved
    if (includeProv) provenanceById[id] = prov

    let selfMass_kg = 0
    let selfMassDerived_kg: number | undefined

    if (!node.enabled) {
      selfMass_kg = 0
    } else {
      switch (node.mass.mode) {
        case 'aggregateOnly':
          selfMass_kg = 0
          break
        case 'manual':
          selfMass_kg = node.mass.value_kg
          break
        case 'derived': {
          const { mass_kg, derived_kg } = computeDerivedMassKg(node.mass.derivedSpec, ds.materials)
          selfMassDerived_kg = derived_kg
          selfMass_kg = safeNumber(node.mass.override_kg) ? node.mass.override_kg : mass_kg
          break
        }
      }
    }

    const yAbs = node.yMode === 'mirrored' ? node.yAbs_mm : undefined
    const selfMassElements = node.enabled
      ? expandMassElements(
          id,
          world_mm,
          node.yMode,
          node.localOffset.y,
          yAbs,
          selfMass_kg,
          yModeSignedBehavior
        )
      : []

    computedById[id] = {
      id,
      depth,
      children: childrenMap[id] ?? [],
      world_mm,
      resolvedParams: resolved,
      paramProvenance: includeProv ? prov : undefined,
      selfMass_kg,
      selfMassDerived_kg,
      selfMassElements,
      totalMass_kg: 0,
      totalMoment_mmkg: v3(0, 0, 0),
      cg_mm: undefined,
      selfIzz_kg_mm2: undefined,
      totalIzz_kg_mm2: undefined,
    }
  }

  for (const id of postOrder) {
    const cn = computedById[id]
    const node = ds.nodes[id]

    let selfMoment = v3(0, 0, 0)
    for (const e of cn.selfMassElements) {
      selfMoment = add(selfMoment, mulScalar(e.pos_mm, e.mass_kg))
    }

    let totalMass = cn.selfMass_kg
    let totalMoment = selfMoment

    for (const childId of cn.children) {
      const child = computedById[childId]
      if (!child) continue

      totalMass += child.totalMass_kg
      totalMoment = add(totalMoment, child.totalMoment_mmkg)
    }

    cn.totalMass_kg = node.enabled ? totalMass : 0
    cn.totalMoment_mmkg = node.enabled ? totalMoment : v3(0, 0, 0)

    if (cn.totalMass_kg > 0) {
      cn.cg_mm = {
        x: cn.totalMoment_mmkg.x / cn.totalMass_kg,
        y: cn.totalMoment_mmkg.y / cn.totalMass_kg,
        z: cn.totalMoment_mmkg.z / cn.totalMass_kg,
      }
    } else {
      cn.cg_mm = undefined
    }
  }

  const root = computedById[ds.rootId]
  const vehicleMass_kg = root.totalMass_kg
  const vehicleCG_mm: Vec3 | null =
    vehicleMass_kg > 0
      ? {
          x: root.totalMoment_mmkg.x / vehicleMass_kg,
          y: root.totalMoment_mmkg.y / vehicleMass_kg,
          z: root.totalMoment_mmkg.z / vehicleMass_kg,
        }
      : null

  const ref =
    opts.inertiaRef_mm ??
    (vehicleCG_mm
      ? { x: vehicleCG_mm.x, y: vehicleCG_mm.y }
      : null)

  let vehicleIzz_kg_mm2: number | null = null

  if (ref && vehicleMass_kg > 0) {
    for (const id of postOrder) {
      const cn = computedById[id]
      let selfIzz = 0
      for (const e of cn.selfMassElements) {
        const dx = e.pos_mm.x - ref.x
        const dy = e.pos_mm.y - ref.y
        selfIzz += e.mass_kg * (dx * dx + dy * dy)
      }
      cn.selfIzz_kg_mm2 = selfIzz
    }

    for (const id of postOrder) {
      const cn = computedById[id]
      const node = ds.nodes[id]

      let totalIzz = cn.selfIzz_kg_mm2 ?? 0
      for (const childId of cn.children) {
        const child = computedById[childId]
        totalIzz += child?.totalIzz_kg_mm2 ?? 0
      }

      cn.totalIzz_kg_mm2 = node.enabled ? totalIzz : 0
    }

    vehicleIzz_kg_mm2 = computedById[ds.rootId].totalIzz_kg_mm2 ?? 0
  }

  return {
    rootId: ds.rootId,
    vehicleMass_kg,
    vehicleCG_mm,
    vehicleIzz_kg_mm2,
    preOrder,
    postOrder,
    computedById,
    errors,
    warnings,
  }
}

export function useVehicleSolve(dataset: DataSet, opts: SolveOptions = EMPTY_OPTS) {
  return React.useMemo(() => solveVehicle(dataset, opts), [dataset, opts])
}
