import { describe, expect, it } from 'vitest'
import { computeAccelEnvelope } from '@/lib/physics/power'

const baseInput = {
  massKg: 1000,
  wheelbaseMm: 2600,
  cgHeightMm: 500,
  frontWeightDistPct: 55,
  powerWhp: 300,
  drivetrainLossPct: 15,
  drivetrain: 'RWD' as const,
  mu: 1.1,
  aeroEnabled: false,
  dragAreaM2: 1.8,
  airDensityKgM3: 1.225,
  rollingResistanceEnabled: false,
  rollingResistanceCoeff: 0.015,
}

describe('computeAccelEnvelope', () => {
  it('decreases power-limited acceleration with speed', () => {
    const output = computeAccelEnvelope(baseInput)
    const low = output.points.find((point) => point.v_mps >= 5)
    const high = output.points.find((point) => point.v_mps >= 40)
    expect(low?.a_power_mps2).toBeGreaterThan(high?.a_power_mps2 ?? 0)
  })

  it('matches the analytical traction/power crossover', () => {
    const output = computeAccelEnvelope(baseInput)
    const powerAtWheels = baseInput.powerWhp * 745.699872 * (1 - baseInput.drivetrainLossPct / 100)
    const aTrac = output.points[0].a_trac_mps2
    const expected = powerAtWheels / (baseInput.massKg * aTrac)
    expect(output.vCross_mps).toBeCloseTo(expected, 3)
  })

  it('increases RWD traction accel with mu, rear weight, and CG height', () => {
    const lowMu = computeAccelEnvelope({ ...baseInput, mu: 0.9 })
    const highMu = computeAccelEnvelope({ ...baseInput, mu: 1.2 })
    expect(highMu.points[0].a_trac_mps2).toBeGreaterThan(lowMu.points[0].a_trac_mps2)

    const frontHeavy = computeAccelEnvelope({ ...baseInput, frontWeightDistPct: 60 })
    const rearHeavy = computeAccelEnvelope({ ...baseInput, frontWeightDistPct: 50 })
    expect(rearHeavy.points[0].a_trac_mps2).toBeGreaterThan(frontHeavy.points[0].a_trac_mps2)

    const lowCg = computeAccelEnvelope({ ...baseInput, cgHeightMm: 400 })
    const highCg = computeAccelEnvelope({ ...baseInput, cgHeightMm: 600 })
    expect(highCg.points[0].a_trac_mps2).toBeGreaterThan(lowCg.points[0].a_trac_mps2)
  })
})
