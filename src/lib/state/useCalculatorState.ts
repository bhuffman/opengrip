import * as React from 'react'
import type { AppStateV1, CalculatorId, CoreStateV1, CalcStateById } from '@/lib/state/types'
import { CALC_DEFAULTS, CORE_DEFAULTS } from '@/lib/state/defaults'
import { parseStateFromSearch, serializeStateToSearch } from '@/lib/state/urlCodecV1'
import { useLocation, useNavigate } from 'react-router-dom'

const STORAGE_KEY = 'opengrip.core.v1'

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function sanitizeCore(core: CoreStateV1): CoreStateV1 {
  const muPreset = core.muPreset === 'endurance' || core.muPreset === 'aggressive' || core.muPreset === 'slick'
    ? core.muPreset
    : CORE_DEFAULTS.muPreset
  const muOverride = Number.isFinite(core.muOverride ?? NaN) && (core.muOverride ?? 0) > 0 ? core.muOverride : null
  return {
    massKg: Math.max(core.massKg, 1),
    wheelbaseMm: Math.max(core.wheelbaseMm, 500),
    trackFrontMm: Math.max(core.trackFrontMm, 500),
    trackRearMm: Math.max(core.trackRearMm, 500),
    cgHeightMm: Math.max(core.cgHeightMm, 50),
    frontWeightDistPct: clamp(core.frontWeightDistPct, 0, 100),
    powerWhp: Math.max(core.powerWhp, 0),
    drivetrainLossPct: clamp(core.drivetrainLossPct, 0, 40),
    drivetrain: core.drivetrain,
    rollingRadiusMm: Math.max(core.rollingRadiusMm, 100),
    muPreset,
    muOverride,
    airDensityKgM3: clamp(core.airDensityKgM3, 0.5, 2),
    rollingResistanceCoeff: clamp(core.rollingResistanceCoeff, 0, 0.05),
    dragAreaM2: Math.max(core.dragAreaM2, 0.1),
    aeroEnabled: core.aeroEnabled,
    rollingResistanceEnabled: core.rollingResistanceEnabled,
  }
}

function loadStoredCore(): CoreStateV1 | null {
  if (typeof window === 'undefined') return null
  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as CoreStateV1
    return sanitizeCore({ ...CORE_DEFAULTS, ...parsed })
  } catch {
    return null
  }
}

function saveStoredCore(core: CoreStateV1) {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(core))
}

function mergeWithDefaults(calcId: CalculatorId, parsed: ReturnType<typeof parseStateFromSearch>) {
  const core = sanitizeCore({ ...CORE_DEFAULTS, ...(parsed.core ?? {}) })
  const calcDefaults = CALC_DEFAULTS[calcId]
  const calc = { ...calcDefaults, ...(parsed.calc?.[calcId] ?? {}) }
  return {
    v: 1 as const,
    core,
    calc: { [calcId]: calc },
  }
}

function stateEquals(a: AppStateV1, b: AppStateV1, calcId: CalculatorId) {
  const aCalc = a.calc[calcId] ?? CALC_DEFAULTS[calcId]
  const bCalc = b.calc[calcId] ?? CALC_DEFAULTS[calcId]
  return JSON.stringify(a.core) === JSON.stringify(b.core) && JSON.stringify(aCalc) === JSON.stringify(bCalc)
}

export function useCalculatorState<T extends CalculatorId>(calcId: T) {
  const location = useLocation()
  const navigate = useNavigate()
  const parsed = React.useMemo(() => parseStateFromSearch(location.search), [location.search])
  const [state, setState] = React.useState<AppStateV1>(() => mergeWithDefaults(calcId, parsed))
  const pendingRef = React.useRef<number | null>(null)
  const storageAppliedRef = React.useRef(false)
  const lastEncodedRef = React.useRef<string | null>(null)

  React.useEffect(() => {
    if (lastEncodedRef.current && lastEncodedRef.current === location.search) {
      lastEncodedRef.current = null
      return
    }
    const merged = mergeWithDefaults(calcId, parsed)
    setState((prev) => {
      if (stateEquals(prev, merged, calcId)) return prev
      return merged
    })
    storageAppliedRef.current = false
  }, [calcId, parsed])

  React.useEffect(() => {
    if (parsed.hasCore || storageAppliedRef.current) return
    const stored = loadStoredCore()
    storageAppliedRef.current = true
    if (!stored) return
    setState((prev) => ({
      ...prev,
      core: stored,
    }))
  }, [parsed.hasCore])

  React.useEffect(() => {
    saveStoredCore(state.core)
  }, [state.core])

  const search = React.useMemo(() => serializeStateToSearch(state, calcId), [state, calcId])

  const getSearchForCalc = React.useCallback(
    (targetId: CalculatorId) => {
      const calcState =
        targetId === calcId ? state.calc[calcId] ?? CALC_DEFAULTS[calcId] : CALC_DEFAULTS[targetId]
      const nextState: AppStateV1 = {
        v: 1,
        core: state.core,
        calc: { [targetId]: calcState },
      }
      return serializeStateToSearch(nextState, targetId)
    },
    [calcId, state.calc, state.core]
  )

  React.useEffect(() => {
    if (typeof window === 'undefined') return
    if (search === location.search) return

    if (pendingRef.current) {
      window.clearTimeout(pendingRef.current)
    }

    pendingRef.current = window.setTimeout(() => {
      lastEncodedRef.current = search
      navigate({ pathname: location.pathname, search }, { replace: true, preventScrollReset: true })
    }, 60)

    return () => {
      if (pendingRef.current) {
        window.clearTimeout(pendingRef.current)
      }
    }
  }, [search, location.pathname, location.search, navigate])

  const updateCore = React.useCallback((patch: Partial<CoreStateV1>) => {
    setState((prev) => ({
      ...prev,
      core: sanitizeCore({ ...prev.core, ...patch }),
    }))
  }, [])

  const updateCalc = React.useCallback(
    (patch: Partial<CalcStateById[T]>) => {
      setState((prev) => ({
        ...prev,
        calc: {
          ...prev.calc,
          [calcId]: {
            ...CALC_DEFAULTS[calcId],
            ...(prev.calc[calcId] ?? {}),
            ...patch,
          },
        },
      }))
    },
    [calcId]
  )

  return {
    state,
    core: state.core,
    calc: (state.calc[calcId] ?? CALC_DEFAULTS[calcId]) as CalcStateById[T],
    updateCore,
    updateCalc,
    search,
    getSearchForCalc,
  }
}
