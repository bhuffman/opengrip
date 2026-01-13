import { G, mmToM } from '@/lib/physics/units'
import type { Drivetrain } from '@/lib/state/types'

export type AccelEnvelopeInput = {
  massKg: number
  wheelbaseMm: number
  cgHeightMm: number
  frontWeightDistPct: number
  powerWhp: number
  drivetrainLossPct: number
  drivetrain: Drivetrain
  mu: number
  aeroEnabled: boolean
  dragAreaM2: number
  airDensityKgM3: number
  rollingResistanceEnabled: boolean
  rollingResistanceCoeff: number
  speedMaxMps?: number
  speedStepMps?: number
}

export type AccelPoint = {
  v_mps: number
  a_trac_mps2: number
  a_power_mps2: number
  a_net_mps2: number
  regime: 'TRAC' | 'POWER' | 'DRAG'
}

export type AccelEnvelopeOutput = {
  points: AccelPoint[]
  vCross_mps: number
  accelTimes: {
    zeroToSixty: number
    fortyToHundred: number
    sixtyToOneTwenty: number
  }
  terminalSpeed_mps: number | null
  warnings: string[]
}

const POWER_WATT_PER_WHP = 745.699872
const MIN_SPEED_MPS = 1
const INTEGRATION_STEP_MPS = 0.5
const MIN_ACCEL_MPS2 = 0.1

function getTractionAccel(input: AccelEnvelopeInput) {
  const fF = input.frontWeightDistPct / 100
  const wheelbaseM = mmToM(input.wheelbaseMm)
  const cgHeightM = mmToM(input.cgHeightMm)
  const warnings: string[] = []
  let aTrac = 0

  if (input.drivetrain === 'RWD') {
    const denom = 1 - (input.mu * cgHeightM) / wheelbaseM
    if (denom <= 0) warnings.push('invalid_weight_transfer_ratio')
    aTrac = (input.mu * G * (1 - fF)) / Math.max(denom, 0.05)
  } else if (input.drivetrain === 'FWD') {
    const denom = 1 + (input.mu * cgHeightM) / wheelbaseM
    aTrac = (input.mu * G * fF) / denom
  } else {
    aTrac = input.mu * G
  }

  return { aTrac, warnings }
}

function getPowerAtWheelsW(input: AccelEnvelopeInput) {
  const powerCrankW = input.powerWhp * POWER_WATT_PER_WHP
  return powerCrankW * (1 - input.drivetrainLossPct / 100)
}

export function computeAccelEnvelope(input: AccelEnvelopeInput): AccelEnvelopeOutput {
  const warnings: string[] = []
  const { aTrac, warnings: tractionWarnings } = getTractionAccel(input)
  warnings.push(...tractionWarnings)

  const powerAtWheelsW = getPowerAtWheelsW(input)
  const vCross_mps = powerAtWheelsW > 0 && aTrac > 0 ? powerAtWheelsW / (input.massKg * aTrac) : 0

  const maxSpeed = input.speedMaxMps ?? 80
  const step = input.speedStepMps ?? 0.5
  const points: AccelPoint[] = []
  let terminalSpeed: number | null = null

  const getNetAccel = (v: number) => {
    const vSafe = Math.max(v, MIN_SPEED_MPS)
    const aPower = powerAtWheelsW / (vSafe * input.massKg)
    const aLimit = Math.min(aTrac, aPower)
    const aRoll = input.rollingResistanceEnabled ? input.rollingResistanceCoeff * G : 0
    const aDrag = input.aeroEnabled
      ? (0.5 * input.airDensityKgM3 * input.dragAreaM2 * v * v) / input.massKg
      : 0
    return Math.max(aLimit - aDrag - aRoll, 0)
  }

  for (let v = 0; v <= maxSpeed; v += step) {
    const vSafe = Math.max(v, MIN_SPEED_MPS)
    const aPower = powerAtWheelsW / (vSafe * input.massKg)
    const aNet = getNetAccel(v)
    const regime = aNet <= 0.001 ? 'DRAG' : aTrac <= aPower ? 'TRAC' : 'POWER'
    if (terminalSpeed === null && aNet <= 0.001 && v > 0) {
      terminalSpeed = v
    }
    points.push({
      v_mps: v,
      a_trac_mps2: aTrac,
      a_power_mps2: aPower,
      a_net_mps2: aNet,
      regime,
    })
  }

  if (terminalSpeed !== null) warnings.push('terminal_speed_reached')

  const integrateTime = (startMps: number, endMps: number) => {
    let t = 0
    for (let v = startMps; v < endMps; v += INTEGRATION_STEP_MPS) {
      const aNet = getNetAccel(v)
      if (aNet < MIN_ACCEL_MPS2) {
        return Number.POSITIVE_INFINITY
      }
      t += INTEGRATION_STEP_MPS / aNet
    }
    return t
  }

  return {
    points,
    vCross_mps,
    accelTimes: {
      zeroToSixty: integrateTime(0, 26.8224),
      fortyToHundred: integrateTime(17.8816, 44.704),
      sixtyToOneTwenty: integrateTime(26.8224, 53.6448),
    },
    terminalSpeed_mps: terminalSpeed,
    warnings,
  }
}
