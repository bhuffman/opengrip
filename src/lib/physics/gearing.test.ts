import { describe, expect, it } from 'vitest'
import { calcGearing } from '@/lib/physics/gearing'

describe('calcGearing', () => {
  it('computes increasing speeds across gears', () => {
    const output = calcGearing({
      redlineRpm: 7000,
      gearRatios: [3.5, 2.1, 1.4, 1.0],
      finalDrive: 4.1,
      rollingRadiusMm: 325,
      targetTopSpeedKph: 200,
    })

    expect(output.speedsKph.length).toBe(4)
    expect(output.speedsKph[1]).toBeGreaterThan(output.speedsKph[0])
    expect(output.speedsKph[2]).toBeGreaterThan(output.speedsKph[1])
    expect(output.speedsKph[3]).toBeGreaterThan(output.speedsKph[2])
    expect(output.rpmDrops.every((drop) => drop > 0)).toBe(true)
  })
})
