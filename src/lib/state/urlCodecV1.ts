import type {
  AccelCalcStateV1,
  AppStateV1,
  BomTreeCalcStateV1,
  CalculatorId,
  CgCalcStateV1,
  CoreStateV1,
  GearingCalcStateV1,
} from '@/lib/state/types'

const TOKEN_KEYS = [
  'mux',
  'mu',
  'rho',
  'crr',
  'cda',
  'aero',
  'ae',
  'loss',
  'ls',
  'wb',
  'tf',
  'tr',
  'fw',
  'pw',
  'td',
  'rr',
  'dr',
  'dir',
  'ax',
  'sp',
  'red',
  'fd',
  'gr',
  'ts',
  'm',
  'h',
  'g',
] as const

export type ParsedState = {
  version: 1
  core?: Partial<CoreStateV1>
  calc?: Partial<{
    'cg-load-transfer': Partial<CgCalcStateV1>
    'accel-envelope': Partial<AccelCalcStateV1>
    gearing: Partial<GearingCalcStateV1>
    'bom-tree': Partial<BomTreeCalcStateV1>
  }>
  hasCore: boolean
}

const CORE_KEYS = new Set([
  'm',
  'wb',
  'tf',
  'tr',
  'h',
  'fw',
  'pw',
  'ls',
  'loss',
  'dr',
  'td',
  'rr',
  'mu',
  'mux',
  'rho',
  'crr',
  'cda',
  'aero',
  'ae',
])

function parseScaled(value: string, divisor: number, fallbackDivisor = divisor) {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return null
  if (Math.abs(parsed) > fallbackDivisor) return parsed / divisor
  return parsed
}

function parseToken(token: string) {
  for (const key of TOKEN_KEYS) {
    if (token.startsWith(key)) {
      return { key, raw: token.slice(key.length) }
    }
  }
  return null
}

const DRIVETRAIN_TOKEN = {
  RWD: 'r',
  FWD: 'f',
  AWD: 'a',
} as const

const MU_PRESET_TOKEN = {
  endurance: 'e',
  aggressive: 'a',
  slick: 's',
} as const

