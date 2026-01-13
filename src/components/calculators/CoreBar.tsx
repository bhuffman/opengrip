import { SliderField } from '@/components/ui/slider-field'
import { ToggleGroup } from '@/components/ui/toggle-group'
import { NumberField } from '@/components/ui/number-field'
import { UnitToggle, type UnitSystem } from '@/components/ui/unit-toggle'
import type { CoreStateV1 } from '@/lib/state/types'
import { hpToKW, kWToHp, inToMm, kgToLb, lbToKg, mmToIn } from '@/lib/physics/units'
import { getMuPresetValue } from '@/lib/physics/tires'

export type CoreBarProps = {
  core: CoreStateV1
  unitSystem: UnitSystem
  onUnitChange: (next: UnitSystem) => void
  onChange: (patch: Partial<CoreStateV1>) => void
}

export function CoreBar({ core, unitSystem, onUnitChange, onChange }: CoreBarProps) {
  const lengthUnit = unitSystem === 'imperial' ? 'in' : 'mm'
  const massUnit = unitSystem === 'imperial' ? 'lb' : 'kg'
  const powerUnit = unitSystem === 'imperial' ? 'whp' : 'kW'
  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
  const roundToStep = (value: number, step: number) => Math.round(value / step) * step

  const toLengthDisplay = (valueMm: number) => (unitSystem === 'imperial' ? mmToIn(valueMm) : valueMm)
  const fromLengthDisplay = (value: number) => (unitSystem === 'imperial' ? inToMm(value) : value)
  const toMassDisplay = (valueKg: number) => (unitSystem === 'imperial' ? kgToLb(valueKg) : valueKg)
  const fromMassDisplay = (value: number) => (unitSystem === 'imperial' ? lbToKg(value) : value)
  const toPowerDisplay = (valueWhp: number) => (unitSystem === 'imperial' ? valueWhp : hpToKW(valueWhp))
  const fromPowerDisplay = (value: number) => (unitSystem === 'imperial' ? value : kWToHp(value))

  const massRange = { min: 500, max: 2000, step: 10 }
  const wheelbaseRange = { min: 2000, max: 3500, step: 5 }
  const trackRange = { min: 1200, max: 2000, step: 5 }
  const cgHeightRange = { min: 250, max: 750, step: 5 }
  const rollingRadiusRange = { min: 250, max: 380, step: 2 }
  const powerRange = { min: 120, max: 800, step: 5 }
  const lossRange = { min: 5, max: 30, step: 0.5 }

  const massMin = unitSystem === 'imperial' ? kgToLb(massRange.min) : massRange.min
  const massMax = unitSystem === 'imperial' ? kgToLb(massRange.max) : massRange.max
  const massStep = unitSystem === 'imperial' ? 1 : massRange.step

  const wheelbaseMin = unitSystem === 'imperial' ? mmToIn(wheelbaseRange.min) : wheelbaseRange.min
  const wheelbaseMax = unitSystem === 'imperial' ? mmToIn(wheelbaseRange.max) : wheelbaseRange.max
  const wheelbaseStep = unitSystem === 'imperial' ? 0.1 : wheelbaseRange.step

  const trackMin = unitSystem === 'imperial' ? mmToIn(trackRange.min) : trackRange.min
  const trackMax = unitSystem === 'imperial' ? mmToIn(trackRange.max) : trackRange.max
  const trackStep = unitSystem === 'imperial' ? 0.1 : trackRange.step

  const cgMin = unitSystem === 'imperial' ? mmToIn(cgHeightRange.min) : cgHeightRange.min
  const cgMax = unitSystem === 'imperial' ? mmToIn(cgHeightRange.max) : cgHeightRange.max
  const cgStep = unitSystem === 'imperial' ? 0.1 : cgHeightRange.step

  const rollingRadiusMin = unitSystem === 'imperial' ? mmToIn(rollingRadiusRange.min) : rollingRadiusRange.min
  const rollingRadiusMax = unitSystem === 'imperial' ? mmToIn(rollingRadiusRange.max) : rollingRadiusRange.max
  const rollingRadiusStep = unitSystem === 'imperial' ? 0.1 : rollingRadiusRange.step

  const powerMin = unitSystem === 'imperial' ? powerRange.min : hpToKW(powerRange.min)
  const powerMax = unitSystem === 'imperial' ? powerRange.max : hpToKW(powerRange.max)
  const powerStep = unitSystem === 'imperial' ? powerRange.step : 1
  const lossStep = unitSystem === 'imperial' ? lossRange.step : lossRange.step
  const muOverrideEnabled = core.muOverride !== null

  return (
    <details className="rounded-xl border border-border/70 bg-panel/70 p-4" open>
      <summary className="cursor-pointer list-none text-xs font-semibold uppercase tracking-[0.2em] text-muted">
        Common core
      </summary>
      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="text-xs uppercase tracking-[0.2em] text-muted">Units</div>
        <UnitToggle value={unitSystem} onChange={onUnitChange} />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <SliderField
          label="Mass"
          value={roundToStep(toMassDisplay(core.massKg), massStep)}
          onChange={(value) => onChange({ massKg: fromMassDisplay(value) })}
          unit={massUnit}
          min={massMin}
          max={massMax}
          step={massStep}
        />
        <SliderField
          label="Wheelbase"
          value={roundToStep(toLengthDisplay(core.wheelbaseMm), wheelbaseStep)}
          onChange={(value) => onChange({ wheelbaseMm: fromLengthDisplay(value) })}
          unit={lengthUnit}
          min={wheelbaseMin}
          max={wheelbaseMax}
          step={wheelbaseStep}
        />
        <SliderField
          label="Front track"
          value={roundToStep(toLengthDisplay(core.trackFrontMm), trackStep)}
          onChange={(value) => onChange({ trackFrontMm: fromLengthDisplay(value) })}
          unit={lengthUnit}
          min={trackMin}
          max={trackMax}
          step={trackStep}
        />
        <SliderField
          label="Rear track"
          value={roundToStep(toLengthDisplay(core.trackRearMm), trackStep)}
          onChange={(value) => onChange({ trackRearMm: fromLengthDisplay(value) })}
          unit={lengthUnit}
          min={trackMin}
          max={trackMax}
          step={trackStep}
        />
        <SliderField
          label="CG height"
          value={roundToStep(toLengthDisplay(core.cgHeightMm), cgStep)}
          onChange={(value) => onChange({ cgHeightMm: fromLengthDisplay(value) })}
          unit={lengthUnit}
          min={cgMin}
          max={cgMax}
          step={cgStep}
        />
        <SliderField
          label="Front weight"
          value={core.frontWeightDistPct}
          onChange={(value) => onChange({ frontWeightDistPct: clamp(value, 35, 65) })}
          unit="%"
          min={35}
          max={65}
          step={0.1}
        />
        <SliderField
          label="Rolling radius"
          value={roundToStep(toLengthDisplay(core.rollingRadiusMm), rollingRadiusStep)}
          onChange={(value) => onChange({ rollingRadiusMm: fromLengthDisplay(value) })}
          unit={lengthUnit}
          min={rollingRadiusMin}
          max={rollingRadiusMax}
          step={rollingRadiusStep}
        />
        <SliderField
          label="Power (crank)"
          value={roundToStep(toPowerDisplay(core.powerWhp), powerStep)}
          onChange={(value) => onChange({ powerWhp: fromPowerDisplay(value) })}
          unit={powerUnit}
          min={powerMin}
          max={powerMax}
          step={powerStep}
        />
        <SliderField
          label="Drivetrain loss"
          value={core.drivetrainLossPct}
          onChange={(value) => onChange({ drivetrainLossPct: clamp(value, lossRange.min, lossRange.max) })}
          unit="%"
          min={lossRange.min}
          max={lossRange.max}
          step={lossStep}
        />
        <label className="flex flex-col gap-2 text-sm text-muted">
          <span className="text-xs uppercase tracking-[0.2em]">Tire compound</span>
          <ToggleGroup
            value={core.muPreset}
            onChange={(value) => onChange({ muPreset: value })}
            options={[
              { value: 'endurance', label: 'Endurance 200TW' },
              { value: 'aggressive', label: 'Aggressive 200TW' },
              { value: 'slick', label: 'Slick' },
            ]}
          />
        </label>
        <div className="flex flex-col gap-3 text-sm text-muted">
          <label className="flex items-center justify-between text-xs uppercase tracking-[0.2em]">
            Mu override
            <input
              type="checkbox"
              checked={muOverrideEnabled}
              onChange={(event) =>
                onChange({
                  muOverride: event.target.checked ? getMuPresetValue(core.muPreset) : null,
                })
              }
              className="h-4 w-4 accent-foreground"
            />
          </label>
          {muOverrideEnabled ? (
            <NumberField
              label="Explicit mu"
              value={core.muOverride ?? getMuPresetValue(core.muPreset)}
              onChange={(value) => onChange({ muOverride: value })}
              min={0.6}
              max={2.5}
              step={0.01}
            />
          ) : (
            <div className="text-xs text-muted/70">Using preset mu = {getMuPresetValue(core.muPreset).toFixed(2)}</div>
          )}
        </div>
        <label className="flex flex-col gap-2 text-sm text-muted">
          <span className="text-xs uppercase tracking-[0.2em]">Drivetrain</span>
          <ToggleGroup
            value={core.drivetrain}
            onChange={(value) => onChange({ drivetrain: value })}
            options={[
              { value: 'RWD', label: 'RWD' },
              { value: 'FWD', label: 'FWD' },
              { value: 'AWD', label: 'AWD' },
            ]}
          />
        </label>
      </div>
    </details>
  )
}
