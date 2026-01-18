import * as React from 'react'
import * as d3 from 'd3'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import {
  useVehicleSolve,
  type DataSet,
  type NodeComputed,
  type NodeRecord,
} from '@/lib/physics/evaluationEngine'

type DragState =
  | {
      active: true
      nodeId: string
      startClientX: number
      deltaWorldX_mm: number
    }
  | { active: false }

type NodeSnapshot = {
  localOffset: { x: number; y: number; z: number }
  yAbs_mm?: number
  manualMass_kg?: number
  overrideMass_kg?: number
}

type TreeSnapshot = Record<string, NodeSnapshot>

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function normalizeVec3(value: unknown, fallback: { x: number; y: number; z: number }) {
  const input = (value ?? {}) as Partial<{ x: number; y: number; z: number }>
  return {
    x: isFiniteNumber(input.x) ? input.x : fallback.x,
    y: isFiniteNumber(input.y) ? input.y : fallback.y,
    z: isFiniteNumber(input.z) ? input.z : fallback.z,
  }
}

function buildSnapshot(nodes: Record<string, NodeRecord>): TreeSnapshot {
  const snapshot: TreeSnapshot = {}
  for (const [id, node] of Object.entries(nodes)) {
    snapshot[id] = {
      localOffset: { ...node.localOffset },
      yAbs_mm: node.yAbs_mm,
      manualMass_kg: node.mass.mode === 'manual' ? node.mass.value_kg : undefined,
      overrideMass_kg: node.mass.mode === 'derived' ? node.mass.override_kg : undefined,
    }
  }
  return snapshot
}

function applySnapshot(nodes: Record<string, NodeRecord>, snapshot: TreeSnapshot | null) {
  if (!snapshot) return nodes
  const next: Record<string, NodeRecord> = {}
  for (const [id, node] of Object.entries(nodes)) {
    const saved = snapshot[id]
    if (!saved) {
      next[id] = node
      continue
    }
    next[id] = {
      ...node,
      localOffset: normalizeVec3(saved.localOffset, node.localOffset),
      yAbs_mm: isFiniteNumber(saved.yAbs_mm) ? saved.yAbs_mm : node.yAbs_mm,
      mass:
        node.mass.mode === 'manual'
          ? {
              ...node.mass,
              value_kg: isFiniteNumber(saved.manualMass_kg) ? saved.manualMass_kg : node.mass.value_kg,
            }
          : node.mass.mode === 'derived'
            ? {
                ...node.mass,
                override_kg: isFiniteNumber(saved.overrideMass_kg)
                  ? saved.overrideMass_kg
                  : node.mass.override_kg,
              }
            : node.mass,
    }
  }
  return next
}

function loadSnapshot(storageKey: string): TreeSnapshot | null {
  if (typeof window === 'undefined') return null
  const raw = window.localStorage.getItem(storageKey)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as TreeSnapshot
    if (!parsed || typeof parsed !== 'object') return null
    return parsed
  } catch {
    return null
  }
}

function collectSubtreeIds(rootId: string, computedById: Record<string, NodeComputed>): Set<string> {
  const set = new Set<string>()
  const stack = [rootId]
  while (stack.length) {
    const id = stack.pop()
    if (!id || set.has(id)) continue
    set.add(id)
    const node = computedById[id]
    if (!node) continue
    for (const childId of node.children) stack.push(childId)
  }
  return set
}

function defaultCollapsedSet(nodes: Record<string, NodeRecord>) {
  const parents = new Set<string>()
  for (const node of Object.values(nodes)) {
    if (node.parentId) parents.add(node.parentId)
  }
  return parents
}

function buildVisibleIds(
  startIds: string[],
  computedById: Record<string, NodeComputed>,
  collapsed: Set<string>
) {
  const ids: string[] = []
  const visit = (id: string) => {
    const node = computedById[id]
    if (!node) return
    ids.push(id)
    if (collapsed.has(id)) return
    for (const childId of node.children) visit(childId)
  }
  for (const id of startIds) visit(id)
  return ids
}