export function parseStateFromSearch(search: string): ParsedState {
  const params = new URLSearchParams(search)
  const payload = params.get('s')

  if (!payload) {
    return { version: 1, hasCore: false }
  }

  const tokens = payload.split('.').filter(Boolean)
  const versionToken = tokens[0]
  const version = versionToken?.startsWith('v') ? Number(versionToken.slice(1)) : 1
  const sliceStart = versionToken?.startsWith('v') ? 1 : 0

  const core: Partial<CoreStateV1> = {}
  const calc: ParsedState['calc'] = {}
  let hasCore = false
  let pendingLatG: number | null = null
  let pendingDir: 'L' | 'R' = 'L'
  let pendingMuPreset: CoreStateV1['muPreset'] | null = null
  let pendingMuOverride: number | null = null

  for (const token of tokens.slice(sliceStart)) {
    if (token === 'aero0' || token === 'aero1') {
      hasCore = true
      core.aeroEnabled = token === 'aero1'
      continue
    }
    if (token === 'rr0' || token === 'rr1') {
      hasCore = true
      core.rollingResistanceEnabled = token === 'rr1'
      continue
    }
    const parsedToken = parseToken(token)
    if (!parsedToken) continue

    const { key, raw } = parsedToken

    if (CORE_KEYS.has(key)) {
      hasCore = true
    }

    switch (key) {
      case 'm': {
        const value = Number(raw)
        if (Number.isFinite(value)) core.massKg = value
        break
      }
      case 'wb': {
        const value = Number(raw)
        if (Number.isFinite(value)) core.wheelbaseMm = value
        break
      }
      case 'tf': {
        const value = Number(raw)
        if (Number.isFinite(value)) core.trackFrontMm = value
        break
      }
      case 'tr': {
        const value = Number(raw)
        if (Number.isFinite(value)) core.trackRearMm = value
        break
      }
      case 'h': {
        const value = Number(raw)
        if (Number.isFinite(value)) core.cgHeightMm = value
        break
      }
      case 'fw': {
        const value = parseScaled(raw, 10, 100)
        if (value !== null) core.frontWeightDistPct = value
        break
      }
      case 'td': {
        const value = Number(raw)
        if (Number.isFinite(value)) core.rollingRadiusMm = value / 2
        break
      }
      case 'rr': {
        const value = Number(raw)
        if (Number.isFinite(value)) core.rollingRadiusMm = value
        break
      }
      case 'pw': {
        const value = Number(raw)
        if (Number.isFinite(value)) core.powerWhp = value
        break
      }
      case 'ls': {
        const value = parseScaled(raw, 10, 100)
        if (value !== null) core.drivetrainLossPct = value
        break
      }
      case 'dr': {
        if (raw === 'r') core.drivetrain = 'RWD'
        if (raw === 'f') core.drivetrain = 'FWD'
        if (raw === 'a') core.drivetrain = 'AWD'
        if (raw === 'RWD' || raw === 'FWD' || raw === 'AWD') core.drivetrain = raw
        break
      }
      case 'mu': {
        if (raw === 'e') core.muPreset = 'endurance'
        if (raw === 'a') core.muPreset = 'aggressive'
        if (raw === 's') core.muPreset = 'slick'
        const value = parseScaled(raw, 100, 10)
        if (value !== null) pendingMuOverride = value
        if (raw === 'e' || raw === 'a' || raw === 's') pendingMuPreset = core.muPreset
        break
      }
      case 'mux': {
        const value = parseScaled(raw, 1000, 10)
        if (value !== null) pendingMuOverride = value
        break
      }
      case 'rho': {
        const value = parseScaled(raw, 1000, 10)
        if (value !== null) core.airDensityKgM3 = value
        break
      }
      case 'crr': {
        const value = parseScaled(raw, 10000, 10)
        if (value !== null) core.rollingResistanceCoeff = value
        break
      }
      case 'cda': {
        const value = Number(raw)
        if (Number.isFinite(value)) {
          if (value > 100) core.dragAreaM2 = value / 1000
          else if (value > 10) core.dragAreaM2 = value / 100
          else core.dragAreaM2 = value
        }
        break
      }
      case 'aero': {
        if (raw === '1') core.aeroEnabled = true
        if (raw === '0') core.aeroEnabled = false
        break
      }
      case 'g': {
        const value = parseScaled(raw, 100, 10)
        if (value !== null) {
          pendingLatG = Math.abs(value)
          if (value < 0) pendingDir = 'L'
        }
        break
      }
      case 'ax': {
        const value = parseScaled(raw, 100, 10)
        if (value !== null) {
          calc['cg-load-transfer'] = { ...calc['cg-load-transfer'], longG: value }
        }
        break
      }
      case 'sp': {
        const value = Number(raw)
        if (Number.isFinite(value)) {
          calc['cg-load-transfer'] = { ...calc['cg-load-transfer'], speedKph: value }
        }
        break
      }
      case 'dir': {
        if (raw === 'L' || raw === 'R') pendingDir = raw
        if (raw === 'l') pendingDir = 'L'
        if (raw === 'r') pendingDir = 'R'
        break
      }
      case 'loss': {
        const value = Number(raw)
        if (Number.isFinite(value)) {
          core.drivetrainLossPct = value
        }
        break
      }
      case 'ae': {
        const value = raw === '1'
        core.aeroEnabled = value
        break
      }
      case 'red': {
        const value = Number(raw)
        if (Number.isFinite(value)) {
          calc.gearing = { ...calc.gearing, redlineRpm: value }
        }
        break
      }
      case 'fd': {
        const value = parseScaled(raw, 100, 10)
        if (value !== null) {
          calc.gearing = { ...calc.gearing, finalDrive: value }
        }
        break
      }
      case 'gr': {
        const ratios = raw
          .split(',')
          .map((entry) => Number(entry.trim()))
          .filter((entry) => Number.isFinite(entry) && entry > 0)
        if (ratios.length) {
          calc.gearing = { ...calc.gearing, gearRatios: ratios }
        }
        break
      }
      case 'ts': {
        const value = Number(raw)
        if (Number.isFinite(value)) {
          calc.gearing = { ...calc.gearing, targetTopSpeedKph: value }
        }
        break
      }
      default:
        break
    }
  }

  if (pendingLatG !== null) {
    const signedLatG = pendingDir === 'L' ? -Math.abs(pendingLatG) : Math.abs(pendingLatG)
    calc['cg-load-transfer'] = { ...calc['cg-load-transfer'], latG: signedLatG }
  }
  if (pendingMuPreset !== null) {
    core.muPreset = pendingMuPreset
  }
  if (pendingMuOverride !== null) {
    core.muOverride = pendingMuOverride
  }

  return {
    version: version === 1 ? 1 : 1,
    core: Object.keys(core).length ? core : undefined,
    calc: Object.keys(calc).length ? calc : undefined,
    hasCore,
  }
}

