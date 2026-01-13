import { gToMs2, kgToN, mmToM, G } from '@/lib/physics/units'
import type { CoreStateV1, CgCalcStateV1 } from '@/lib/state/types'

export type Calc1Outputs = {
  g_mps2: number
  weightN: number
  frontAxleStaticN: number
  rearAxleStaticN: number
  frontAxleLoadN: number
  rearAxleLoadN: number
  latAccel_mps2: number
  longAccel_mps2: number
  longTransferN: number
  frontTransferN: number
  rearTransferN: number
  totalTransferN: number
  Fz_FL_N: number
  Fz_FR_N: number
  Fz_RL_N: number
  Fz_RR_N: number
  minWheelLoadN: number
  anyWheelLift: boolean
  warnings: string[]
  dTransfer_dCgHeight_N_per_10mm: number
  dFrontTransfer_dTrack_N_per_25mm: number
  dRearTransfer_dTrack_N_per_25mm: number
  dTransfer_dLatG_N_per_0_1g: number
}

type TransferResult = {
  frontAxleLoadN: number
  rearAxleLoadN: number
  longTransferN: number
  frontTransferN: number
  rearTransferN: number
  totalTransferN: number
}

function computeTransfer(core: CoreStateV1, latG: number, longG: number): TransferResult {
  const weightN = kgToN(core.massKg)
  const frontStaticN = weightN * (core.frontWeightDistPct / 100)
  const rearStaticN = weightN - frontStaticN

  const aX = gToMs2(longG)
  const h = mmToM(core.cgHeightMm)
  const wheelbaseM = mmToM(core.wheelbaseMm)
  const longTransferN = (core.massKg * aX * h) / wheelbaseM

  const frontAxleLoadN = frontStaticN - longTransferN
  const rearAxleLoadN = rearStaticN + longTransferN

  const mF = frontAxleLoadN / G
  const mR = rearAxleLoadN / G
  const aY = gToMs2(latG)
  const tF = mmToM(core.trackFrontMm)
  const tR = mmToM(core.trackRearMm)

  const frontTransferN = (mF * aY * h) / tF
  const rearTransferN = (mR * aY * h) / tR

  return {
    frontAxleLoadN,
    rearAxleLoadN,
    longTransferN,
    frontTransferN,
    rearTransferN,
    totalTransferN: frontTransferN + rearTransferN,
  }
}

export function computeCgLoadTransfer(core: CoreStateV1, calc: CgCalcStateV1): Calc1Outputs {
  const latG = calc.latG
  const latGAbs = Math.abs(latG)
  const weightN = kgToN(core.massKg)
  const frontAxleStaticN = weightN * (core.frontWeightDistPct / 100)
  const rearAxleStaticN = weightN - frontAxleStaticN
  const latAccel_mps2 = gToMs2(latG)
  const longAccel_mps2 = gToMs2(calc.longG)

  const transfer = computeTransfer(core, latGAbs, calc.longG)

  const frontStaticPerWheel = transfer.frontAxleLoadN / 2
  const rearStaticPerWheel = transfer.rearAxleLoadN / 2

  const frontDelta = transfer.frontTransferN / 2
  const rearDelta = transfer.rearTransferN / 2

  const isLeftTurn = latG < 0

  const Fz_FR_N = frontStaticPerWheel + (isLeftTurn ? frontDelta : -frontDelta)
  const Fz_FL_N = frontStaticPerWheel + (isLeftTurn ? -frontDelta : frontDelta)
  const Fz_RR_N = rearStaticPerWheel + (isLeftTurn ? rearDelta : -rearDelta)
  const Fz_RL_N = rearStaticPerWheel + (isLeftTurn ? -rearDelta : rearDelta)

  const minWheelLoadN = Math.min(Fz_FL_N, Fz_FR_N, Fz_RL_N, Fz_RR_N)
  const warnings: string[] = []
  const anyWheelLift = minWheelLoadN < 0

  if (anyWheelLift) {
    warnings.push('wheel_lift')
  }

  const transferCg = computeTransfer({ ...core, cgHeightMm: core.cgHeightMm + 10 }, latGAbs, calc.longG)
  const transferFrontTrack = computeTransfer({ ...core, trackFrontMm: core.trackFrontMm + 25 }, latGAbs, calc.longG)
  const transferRearTrack = computeTransfer({ ...core, trackRearMm: core.trackRearMm + 25 }, latGAbs, calc.longG)
  const transferLatG = computeTransfer(core, latGAbs + 0.1, calc.longG)

  return {
    g_mps2: G,
    weightN,
    frontAxleStaticN,
    rearAxleStaticN,
    frontAxleLoadN: transfer.frontAxleLoadN,
    rearAxleLoadN: transfer.rearAxleLoadN,
    latAccel_mps2,
    longAccel_mps2,
    longTransferN: transfer.longTransferN,
    frontTransferN: transfer.frontTransferN,
    rearTransferN: transfer.rearTransferN,
    totalTransferN: transfer.totalTransferN,
    Fz_FL_N,
    Fz_FR_N,
    Fz_RL_N,
    Fz_RR_N,
    minWheelLoadN,
    anyWheelLift,
    warnings,
    dTransfer_dCgHeight_N_per_10mm: transferCg.totalTransferN - transfer.totalTransferN,
    dFrontTransfer_dTrack_N_per_25mm: transferFrontTrack.frontTransferN - transfer.frontTransferN,
    dRearTransfer_dTrack_N_per_25mm: transferRearTrack.rearTransferN - transfer.rearTransferN,
    dTransfer_dLatG_N_per_0_1g: transferLatG.totalTransferN - transfer.totalTransferN,
  }
}