export function BomTreeCalculator({
  dataset,
  width = 1200,
  height = 700,
}: {
  dataset: DataSet
  width?: number
  height?: number
}) {
  const viewportRef = React.useRef<HTMLDivElement | null>(null)
  const dragLayerRef = React.useRef<HTMLDivElement | null>(null)

  const [nodesState, setNodesState] = React.useState<Record<string, NodeRecord>>(dataset.nodes)
  const [collapsed, setCollapsed] = React.useState<Set<string>>(new Set())
  const [drag, setDrag] = React.useState<DragState>({ active: false })
  const [viewportWidth, setViewportWidth] = React.useState(width)
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [massEditorId, setMassEditorId] = React.useState<string | null>(null)
  const [massEditorMaxById, setMassEditorMaxById] = React.useState<Record<string, number>>({})
  const storageKey = React.useMemo(() => `opengrip.bom-tree.${dataset.rootId}.v1`, [dataset.rootId])

  React.useEffect(() => {
    const snapshot = loadSnapshot(storageKey)
    setNodesState(applySnapshot(dataset.nodes, snapshot))
    setCollapsed(defaultCollapsedSet(dataset.nodes))
  }, [dataset, storageKey])

  React.useEffect(() => {
    setMassEditorMaxById({})
  }, [massEditorId])

  React.useEffect(() => {
    if (typeof window === 'undefined') return
    const snapshot = buildSnapshot(nodesState)
    window.localStorage.setItem(storageKey, JSON.stringify(snapshot))
  }, [nodesState, storageKey])

  React.useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const update = () => setViewportWidth(el.clientWidth || width)
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry) setViewportWidth(entry.contentRect.width)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [width])

  const liveDataset: DataSet = React.useMemo(
    () => ({ ...dataset, nodes: nodesState }),
    [dataset, nodesState]
  )

  const solveOptions = React.useMemo(() => ({ yModeSignedBehavior: 'magnitude' as const }), [])
  const previewDataset = React.useMemo(() => {
    if (!drag.active) return liveDataset
    const node = nodesState[drag.nodeId]
    if (!node) return liveDataset
    const nodes = {
      ...nodesState,
      [drag.nodeId]: {
        ...node,
        localOffset: { ...node.localOffset, x: node.localOffset.x + drag.deltaWorldX_mm },
      },
    }
    return { ...dataset, nodes }
  }, [dataset, drag, liveDataset, nodesState])
  const solveResult = useVehicleSolve(previewDataset, solveOptions)
  const computedById = solveResult.computedById

  const visibleIds = React.useMemo(() => {
    const root = computedById[solveResult.rootId]
    if (!root) return []
    return buildVisibleIds(root.children ?? [], computedById, collapsed)
  }, [computedById, collapsed, solveResult.rootId])

  const layoutWidth = Math.max(320, viewportWidth || width)
  const innerWidth = Math.max(layoutWidth - 80, 1)

  const xDomain = React.useMemo(() => [0, 4000] as const, [])

  const rowHeight = 72
  const topPad = 52
  const cardWidth = 320
  const cardHeight = Math.max(36, rowHeight - 7)
  const axisPadding = 40
  const scaleWidth = Math.max(innerWidth - cardWidth, 1)

  const xScale = React.useMemo(() => {
    const rangeStart = axisPadding + cardWidth / 2
    const rangeEnd = rangeStart + scaleWidth
    return d3.scaleLinear().domain(xDomain).range([rangeStart, rangeEnd])
  }, [xDomain, scaleWidth])

  const visibleIndex = React.useMemo(() => {
    const map: Record<string, number> = {}
    visibleIds.forEach((id, index) => {
      map[id] = index
    })
    return map
  }, [visibleIds])

  const selectedSubtree = React.useMemo(() => {
    if (!selectedId) return null
    return collectSubtreeIds(selectedId, computedById)
  }, [selectedId, computedById])

  const selectedBounds = React.useMemo(() => {
    const selectedNode = selectedId ? computedById[selectedId] : null
    if (!selectedSubtree || selectedSubtree.size === 0) return null
    if (!selectedNode || selectedNode.children.length === 0) return null
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    let hasAny = false

    for (const id of visibleIds) {
      if (!selectedSubtree.has(id)) continue
      const node = computedById[id]
      if (!node) continue
      hasAny = true
      const x = xScale(node.world_mm.x)
      const y = topPad + (visibleIndex[id] ?? 0) * rowHeight
      minX = Math.min(minX, x - cardWidth / 2)
      maxX = Math.max(maxX, x + cardWidth / 2)
      minY = Math.min(minY, y)
      maxY = Math.max(maxY, y + cardHeight)
    }

    if (!hasAny) return null
    const pad = 6
    return {
      x: minX - pad,
      y: minY - pad,
      width: maxX - minX + pad * 2,
      height: maxY - minY + pad * 2,
    }
  }, [cardHeight, cardWidth, computedById, rowHeight, selectedId, selectedSubtree, topPad, visibleIds, visibleIndex, xScale])

  const massEditorIds = React.useMemo(() => {
    if (!massEditorId) return []
    const ids: string[] = []
    const visit = (id: string) => {
      const node = computedById[id]
      if (!node) return
      ids.push(id)
      for (const childId of node.children) visit(childId)
    }
    visit(massEditorId)
    return ids
  }, [computedById, massEditorId])

  const editableMassIds = React.useMemo(() => {
    return massEditorIds.filter((id) => {
      const node = previewDataset.nodes[id]
      return node && node.mass.mode !== 'aggregateOnly'
    })
  }, [massEditorIds, previewDataset.nodes])

  React.useEffect(() => {
    if (!editableMassIds.length) return
    setMassEditorMaxById((prev) => {
      let changed = false
      const next = { ...prev }
      for (const id of editableMassIds) {
        if (next[id] !== undefined) continue
        const computed = computedById[id]
        const current = computed?.selfMass_kg ?? 0
        next[id] = Math.max(current * 2, 5)
        changed = true
      }
      return changed ? next : prev
    })
  }, [computedById, editableMassIds])

  React.useEffect(() => {
    if (!dragLayerRef.current) return

    const selection = d3.select(dragLayerRef.current).selectAll<HTMLElement, unknown>('[data-node-id]')

    selection.call(
      d3
        .drag<HTMLElement, unknown>()
        .on('start', function (event) {
          const nodeId = this.dataset.nodeId
          if (!nodeId) return
          const node = computedById[nodeId]
          if (!node) return

          setDrag({
            active: true,
            nodeId,
            startClientX: event.x,
            deltaWorldX_mm: 0,
          })
        })
        .on('drag', function (event) {
          setDrag((prev) => {
            if (!prev.active) return prev
            const dx_px = event.x - prev.startClientX
            const mmPerPx = (xDomain[1] - xDomain[0]) / scaleWidth
            return { ...prev, deltaWorldX_mm: dx_px * mmPerPx }
          })
        })
        .on('end', function () {
          setDrag((prev) => {
            if (!prev.active) return prev

            const nodeId = prev.nodeId
            const delta = prev.deltaWorldX_mm

            setNodesState((curr) => {
              const node = curr[nodeId]
              if (!node) return curr
              return {
                ...curr,
                [nodeId]: {
                  ...node,
                  localOffset: { ...node.localOffset, x: node.localOffset.x + delta },
                },
              }
            })

            return { active: false }
          })
        })
    )
  }, [computedById, scaleWidth, visibleIds, xDomain])

  const toggleCollapse = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const getRenderedWorldX = (id: string) => {
    const node = computedById[id]
    if (!node) return 0
    return node.world_mm.x
  }

  const getRenderedWorldY = (id: string) => {
    const index = visibleIndex[id] ?? 0
    return topPad + index * rowHeight
  }

  const axleMetrics = React.useMemo(() => {
    const cg = solveResult.vehicleCG_mm
    if (!cg) return null
    const anchors = dataset.globals.anchors ?? {}
    const frontAnchorX = anchors.FrontAxlePlane?.x
    const rearAnchorX = anchors.RearAxlePlane?.x
    const rootParams = computedById[solveResult.rootId]?.resolvedParams ?? {}
    const wheelbaseParam = isFiniteNumber(rootParams['vehicle.wheelbase_mm'])
      ? rootParams['vehicle.wheelbase_mm']
      : null
    const frontX = isFiniteNumber(frontAnchorX) ? frontAnchorX : 0
    const rearX = isFiniteNumber(rearAnchorX)
      ? rearAnchorX
      : isFiniteNumber(wheelbaseParam)
        ? frontX + wheelbaseParam
        : null
    if (!isFiniteNumber(rearX) || rearX === frontX) return null
    const wheelbase = rearX - frontX
    const frontPct = ((rearX - cg.x) / wheelbase) * 100
    return { wheelbase, frontPct, rearPct: 100 - frontPct }
  }, [computedById, dataset.globals.anchors, solveResult.rootId, solveResult.vehicleCG_mm])

  const cg = solveResult.vehicleCG_mm
  const massDisplay = formatNumber(solveResult.vehicleMass_kg, 1)
  const cgDisplay = cg
    ? `${formatNumber(cg.x, 1)} / ${formatNumber(cg.y, 1)} / ${formatNumber(cg.z, 1)} mm`
    : '--'
  const izzDisplay =
    solveResult.vehicleIzz_kg_mm2 === null ? '--' : `${formatNumber(solveResult.vehicleIzz_kg_mm2, 0)} kg*mm^2`
  const wheelbaseDisplay = axleMetrics ? `${formatNumber(axleMetrics.wheelbase, 0)} mm` : '--'
  const distributionDisplay = axleMetrics
    ? `${formatNumber(axleMetrics.frontPct, 1)}% / ${formatNumber(axleMetrics.rearPct, 1)}%`
    : '--'

  const handleReset = React.useCallback(() => {
    setNodesState(dataset.nodes)
    setCollapsed(defaultCollapsedSet(dataset.nodes))
    setSelectedId(null)
    setMassEditorId(null)
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(storageKey)
    }
  }, [dataset, storageKey])

  const handleMassChange = React.useCallback((id: string, nextMass: number) => {
    setNodesState((curr) => {
      const node = curr[id]
      if (!node || !node.enabled) return curr
      if (node.mass.mode === 'manual') {
        return {
          ...curr,
          [id]: {
            ...node,
            mass: { ...node.mass, value_kg: Math.max(nextMass, 0) },
          },
        }
      }
      if (node.mass.mode === 'derived') {
        return {
          ...curr,
          [id]: {
            ...node,
            mass: { ...node.mass, override_kg: Math.max(nextMass, 0) },
          },
        }
      }
      return curr
    })
  }, [])

  return (
    <div className="w-full h-full space-y-4">
      <div className="flex items-center gap-2">
        <div className="text-sm text-muted">
          Drag cards horizontally to adjust absolute X (mm). Subtree follows in real time.
        </div>
      </div>

      <Card className="p-4">
        <CardHeader>
          <CardTitle>Vehicle Summary</CardTitle>
          <Button variant="ghost" size="sm" onClick={handleReset}>
            Reset layout
          </Button>
        </CardHeader>
        <div className="grid gap-2 text-sm md:grid-cols-5">
          <div>
            <div className="text-xs text-muted">Total mass</div>
            <div className="font-semibold tabular-nums">{massDisplay} kg</div>
          </div>
          <div>
            <div className="text-xs text-muted">CG (X/Y/Z)</div>
            <div className="font-semibold tabular-nums">{cgDisplay}</div>
          </div>
          <div>
            <div className="text-xs text-muted">Wheelbase</div>
            <div className="font-semibold tabular-nums">{wheelbaseDisplay}</div>
          </div>
          <div>
            <div className="text-xs text-muted">Static dist F/R</div>
            <div className="font-semibold tabular-nums">{distributionDisplay}</div>
          </div>
          <div>
            <div className="text-xs text-muted">Izz</div>
            <div className="font-semibold tabular-nums">{izzDisplay}</div>
          </div>
        </div>
      </Card>

      <div className="min-w-0">
        <div
          ref={viewportRef}
          className="relative border rounded-md bg-background overflow-auto"
          style={{ width: '100%', height }}
        >
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute left-0 right-0 top-0 h-10 border-b bg-muted/20" />
            {d3.ticks(xDomain[0], xDomain[1], 8).map((tick) => (
              <div key={tick} className="absolute top-0 h-full" style={{ left: xScale(tick) }}>
                <div className="h-full w-px bg-border/60" />
                <div className="absolute top-1 -translate-x-1/2 text-[10px] text-muted">
                  {Math.round(tick)} mm
                </div>
              </div>
            ))}
            {selectedBounds ? (
              <div
                className="absolute rounded-lg border border-accent/50 bg-accent/5"
                style={{
                  left: selectedBounds.x,
                  top: selectedBounds.y,
                  width: selectedBounds.width,
                  height: selectedBounds.height,
                }}
              />
            ) : null}
          </div>

          <div ref={dragLayerRef} className="relative">
            {visibleIds.map((id) => {
              const computed = computedById[id]
              const node = previewDataset.nodes[id]
              if (!computed || !node) return null

              const x_mm = getRenderedWorldX(id)
              const x_px = xScale(x_mm)
              const y_px = getRenderedWorldY(id)

              const hasChildren = computed.children.length > 0
              const isCollapsed = collapsed.has(id)
              const indentPx = Math.min(120, computed.depth * 8)
              const isSelected = selectedId === id
              const isInSelection = selectedSubtree?.has(id)

              return (
                <div
                  key={id}
                  data-node-id={id}
                  className="absolute cursor-grab active:cursor-grabbing"
                  style={{ transform: `translate(${x_px - cardWidth / 2}px, ${y_px}px)` }}
                >
                  <Card
                    className={cn(
                      'relative w-[320px] p-2 shadow-sm transition',
                      isInSelection ? 'border-accent/60 bg-accent/5' : 'border-border/70',
                      isSelected && 'ring-2 ring-accent/40'
                    )}
                    onClick={() => setSelectedId(id)}
                  >
                      <div
                        className={cn(
                          'absolute -top-2 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border bg-panel/90 transition',
                          isInSelection ? 'border-accent/60 bg-accent/30' : 'border-border/70',
                          isSelected && 'ring-2 ring-accent/30'
                        )}
                      />
                    <div className="flex items-start gap-2">
                      <div className="pt-0.5" style={{ width: indentPx }} />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {hasChildren ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onPointerDown={(event) => event.stopPropagation()}
                              onClick={(event) => {
                                event.stopPropagation()
                                setSelectedId(id)
                                toggleCollapse(id)
                              }}
                            >
                              {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            </Button>
                          ) : (
                            <div className="h-7 w-7" />
                          )}

                          <div className="min-w-0">
                            <div className="text-[13px] font-medium truncate">{node.name}</div>
                            <button
                              type="button"
                              className="text-xs text-muted hover:text-foreground transition"
                              onPointerDown={(event) => event.stopPropagation()}
                              onClick={(event) => {
                                event.stopPropagation()
                                setSelectedId(id)
                                setMassEditorId(id)
                              }}
                            >
                              X: {Math.round(x_mm)} mm • Mass {formatNumber(computed.totalMass_kg, 1)} kg
                              {!node.enabled ? ' • disabled' : ''}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {(solveResult.errors.length || solveResult.warnings.length) > 0 ? (
        <Card className="border-accent-2/40">
          <CardHeader>
            <CardTitle>Data Issues</CardTitle>
          </CardHeader>
          <div className="space-y-2 text-xs text-muted">
            {solveResult.errors.map((entry, index) => (
              <div key={`error-${index}`}>Error: {entry}</div>
            ))}
            {solveResult.warnings.map((entry, index) => (
              <div key={`warning-${index}`}>Warning: {entry}</div>
            ))}
          </div>
        </Card>
      ) : null}

      {massEditorId ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/15 backdrop-blur-sm"
          onClick={() => setMassEditorId(null)}
        >
          <div className="w-full max-w-2xl px-4" onClick={(event) => event.stopPropagation()}>
            <Card className="max-h-[80vh] overflow-auto">
              <CardHeader>
                <CardTitle>Mass Editor</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setMassEditorId(null)}>
                  Close
                </Button>
              </CardHeader>
              <div className="space-y-3 text-sm">
                {editableMassIds.length === 0 ? (
                  <div className="text-xs text-muted">No editable masses in this subtree.</div>
                ) : (
                  editableMassIds.map((id) => {
                    const node = previewDataset.nodes[id]
                    const computed = computedById[id]
                    if (!node || !computed) return null

                    const current = computed.selfMass_kg
                    const max = massEditorMaxById[id] ?? Math.max(current * 2, 5)

                    return (
                      <div key={`mass-${id}`} className="space-y-1">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-xs text-muted">{node.name}</div>
                            <div className="text-[11px] text-muted">
                              {node.mass.mode === 'derived' ? 'Derived' : 'Manual'} • Current {formatNumber(current, 2)} kg
                            </div>
                          </div>
                          <div className="text-xs tabular-nums">{formatNumber(current, 2)} kg</div>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={max}
                          step={0.1}
                          value={current}
                          onPointerDown={(event) => event.stopPropagation()}
                          onChange={(event) => handleMassChange(id, Number(event.target.value))}
                          onPointerUp={(event) => {
                            const nextValue = Number((event.target as HTMLInputElement).value)
                            setMassEditorMaxById((prev) => ({ ...prev, [id]: Math.max(nextValue * 2, 5) }))
                          }}
                          onMouseUp={(event) => {
                            const nextValue = Number((event.target as HTMLInputElement).value)
                            setMassEditorMaxById((prev) => ({ ...prev, [id]: Math.max(nextValue * 2, 5) }))
                          }}
                          onTouchEnd={(event) => {
                            const nextValue = Number((event.target as HTMLInputElement).value)
                            setMassEditorMaxById((prev) => ({ ...prev, [id]: Math.max(nextValue * 2, 5) }))
                          }}
                          className="w-full"
                        />
                      </div>
                    )
                  })
                )}
              </div>
            </Card>
          </div>
        </div>
      ) : null}

    </div>
  )
}
