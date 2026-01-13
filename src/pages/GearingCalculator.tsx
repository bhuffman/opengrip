import * as React from 'react'
import { useLocation } from 'react-router-dom'
import { CalculatorShell } from '@/components/calculators/CalculatorShell'
import { ShareControls } from '@/components/calculators/ShareControls'
import { CoreBar } from '@/components/calculators/CoreBar'
import { Card, CardHeader, CardTitle, CardValue } from '@/components/ui/card'
import { NumberField } from '@/components/ui/number-field'
import { Input } from '@/components/ui/input'
import { calcGearing } from '@/lib/physics/gearing'
import { formatNumber, formatSpeed } from '@/lib/format'
import { buildMeta } from '@/lib/site'
import { useCalculatorState } from '@/lib/state/useCalculatorState'
import type { UnitSystem } from '@/components/ui/unit-toggle'
import { kphToMph, mphToKph } from '@/lib/physics/units'

function parseRatios(value: string) {
  return value
    .split(',')
    .map((entry) => Number(entry.trim()))
    .filter((entry) => Number.isFinite(entry) && entry > 0)
}

function useShareUrl(search: string) {
  const location = useLocation()
  return React.useMemo(() => {
    if (typeof window === 'undefined') return `${location.pathname}${search}`
    return `${window.location.origin}${location.pathname}${search}`
  }, [location.pathname, search])
}

export function GearingCalculator() {
  const { core, calc, updateCore, updateCalc, search, getSearchForCalc } = useCalculatorState('gearing')
  const [unitSystem, setUnitSystem] = React.useState<UnitSystem>('metric')
  const [gearRatiosRaw, setGearRatiosRaw] = React.useState(calc.gearRatios.join(', '))

  React.useEffect(() => {
    setGearRatiosRaw(calc.gearRatios.join(', '))
  }, [calc.gearRatios])

  const output = calcGearing({
    redlineRpm: calc.redlineRpm,
    gearRatios: calc.gearRatios,
    finalDrive: calc.finalDrive,
    rollingRadiusMm: core.rollingRadiusMm,
    targetTopSpeedKph: calc.targetTopSpeedKph,
  })

  const shareUrl = useShareUrl(search)

  const payload = {
    calculatorId: 'gearing',
    schemaVersion: 1,
    core,
    calc,
    outputs: output,
    units: 'SI',
    gitHash: buildMeta.commit,
    buildTime: buildMeta.buildTime,
  }

  const speedUnit = unitSystem === 'imperial' ? 'mph' : 'km/h'
  const toSpeedDisplay = (valueKph: number) => (unitSystem === 'imperial' ? kphToMph(valueKph) : valueKph)
  const fromSpeedDisplay = (value: number) => (unitSystem === 'imperial' ? mphToKph(value) : value)

  return (
    <CalculatorShell
      title="Gearing Sanity Checker"
      description="Map redline speeds, shift drops, and final drive targets."
      calcId="gearing"
      getSearchForCalc={getSearchForCalc}
      containerClassName="max-w-7xl"
      share={<ShareControls url={shareUrl} payload={payload} />}
      coreBar={<CoreBar core={core} unitSystem={unitSystem} onUnitChange={setUnitSystem} onChange={updateCore} />}
      inputs={
        <div className="space-y-4">
          <NumberField
            label="Redline"
            value={calc.redlineRpm}
            onChange={(value) => updateCalc({ redlineRpm: value })}
            unit="rpm"
            min={5000}
            max={9000}
          />
          <label className="flex flex-col gap-2 text-sm text-muted">
            <span className="text-xs uppercase tracking-[0.2em]">Gear ratios</span>
            <Input
              value={gearRatiosRaw}
              onChange={(event) => {
                const value = event.target.value
                setGearRatiosRaw(value)
                const parsed = parseRatios(value)
                if (parsed.length) {
                  updateCalc({ gearRatios: parsed })
                }
              }}
            />
            <span className="text-xs text-muted/70">Comma-separated, highest to lowest.</span>
          </label>
          <NumberField
            label="Final drive"
            value={calc.finalDrive}
            onChange={(value) => updateCalc({ finalDrive: value })}
            min={2.5}
            max={5.5}
            step={0.05}
          />
          <NumberField
            label="Target top speed"
            value={toSpeedDisplay(calc.targetTopSpeedKph)}
            onChange={(value) => updateCalc({ targetTopSpeedKph: fromSpeedDisplay(value) })}
            unit={speedUnit}
            min={unitSystem === 'imperial' ? 75 : 120}
            max={unitSystem === 'imperial' ? 200 : 320}
            step={5}
          />
        </div>
      }
      outputs={
        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Speed per gear @ redline</CardTitle>
            </CardHeader>
            <CardValue>
              <div className="space-y-1 text-sm text-muted">
                {output.speedsKph.map((speed, index) => (
                  <div key={`speed-${index}`}>Gear {index + 1}: {formatSpeed(speed, unitSystem)}</div>
                ))}
              </div>
            </CardValue>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>RPM drops on shift</CardTitle>
            </CardHeader>
            <CardValue>
              <div className="space-y-1 text-sm text-muted">
                {output.rpmDrops.map((drop, index) => (
                  <div key={`drop-${index}`}>Shift {index + 1}-{index + 2}: {formatNumber(drop, 0)} rpm</div>
                ))}
              </div>
            </CardValue>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Final drive target range</CardTitle>
            </CardHeader>
            <CardValue>
              {formatNumber(output.recommendedFinalDrive.min, 2)} - {formatNumber(output.recommendedFinalDrive.max, 2)}
            </CardValue>
          </Card>
        </div>
      }
      assumptions={
        <ul className="list-disc space-y-2 pl-4">
          <li>Shift points at redline.</li>
          <li>No tire growth or slip.</li>
          <li>Target range uses +/- 10% around calculated final drive.</li>
        </ul>
      }
      equations={
        <div className="space-y-2 font-mono text-xs">
          <div>v = (RPM / 60) · (πd) / (g · f)</div>
          <div>RPM_after = RPM · (next_gear / current_gear)</div>
        </div>
      }
    />
  )
}
