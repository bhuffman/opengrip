import { describe, expect, it } from 'vitest'
import { calcPowerWeight } from '@/lib/physics/power'

const input = {
  massKg: 1000,
  powerKw: 100,
  tireRadiusMm: 300,
  drivenWheels: 'RWD' as const,
  mu: 1,
  drivetrainLossPct: 10,
  aeroEnabled: false,
  aeroCdA: 0.6,
  airDensity: 1.225,
}

describe('calcPowerWeight', () => {
  it('computes traction and switch speed', () => {
    const output = calcPowerWeight(input)
    const expectedPower = 100000 * 0.9
    const expectedTraction = 1000 * 9.80665 * 0.55
    const expectedSwitch = expectedPower / expectedTraction

    expect(output.powerAtWheelsW).toBeCloseTo(expectedPower, 3)
    expect(output.tractionForceN).toBeCloseTo(expectedTraction, 3)
    expect(output.switchSpeedMs).toBeCloseTo(expectedSwitch, 3)
  })

  it('returns positive acceleration times', () => {
    const output = calcPowerWeight(input)
    expect(output.accelTimes.zeroToSixty).toBeGreaterThan(0)
    expect(output.accelTimes.fortyToHundred).toBeGreaterThan(0)
    expect(output.accelTimes.sixtyToOneTwenty).toBeGreaterThan(0)
  })
})
