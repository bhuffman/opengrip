import { describe, expect, it } from 'vitest'
import { computeCgLoadTransfer } from '@/lib/physics/cg'
import { CORE_DEFAULTS, CG_DEFAULTS } from '@/lib/state/defaults'

const core = { ...CORE_DEFAULTS }

describe('computeCgLoadTransfer', () => {
  it('preserves axle and total load sums', () => {
    const output = computeCgLoadTransfer(core, CG_DEFAULTS)

    expect(output.Fz_FL_N + output.Fz_FR_N).toBeCloseTo(output.frontAxleLoadN, 3)
    expect(output.Fz_RL_N + output.Fz_RR_N).toBeCloseTo(output.rearAxleLoadN, 3)
    expect(output.Fz_FL_N + output.Fz_FR_N + output.Fz_RL_N + output.Fz_RR_N).toBeCloseTo(output.weightN, 3)
  })

  it('scales transfer linearly with latG', () => {
    const low = computeCgLoadTransfer(core, { ...CG_DEFAULTS, latG: 1 })
    const high = computeCgLoadTransfer(core, { ...CG_DEFAULTS, latG: 1.5 })

    expect(high.totalTransferN / low.totalTransferN).toBeCloseTo(1.5, 2)
  })

  it('scales transfer linearly with cg height', () => {
    const low = computeCgLoadTransfer({ ...core, cgHeightMm: 400 }, CG_DEFAULTS)
    const high = computeCgLoadTransfer({ ...core, cgHeightMm: 500 }, CG_DEFAULTS)

    expect(high.totalTransferN / low.totalTransferN).toBeCloseTo(1.25, 2)
  })

  it('reduces front transfer with wider front track', () => {
    const narrow = computeCgLoadTransfer({ ...core, trackFrontMm: 1500 }, CG_DEFAULTS)
    const wide = computeCgLoadTransfer({ ...core, trackFrontMm: 1700 }, CG_DEFAULTS)

    expect(wide.frontTransferN).toBeLessThan(narrow.frontTransferN)
  })

  it('adds front load under braking and rear load under accel', () => {
    const braking = computeCgLoadTransfer(core, { ...CG_DEFAULTS, longG: -0.5 })
    const accel = computeCgLoadTransfer(core, { ...CG_DEFAULTS, longG: 0.5 })

    expect(braking.frontAxleLoadN).toBeGreaterThan(braking.frontAxleStaticN)
    expect(braking.rearAxleLoadN).toBeLessThan(braking.rearAxleStaticN)
    expect(accel.frontAxleLoadN).toBeLessThan(accel.frontAxleStaticN)
    expect(accel.rearAxleLoadN).toBeGreaterThan(accel.rearAxleStaticN)
  })
})
