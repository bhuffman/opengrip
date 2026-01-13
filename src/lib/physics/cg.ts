import { gToMs2, kgToN, mmToM } from '@/lib/physics/units'

export type CgLoadTransferInput = {
  wheelbaseMm: number
  trackFrontMm: number
  trackRearMm: number
  massKg: number
  cgHeightMm: number
  staticWeightFrontPct: number
  lateralAccelG: number
}

export type CgLoadTransferOutput = {
  totalTransferN: number
  frontTransferN: number
  rearTransferN: number
  frontPerWheelN: number
  rearPerWheelN: number
  sensitivityNPer10mm: number
  trackAverageMm: number
}

export function calcCgLoadTransfer(input: CgLoadTransferInput): CgLoadTransferOutput {
  const trackAverageMm = (input.trackFrontMm + input.trackRearMm) / 2
  const trackAverageM = mmToM(trackAverageMm)
  const cgHeightM = mmToM(input.cgHeightMm)

  const weightN = kgToN(input.massKg)
  const frontWeightN = weightN * (input.staticWeightFrontPct / 100)
  const rearWeightN = weightN - frontWeightN

  const ay = gToMs2(input.lateralAccelG)
  const totalTransferN = (input.massKg * ay * cgHeightM) / trackAverageM

  const frontTransferN = totalTransferN * (frontWeightN / weightN)
  const rearTransferN = totalTransferN * (rearWeightN / weightN)

  const frontPerWheelN = frontTransferN / 2
  const rearPerWheelN = rearTransferN / 2

  const sensitivityNPer10mm = (input.massKg * ay * mmToM(10)) / trackAverageM

  return {
    totalTransferN,
    frontTransferN,
    rearTransferN,
    frontPerWheelN,
    rearPerWheelN,
    sensitivityNPer10mm,
    trackAverageMm,
  }
}
