import * as React from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalculatorShell } from '@/components/calculators/CalculatorShell'
import { ShareControls } from '@/components/calculators/ShareControls'
import { Card, CardHeader, CardTitle, CardValue } from '@/components/ui/card'
import { SliderField } from '@/components/ui/slider-field'
import { NumberField } from '@/components/ui/number-field'
import { UnitToggle, type UnitSystem } from '@/components/ui/unit-toggle'
import { Select } from '@/components/ui/select'
import { calcPowerWeight, type DriveType } from '@/lib/physics/power'
import { mmToIn, inToMm, kgToLb, lbToKg, kWToHp, hpToKW } from '@/lib/physics/units'
import { formatForce, formatSpeed, formatTime, formatTorque } from '@/lib/format'
import { buildMeta } from '@/lib/site'

function getNumber(params: URLSearchParams, key: string, fallback: number) {
  const raw = params.get(key)
  const value = raw ? Number(raw) : Number.NaN
  return Number.isFinite(value) ? value : fallback
}

export function PowerWeightCalculator() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [unitSystem, setUnitSystem] = React.useState<UnitSystem>('metric')

  const [massKg, setMassKg] = React.useState(() => getNumber(searchParams, 'm', 1200))
  const [powerKw, setPowerKw] = React.useState(() => getNumber(searchParams, 'p', 220))
  const [tireRadiusMm, setTireRadiusMm] = React.useState(() => getNumber(searchParams, 'r', 320))
  const [drivenWheels, setDrivenWheels] = React.useState<DriveType>(
    (searchParams.get('dw') as DriveType) ?? 'RWD'
  )
  const [mu, setMu] = React.useState(() => getNumber(searchParams, 'mu', 1.2))
  const [drivetrainLossPct, setDrivetrainLossPct] = React.useState(() => getNumber(searchParams, 'loss', 12))
  const [aeroEnabled, setAeroEnabled] = React.useState(() => searchParams.get('aero') === '1')
  const [aeroCdA, setAeroCdA] = React.useState(() => getNumber(searchParams, 'cda', 0.6))

  React.useEffect(() => {
    const params = new URLSearchParams()
    params.set('m', massKg.toString())
    params.set('p', powerKw.toString())
    params.set('r', tireRadiusMm.toString())
    params.set('dw', drivenWheels)
    params.set('mu', mu.toString())
    params.set('loss', drivetrainLossPct.toString())
    params.set('aero', aeroEnabled ? '1' : '0')
    params.set('cda', aeroCdA.toString())
    setSearchParams(params, { replace: true })
  }, [massKg, powerKw, tireRadiusMm, drivenWheels, mu, drivetrainLossPct, aeroEnabled, aeroCdA, setSearchParams])

  const output = calcPowerWeight({
    massKg,
    powerKw,
    tireRadiusMm,
    drivenWheels,
    mu,
    drivetrainLossPct,
    aeroEnabled,
    aeroCdA,
    airDensity: 1.225,
  })

  const payload = {
    version: buildMeta.commit,
    buildTime: buildMeta.buildTime,
    inputs: {
      massKg,
      powerKw,
      tireRadiusMm,
      drivenWheels,
      mu,
      drivetrainLossPct,
      aeroEnabled,
      aeroCdA,
    },
    outputs: output,
  }

  const lengthUnit = unitSystem === 'imperial' ? 'in' : 'mm'
  const massUnit = unitSystem === 'imperial' ? 'lb' : 'kg'
  const powerUnit = unitSystem === 'imperial' ? 'hp' : 'kW'

  const toLengthDisplay = (valueMm: number) => (unitSystem === 'imperial' ? mmToIn(valueMm) : valueMm)
  const fromLengthDisplay = (value: number) => (unitSystem === 'imperial' ? inToMm(value) : value)
  const toMassDisplay = (valueKg: number) => (unitSystem === 'imperial' ? kgToLb(valueKg) : valueKg)
  const fromMassDisplay = (value: number) => (unitSystem === 'imperial' ? lbToKg(value) : value)
  const toPowerDisplay = (valueKw: number) => (unitSystem === 'imperial' ? kWToHp(valueKw) : valueKw)
  const fromPowerDisplay = (value: number) => (unitSystem === 'imperial' ? hpToKW(value) : value)

  return (
    <CalculatorShell
      title="Power-to-Weight & Accel Envelope"
      description="Estimate traction- vs power-limited acceleration and time bands."
      share={<ShareControls query={searchParams.toString()} payload={payload} />}
      inputs={
        <div className="space-y-4">
          <UnitToggle value={unitSystem} onChange={setUnitSystem} />
          <SliderField
            label="Mass"
            value={toMassDisplay(massKg)}
            onChange={(value) => setMassKg(fromMassDisplay(value))}
            unit={massUnit}
            min={unitSystem === 'imperial' ? 1800 : 800}
            max={unitSystem === 'imperial' ? 4000 : 2000}
          />
          <SliderField
            label="Power"
            value={toPowerDisplay(powerKw)}
            onChange={(value) => setPowerKw(fromPowerDisplay(value))}
            unit={powerUnit}
            min={unitSystem === 'imperial' ? 150 : 120}
            max={unitSystem === 'imperial' ? 800 : 600}
          />
          <SliderField
            label="Tire radius"
            value={toLengthDisplay(tireRadiusMm)}
            onChange={(value) => setTireRadiusMm(fromLengthDisplay(value))}
            unit={lengthUnit}
            min={unitSystem === 'imperial' ? 10 : 250}
            max={unitSystem === 'imperial' ? 16 : 420}
          />
          <label className="flex flex-col gap-2 text-sm text-muted">
            <span className="text-xs uppercase tracking-[0.2em]">Driven wheels</span>
            <Select value={drivenWheels} onChange={(event) => setDrivenWheels(event.target.value as DriveType)}>
              <option value="RWD">RWD</option>
              <option value="FWD">FWD</option>
              <option value="AWD">AWD</option>
            </Select>
          </label>
          <NumberField label="Mu estimate" value={mu} onChange={setMu} unit="μ" min={0.8} max={1.6} step={0.05} />
          <NumberField
            label="Drivetrain loss"
            value={drivetrainLossPct}
            onChange={setDrivetrainLossPct}
            unit="%"
            min={5}
            max={25}
            step={1}
          />
          <label className="flex items-center gap-3 text-sm text-muted">
            <input
              type="checkbox"
              checked={aeroEnabled}
              onChange={(event) => setAeroEnabled(event.target.checked)}
              className="h-4 w-4 accent-foreground"
            />
            Include simple aero drag
          </label>
          <NumberField
            label="CdA"
            value={aeroCdA}
            onChange={setAeroCdA}
            unit="m^2"
            min={0.4}
            max={0.9}
            step={0.05}
          />
        </div>
      }
      outputs={
        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Traction-limited force</CardTitle>
            </CardHeader>
            <CardValue>{formatForce(output.tractionForceN, unitSystem)}</CardValue>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Wheel torque at limit</CardTitle>
            </CardHeader>
            <CardValue>{formatTorque(output.wheelTorqueTractionNm, unitSystem)}</CardValue>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Traction ↔ power crossover</CardTitle>
            </CardHeader>
            <CardValue>{formatSpeed(output.switchSpeedMs * 3.6, unitSystem)}</CardValue>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Accel estimates</CardTitle>
            </CardHeader>
            <CardValue>
              0-60: {formatTime(output.accelTimes.zeroToSixty)} • 40-100: {formatTime(
                output.accelTimes.fortyToHundred
              )} • 60-120: {formatTime(output.accelTimes.sixtyToOneTwenty)}
            </CardValue>
          </Card>
        </div>
      }
      assumptions={
        <ul className="list-disc space-y-2 pl-4">
          <li>Driven axle load fractions: RWD 55%, FWD 60%, AWD 100%.</li>
          <li>Power is constant at the wheels after drivetrain loss.</li>
          <li>Simple aero drag (optional) uses constant CdA and air density.</li>
          <li>No shift time or traction curve modeling.</li>
        </ul>
      }
      equations={
        <div className="space-y-2 font-mono text-xs">
          <div>F_trac = μ · W_drive</div>
          <div>F_power = P / v</div>
          <div>v_switch = P / F_trac</div>
          <div>Torque = F_trac · r_tire</div>
        </div>
      }
    />
  )
}
