import { mmToM } from '@/lib/physics/units'

export type GearingInput = {
  redlineRpm: number
  gearRatios: number[]
  finalDrive: number
  rollingRadiusMm: number
  targetTopSpeedKph: number
}

export type GearingOutput = {
  speedsKph: number[]
  rpmDrops: number[]
  coverageGapsKph: number[]
  recommendedFinalDrive: {
    min: number
    max: number
  }
}

export function calcGearing(input: GearingInput): GearingOutput {
  if (input.gearRatios.length === 0) {
    return {
      speedsKph: [],
      rpmDrops: [],
      coverageGapsKph: [],
      recommendedFinalDrive: { min: 0, max: 0 },
    }
  }

  const circumferenceM = Math.PI * 2 * mmToM(input.rollingRadiusMm)
  const speedsKph = input.gearRatios.map((ratio) => {
    const wheelRps = input.redlineRpm / 60 / (ratio * input.finalDrive)
    const speedMs = wheelRps * circumferenceM
    return speedMs * 3.6
  })

  const rpmDrops = input.gearRatios.slice(0, -1).map((ratio, index) => {
    const nextRatio = input.gearRatios[index + 1]
    const nextRpm = input.redlineRpm * (nextRatio / ratio)
    return input.redlineRpm - nextRpm
  })

  const coverageGapsKph = speedsKph.slice(0, -1).map((speed, index) => {
    const nextSpeed = speedsKph[index + 1]
    return Math.max(speed - nextSpeed, 0)
  })

  const topGear = input.gearRatios[input.gearRatios.length - 1]
  const targetWheelRps = (input.targetTopSpeedKph / 3.6) / circumferenceM
  const targetFinalDrive = input.redlineRpm / 60 / (targetWheelRps * topGear)

  return {
    speedsKph,
    rpmDrops,
    coverageGapsKph,
    recommendedFinalDrive: {
      min: targetFinalDrive * 0.9,
      max: targetFinalDrive * 1.1,
    },
  }
}
