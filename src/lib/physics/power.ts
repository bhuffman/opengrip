import { kgToN, kWToW, mmToM } from '@/lib/physics/units'

export type DriveType = 'RWD' | 'FWD' | 'AWD'

export type PowerWeightInput = {
  massKg: number
  powerKw: number
  tireRadiusMm: number
  drivenWheels: DriveType
  mu: number
  drivetrainLossPct: number
  aeroEnabled: boolean
  aeroCdA: number
  airDensity: number
}

export type PowerWeightOutput = {
  tractionForceN: number
  powerAtWheelsW: number
  switchSpeedMs: number
  wheelTorqueTractionNm: number
  accelTimes: {
    zeroToSixty: number
    fortyToHundred: number
    sixtyToOneTwenty: number
  }
}

const driveWeightLookup: Record<DriveType, number> = {
  RWD: 0.55,
  FWD: 0.6,
  AWD: 1,
}

function timeToSpeed(targetMs: number, input: PowerWeightInput, tractionForceN: number, powerAtWheelsW: number) {
  const dt = 0.05
  let t = 0
  let v = 0

  while (v < targetMs && t < 120) {
    const forcePower = powerAtWheelsW / Math.max(v, 0.5)
    const forceAvailable = Math.min(tractionForceN, forcePower)
    const drag = input.aeroEnabled
      ? 0.5 * input.airDensity * input.aeroCdA * v * v
      : 0
    const netForce = Math.max(forceAvailable - drag, 0)
    const accel = netForce / input.massKg
    v += accel * dt
    t += dt
  }

  return t
}

function timeBetweenSpeeds(
  startMs: number,
  endMs: number,
  input: PowerWeightInput,
  tractionForceN: number,
  powerAtWheelsW: number
) {
  const dt = 0.05
  let t = 0
  let v = startMs

  while (v < endMs && t < 120) {
    const forcePower = powerAtWheelsW / Math.max(v, 0.5)
    const forceAvailable = Math.min(tractionForceN, forcePower)
    const drag = input.aeroEnabled
      ? 0.5 * input.airDensity * input.aeroCdA * v * v
      : 0
    const netForce = Math.max(forceAvailable - drag, 0)
    const accel = netForce / input.massKg
    v += accel * dt
    t += dt
  }

  return t
}

export function calcPowerWeight(input: PowerWeightInput): PowerWeightOutput {
  const weightN = kgToN(input.massKg)
  const driveWeight = weightN * driveWeightLookup[input.drivenWheels]
  const tractionForceN = driveWeight * input.mu

  const powerAtWheelsW = kWToW(input.powerKw) * (1 - input.drivetrainLossPct / 100)
  const safeTraction = Math.max(tractionForceN, 1)
  const switchSpeedMs = powerAtWheelsW / safeTraction
  const wheelTorqueTractionNm = tractionForceN * mmToM(input.tireRadiusMm)

  const zeroToSixty = timeToSpeed(26.8224, input, tractionForceN, powerAtWheelsW)
  const fortyToHundred = timeBetweenSpeeds(17.8816, 44.704, input, tractionForceN, powerAtWheelsW)
  const sixtyToOneTwenty = timeBetweenSpeeds(26.8224, 53.6448, input, tractionForceN, powerAtWheelsW)

  return {
    tractionForceN,
    powerAtWheelsW,
    switchSpeedMs,
    wheelTorqueTractionNm,
    accelTimes: {
      zeroToSixty,
      fortyToHundred,
      sixtyToOneTwenty,
    },
  }
}
