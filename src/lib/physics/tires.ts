import type { CoreStateV1, MuPreset } from '@/lib/state/types'

const MU_PRESET_VALUES: Record<MuPreset, number> = {
  endurance: 1.1,
  aggressive: 1.3,
  slick: 1.6,
}

export function resolveMu(core: CoreStateV1) {
  if (core.muOverride !== null && Number.isFinite(core.muOverride) && core.muOverride > 0) {
    return core.muOverride
  }
  return MU_PRESET_VALUES[core.muPreset]
}

export function getMuPresetValue(preset: MuPreset) {
  return MU_PRESET_VALUES[preset]
}