function toToken(key: string, value: string | number) {
  return `${key}${value}`
}

export function serializeStateToSearch(state: AppStateV1, calcId?: CalculatorId) {
  const tokens: string[] = ['v1']
  const core = state.core

  tokens.push(toToken('m', Math.round(core.massKg)))
  tokens.push(toToken('wb', Math.round(core.wheelbaseMm)))
  tokens.push(toToken('tf', Math.round(core.trackFrontMm)))
  tokens.push(toToken('tr', Math.round(core.trackRearMm)))
  tokens.push(toToken('h', Math.round(core.cgHeightMm)))
  tokens.push(toToken('fw', Math.round(core.frontWeightDistPct * 10)))
  tokens.push(toToken('pw', Math.round(core.powerWhp)))
  tokens.push(toToken('ls', Math.round(core.drivetrainLossPct * 10)))
  tokens.push(toToken('dr', DRIVETRAIN_TOKEN[core.drivetrain]))
  tokens.push(toToken('rr', Math.round(core.rollingRadiusMm)))
  tokens.push(toToken('mu', MU_PRESET_TOKEN[core.muPreset]))
  if (core.muOverride !== null && Number.isFinite(core.muOverride)) {
    tokens.push(toToken('mux', Math.round(core.muOverride * 1000)))
  }
  tokens.push(toToken('rho', Math.round(core.airDensityKgM3 * 1000)))
  tokens.push(toToken('crr', Math.round(core.rollingResistanceCoeff * 10000)))
  tokens.push(toToken('cda', Math.round(core.dragAreaM2 * 1000)))
  tokens.push(`aero${core.aeroEnabled ? 1 : 0}`)
  tokens.push(`rr${core.rollingResistanceEnabled ? 1 : 0}`)

  if (calcId && state.calc[calcId]) {
    const calcState = state.calc[calcId]

    if (calcId === 'cg-load-transfer') {
      const cg = calcState as CgCalcStateV1
      tokens.push(toToken('g', Math.round(Math.abs(cg.latG) * 100)))
      tokens.push(toToken('dir', cg.latG <= 0 ? 'L' : 'R'))
      tokens.push(toToken('ax', Math.round(cg.longG * 100)))
      tokens.push(toToken('sp', Math.round(cg.speedKph)))
    }

    if (calcId === 'gearing') {
      const gearing = calcState as GearingCalcStateV1
      if (gearing.gearRatios.length) {
        tokens.push(toToken('gr', gearing.gearRatios.join(',')))
      }
      tokens.push(toToken('red', Math.round(gearing.redlineRpm)))
      tokens.push(toToken('fd', Math.round(gearing.finalDrive * 100)))
      tokens.push(toToken('ts', Math.round(gearing.targetTopSpeedKph)))
    }
  }

  const search = `?s=${tokens.join('.')}`
  return search
}
