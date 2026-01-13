import * as React from 'react'
import { useLocation } from 'react-router-dom'
import { CalculatorShell } from '@/components/calculators/CalculatorShell'
import { ShareControls } from '@/components/calculators/ShareControls'
import { CoreBar } from '@/components/calculators/CoreBar'
import { Card, CardHeader, CardTitle, CardValue } from '@/components/ui/card'
import { NumberField } from '@/components/ui/number-field'
import { calcPowerWeight } from '@/lib/physics/power'
import { formatForce, formatSpeed, formatTime, formatTorque } from '@/lib/format'
import { buildMeta } from '@/lib/site'
import { hpToKW } from '@/lib/physics/units'
import { useCalculatorState } from '@/lib/state/useCalculatorState'
import type { UnitSystem } from '@/components/ui/unit-toggle'

function useShareUrl(search: string) {
  const location = useLocation()
  return React.useMemo(() => {
    if (typeof window === 'undefined') return `${location.pathname}${search}`
    return `${window.location.origin}${location.pathname}${search}`
  }, [location.pathname, search])
}

export function PowerWeightCalculator() {
  const { core, calc, updateCore, updateCalc, search, getSearchForCalc } = useCalculatorState('accel-envelope')
  const [unitSystem, setUnitSystem] = React.useState<UnitSystem>('metric')

  const output = calcPowerWeight({
    massKg: core.massKg,
    powerKw: hpToKW(core.powerWhp),
    tireRadiusMm: core.tireDiameterMm / 2,
    drivenWheels: core.drivetrain,
    mu: core.mu,
    drivetrainLossPct: calc.drivetrainLossPct,
    aeroEnabled: calc.aeroEnabled,
    aeroCdA: calc.aeroCdA,
    airDensity: 1.225,
  })

  const shareUrl = useShareUrl(search)

  const payload = {
    calculatorId: 'accel-envelope',
    schemaVersion: 1,
    core,
    calc,
    outputs: output,
    units: 'SI',
    gitHash: buildMeta.commit,
    buildTime: buildMeta.buildTime,
  }

  return (
    <CalculatorShell
      title="Accel Envelope"
      description="Contrast traction- vs power-limited acceleration using shared core assumptions."
      calcId="accel-envelope"
      getSearchForCalc={getSearchForCalc}
      share={<ShareControls url={shareUrl} payload={payload} />}
      coreBar={<CoreBar core={core} unitSystem={unitSystem} onUnitChange={setUnitSystem} onChange={updateCore} />}
      inputs={
        <div className="space-y-4">
          <NumberField
            label="Drivetrain loss"
            value={calc.drivetrainLossPct}
            onChange={(value) => updateCalc({ drivetrainLossPct: value })}
            unit="%"
            min={5}
            max={25}
            step={1}
          />
          <label className="flex items-center gap-3 text-sm text-muted">
            <input
              type="checkbox"
              checked={calc.aeroEnabled}
              onChange={(event) => updateCalc({ aeroEnabled: event.target.checked })}
              className="h-4 w-4 accent-foreground"
            />
            Include simple aero drag
          </label>
          <NumberField
            label="CdA"
            value={calc.aeroCdA}
            onChange={(value) => updateCalc({ aeroCdA: value })}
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
              0-60: {formatTime(output.accelTimes.zeroToSixty)} • 40-100:{' '}
              {formatTime(output.accelTimes.fortyToHundred)} • 60-120:{' '}
              {formatTime(output.accelTimes.sixtyToOneTwenty)}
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
