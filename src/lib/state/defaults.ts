import type {
  AccelCalcStateV1,
  BomTreeCalcStateV1,
  CalcStateById,
  CoreStateV1,
  CgCalcStateV1,
  GearingCalcStateV1,
} from '@/lib/state/types'

export const CORE_DEFAULTS: CoreStateV1 = {
  massKg: 861,
  wheelbaseMm: 2750,
  trackFrontMm: 1665,
  trackRearMm: 1690,
  cgHeightMm: 450,
  frontWeightDistPct: 45,
  powerWhp: 255,
  drivetrainLossPct: 15,
  drivetrain: 'RWD',
  rollingRadiusMm: 317,
  muPreset: 'endurance',
  muOverride: null,
  airDensityKgM3: 1.225,
  rollingResistanceCoeff: 0.015,
  dragAreaM2: 1.2,
  aeroEnabled: false,
  rollingResistanceEnabled: false,
}

export const CG_DEFAULTS: CgCalcStateV1 = {
  latG: -1.3,
  longG: 0,
  speedKph: 100,
}

export const ACCEL_DEFAULTS: AccelCalcStateV1 = {
}

export const GEARING_DEFAULTS: GearingCalcStateV1 = {
  gearRatios: [3.5, 2.1, 1.4, 1.0, 0.82],
  redlineRpm: 7000,
  finalDrive: 4.1,
  targetTopSpeedKph: 220,
}

export const BOM_TREE_DEFAULTS: BomTreeCalcStateV1 = {}

export const CALC_DEFAULTS: CalcStateById = {
  'cg-load-transfer': CG_DEFAULTS,
  'accel-envelope': ACCEL_DEFAULTS,
  gearing: GEARING_DEFAULTS,
  'bom-tree': BOM_TREE_DEFAULTS,
}
