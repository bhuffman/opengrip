import * as React from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalculatorShell } from '@/components/calculators/CalculatorShell'
import { ShareControls } from '@/components/calculators/ShareControls'
import { Card, CardHeader, CardTitle, CardValue } from '@/components/ui/card'
import { NumberField } from '@/components/ui/number-field'
import { UnitToggle, type UnitSystem } from '@/components/ui/unit-toggle'
import { Input } from '@/components/ui/input'
import { calcGearing } from '@/lib/physics/gearing'
import { mmToIn, inToMm, kphToMph, mphToKph } from '@/lib/physics/units'
import { formatNumber, formatSpeed } from '@/lib/format'
import { buildMeta } from '@/lib/site'

function getNumber(params: URLSearchParams, key: string, fallback: number) {
  const raw = params.get(key)
  const value = raw ? Number(raw) : Number.NaN
  return Number.isFinite(value) ? value : fallback
}

function parseRatios(value: string) {
  return value
    .split(',')
    .map((entry) => Number(entry.trim()))
    .filter((entry) => Number.isFinite(entry) && entry > 0)
}

export function GearingCalculator() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [unitSystem, setUnitSystem] = React.useState<UnitSystem>('metric')

  const [redlineRpm, setRedlineRpm] = React.useState(() => getNumber(searchParams, 'redline', 7000))
  const [gearRatiosRaw, setGearRatiosRaw] = React.useState(
    () => searchParams.get('ratios') ?? '3.5, 2.1, 1.4, 1.0, 0.82'
  )
  const [finalDrive, setFinalDrive] = React.useState(() => getNumber(searchParams, 'fd', 4.1))
  const [tireDiameterMm, setTireDiameterMm] = React.useState(() => getNumber(searchParams, 'tire', 650))
  const [targetTopSpeedKph, setTargetTopSpeedKph] = React.useState(() => getNumber(searchParams, 'target', 220))

  const gearRatios = React.useMemo(() => parseRatios(gearRatiosRaw), [gearRatiosRaw])

  React.useEffect(() => {
    const params = new URLSearchParams()
    params.set('redline', redlineRpm.toString())
    params.set('ratios', gearRatiosRaw)
    params.set('fd', finalDrive.toString())
    params.set('tire', tireDiameterMm.toString())
    params.set('target', targetTopSpeedKph.toString())
    setSearchParams(params, { replace: true })
  }, [redlineRpm, gearRatiosRaw, finalDrive, tireDiameterMm, targetTopSpeedKph, setSearchParams])

  const output = calcGearing({
    redlineRpm,
    gearRatios,
    finalDrive,
    tireDiameterMm,
    targetTopSpeedKph,
  })

  const payload = {
    version: buildMeta.commit,
    buildTime: buildMeta.buildTime,
    inputs: {
      redlineRpm,
      gearRatios,
      finalDrive,
      tireDiameterMm,
      targetTopSpeedKph,
    },
    outputs: output,
  }

  const lengthUnit = unitSystem === 'imperial' ? 'in' : 'mm'
  const toLengthDisplay = (valueMm: number) => (unitSystem === 'imperial' ? mmToIn(valueMm) : valueMm)
  const fromLengthDisplay = (value: number) => (unitSystem === 'imperial' ? inToMm(value) : value)
  const speedUnit = unitSystem === 'imperial' ? 'mph' : 'km/h'
  const toSpeedDisplay = (valueKph: number) => (unitSystem === 'imperial' ? kphToMph(valueKph) : valueKph)
  const fromSpeedDisplay = (value: number) => (unitSystem === 'imperial' ? mphToKph(value) : value)

  return (
    <CalculatorShell
      title="Gearing Sanity Checker"
      description="Map redline speeds, shift drops, and final drive targets."
      share={<ShareControls query={searchParams.toString()} payload={payload} />}
      inputs={
        <div className="space-y-4">
          <UnitToggle value={unitSystem} onChange={setUnitSystem} />
          <NumberField label="Redline" value={redlineRpm} onChange={setRedlineRpm} unit="rpm" min={5000} max={9000} />
          <label className="flex flex-col gap-2 text-sm text-muted">
            <span className="text-xs uppercase tracking-[0.2em]">Gear ratios</span>
            <Input value={gearRatiosRaw} onChange={(event) => setGearRatiosRaw(event.target.value)} />
            <span className="text-xs text-muted/70">Comma-separated, highest to lowest.</span>
          </label>
          <NumberField label="Final drive" value={finalDrive} onChange={setFinalDrive} min={2.5} max={5.5} step={0.05} />
          <NumberField
            label="Tire diameter"
            value={toLengthDisplay(tireDiameterMm)}
            onChange={(value) => setTireDiameterMm(fromLengthDisplay(value))}
            unit={lengthUnit}
            min={unitSystem === 'imperial' ? 20 : 500}
            max={unitSystem === 'imperial' ? 28 : 720}
          />
          <NumberField
            label="Target top speed"
            value={toSpeedDisplay(targetTopSpeedKph)}
            onChange={(value) => setTargetTopSpeedKph(fromSpeedDisplay(value))}
            unit={speedUnit}
            min={120}
            max={320}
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
