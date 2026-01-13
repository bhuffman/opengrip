import { describe, expect, it } from 'vitest'
import { calcCgLoadTransfer } from '@/lib/physics/cg'

describe('calcCgLoadTransfer', () => {
  it('computes load transfer with symmetric track', () => {
    const result = calcCgLoadTransfer({
      wheelbaseMm: 2500,
      trackFrontMm: 1500,
      trackRearMm: 1500,
      massKg: 1000,
      cgHeightMm: 500,
      staticWeightFrontPct: 50,
      lateralAccelG: 1,
    })

    expect(result.totalTransferN).toBeCloseTo(3268.883, 3)
    expect(result.frontTransferN).toBeCloseTo(result.rearTransferN, 3)
    expect(result.frontPerWheelN).toBeCloseTo(result.rearPerWheelN, 3)
  })
})
