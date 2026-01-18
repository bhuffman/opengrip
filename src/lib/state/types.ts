export type Drivetrain = 'RWD' | 'FWD' | 'AWD'
export type MuPreset = 'endurance' | 'aggressive' | 'slick'

export type CoreStateV1 = {
  massKg: number
  wheelbaseMm: number
  trackFrontMm: number
  trackRearMm: number
  cgHeightMm: number
  frontWeightDistPct: number
  powerWhp: number
  drivetrainLossPct: number
  drivetrain: Drivetrain
  rollingRadiusMm: number
  muPreset: MuPreset
  muOverride: number | null
  airDensityKgM3: number
  rollingResistanceCoeff: number
  dragAreaM2: number
  aeroEnabled: boolean
  rollingResistanceEnabled: boolean
}

export type CgCalcStateV1 = {
  latG: number
  longG: number
  speedKph: number
}

export type AccelCalcStateV1 = Record<string, never>

export type GearingCalcStateV1 = {
  gearRatios: number[]
  redlineRpm: number
  finalDrive: number
  targetTopSpeedKph: number
}

export type BomTreeCalcStateV1 = Record<string, never>

export type CalculatorId = 'cg-load-transfer' | 'accel-envelope' | 'gearing' | 'bom-tree'

export type CalcStateById = {
  'cg-load-transfer': CgCalcStateV1
  'accel-envelope': AccelCalcStateV1
  gearing: GearingCalcStateV1
  'bom-tree': BomTreeCalcStateV1
}

export type AppStateV1 = {
  v: 1
  core: CoreStateV1
  calc: Partial<CalcStateById>
}
