import * as React from 'react'
import { useLocation } from 'react-router-dom'
import { CalculatorShell } from '@/components/calculators/CalculatorShell'
import { ShareControls } from '@/components/calculators/ShareControls'
import { CoreBar } from '@/components/calculators/CoreBar'
import { AccelEnvelopeChart } from '@/components/calculators/AccelEnvelopeChart'
import { Card, CardHeader, CardTitle, CardValue } from '@/components/ui/card'
import { NumberField } from '@/components/ui/number-field'
import { SliderField } from '@/components/ui/slider-field'
import { computeAccelEnvelope } from '@/lib/physics/power'
import { resolveMu } from '@/lib/physics/tires'
import { formatNumber, formatSpeed, formatTime } from '@/lib/format'
import { buildMeta } from '@/lib/site'
import { G, kphToMph, mphToKph } from '@/lib/physics/units'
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
  const { core, updateCore, search, getSearchForCalc } = useCalculatorState('accel-envelope')
  const [unitSystem, setUnitSystem] = React.useState<UnitSystem>('metric')
  const [cursorSpeedKph, setCursorSpeedKph] = React.useState(80)

  const mu = resolveMu(core)
  const output = computeAccelEnvelope({
    massKg: core.massKg,
    wheelbaseMm: core.wheelbaseMm,
    cgHeightMm: core.cgHeightMm,
    frontWeightDistPct: core.frontWeightDistPct,
    powerWhp: core.powerWhp,
    drivetrainLossPct: core.drivetrainLossPct,
    drivetrain: core.drivetrain,
    mu,
    aeroEnabled: core.aeroEnabled,
    dragAreaM2: core.dragAreaM2,
    airDensityKgM3: core.airDensityKgM3,
    rollingResistanceEnabled: core.rollingResistanceEnabled,
    rollingResistanceCoeff: core.rollingResistanceCoeff,
    speedMaxMps: 80,
    speedStepMps: 0.5,
  })

  const showNet = core.aeroEnabled || core.rollingResistanceEnabled
  const cursorSpeedMps = cursorSpeedKph / 3.6
  const cursorPoint =
    output.points.reduce((closest, point) => {
      if (!closest) return point
      return Math.abs(point.v_mps - cursorSpeedMps) < Math.abs(closest.v_mps - cursorSpeedMps) ? point : closest
    }, output.points[0] ?? null) ?? output.points[0]

  const shareUrl = useShareUrl(search)

  const payload = {
    calculatorId: 'accel-envelope',
    schemaVersion: 1,
    core,
    calc: {},
    outputs: output,
    units: 'SI',
    gitHash: buildMeta.commit,
    buildTime: buildMeta.buildTime,
  }

  const speedUnit = unitSystem === 'imperial' ? 'mph' : 'km/h'
  const toSpeedDisplay = (valueKph: number) => (unitSystem === 'imperial' ? kphToMph(valueKph) : valueKph)
  const fromSpeedDisplay = (value: number) => (unitSystem === 'imperial' ? mphToKph(value) : value)

  const regimeLabel =
    cursorPoint?.regime === 'TRAC' ? 'Traction-limited' : cursorPoint?.regime === 'POWER' ? 'Power-limited' : 'Drag-limited'
  const warningMessages = {
    invalid_weight_transfer_ratio: 'Model invalid: μ·h/L exceeds 1. Reduce μ or CG height.',
    terminal_speed_reached: 'Terminal speed reached within the modeled range.',
  }

  return (
    <CalculatorShell
      title="Accel Envelope"
      description="Understand where you are traction-limited versus power-limited across speed."
      calcId="accel-envelope"
      getSearchForCalc={getSearchForCalc}
      containerClassName="max-w-7xl"
      share={<ShareControls url={shareUrl} payload={payload} />}
      coreBar={<CoreBar core={core} unitSystem={unitSystem} onUnitChange={setUnitSystem} onChange={updateCore} />}
      inputs={
        <div className="space-y-4">
          <SliderField
            label="Speed cursor"
            value={toSpeedDisplay(cursorSpeedKph)}
            onChange={(value) => setCursorSpeedKph(fromSpeedDisplay(value))}
            unit={speedUnit}
            min={0}
            max={unitSystem === 'imperial' ? 180 : 290}
            step={1}
            help="Probe the regime and forces at a specific speed."
          />
          <label className="flex items-center gap-3 text-sm text-muted">
            <input
              type="checkbox"
              checked={core.aeroEnabled}
              onChange={(event) => updateCore({ aeroEnabled: event.target.checked })}
              className="h-4 w-4 accent-foreground"
            />
            Include aero drag
          </label>
          <NumberField
            label="Drag area"
            value={core.dragAreaM2}
            onChange={(value) => updateCore({ dragAreaM2: value })}
            unit="m^2"
            min={0.6}
            max={2.2}
            step={0.05}
          />
          <NumberField
            label="Air density"
            value={core.airDensityKgM3}
            onChange={(value) => updateCore({ airDensityKgM3: value })}
            unit="kg/m^3"
            min={0.9}
            max={1.35}
            step={0.01}
          />
          <label className="flex items-center gap-3 text-sm text-muted">
            <input
              type="checkbox"
              checked={core.rollingResistanceEnabled}
              onChange={(event) => updateCore({ rollingResistanceEnabled: event.target.checked })}
              className="h-4 w-4 accent-foreground"
            />
            Include rolling resistance
          </label>
          <NumberField
            label="Rolling resistance"
            value={core.rollingResistanceCoeff}
            onChange={(value) => updateCore({ rollingResistanceCoeff: value })}
            unit="Crr"
            min={0.005}
            max={0.03}
            step={0.001}
          />
        </div>
      }
      outputs={
        <div className="space-y-4">
          {output.warnings.length ? (
            <Card className="border-accent-2/60">
              <CardHeader>
                <CardTitle>Warnings</CardTitle>
              </CardHeader>
              <ul className="list-disc space-y-1 pl-4 text-sm text-muted">
                {output.warnings.map((warning) => (
                  <li key={warning}>{warningMessages[warning as keyof typeof warningMessages] ?? warning}</li>
                ))}
              </ul>
            </Card>
          ) : null}
          <Card>
            <CardHeader>
              <CardTitle>Envelope view</CardTitle>
            </CardHeader>
            <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-center">
              <AccelEnvelopeChart
                points={output.points}
                vCross_mps={output.vCross_mps}
                cursorSpeedMps={cursorSpeedMps}
                unitSystem={unitSystem}
                showNet={showNet}
              />
              <div className="space-y-3 text-sm text-muted">
                <div className="text-xs uppercase tracking-[0.2em]">Regime @ {formatSpeed(cursorSpeedKph, unitSystem)}</div>
                <div className="text-2xl font-semibold text-foreground">{regimeLabel}</div>
                <div>Traction limit: {formatNumber((cursorPoint?.a_trac_mps2 ?? 0) / G, 2)} g</div>
                <div>Power limit: {formatNumber((cursorPoint?.a_power_mps2 ?? 0) / G, 2)} g</div>
                <div>Net accel: {formatNumber((cursorPoint?.a_net_mps2 ?? 0) / G, 2)} g</div>
                <div className="text-xs text-muted/70">
                  {showNet ? 'Net curve includes resistances.' : 'Net curve hidden; enable resistances to see it.'}
                </div>
              </div>
            </div>
          </Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Traction ↔ power crossover</CardTitle>
              </CardHeader>
              <CardValue>{formatSpeed(output.vCross_mps * 3.6, unitSystem)}</CardValue>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Terminal speed (model)</CardTitle>
              </CardHeader>
              <CardValue>
                {output.terminalSpeed_mps
                  ? formatSpeed(output.terminalSpeed_mps * 3.6, unitSystem)
                  : '—'}
              </CardValue>
            </Card>
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Envelope estimate (no shifting model)</CardTitle>
              </CardHeader>
              <CardValue>
                0-60: {formatTime(output.accelTimes.zeroToSixty)} • 40-100:{' '}
                {formatTime(output.accelTimes.fortyToHundred)} • 60-120:{' '}
                {formatTime(output.accelTimes.sixtyToOneTwenty)}
              </CardValue>
            </Card>
          </div>
        </div>
      }
      assumptions={
        <ul className="list-disc space-y-2 pl-4">
          <li>Quasi-static, no tire load sensitivity or slip curve.</li>
          <li>No gearing or shift model; use the gearing calculator for ratio effects.</li>
          <li>AWD model assumes idealized torque split.</li>
          <li>Optional aero and rolling resistance use constant coefficients.</li>
        </ul>
      }
      equations={
        <div className="space-y-2 font-mono text-xs">
          <div>a_trac = μ · g · (1 − fF) / (1 − μh/L)</div>
          <div>a_power = P_wheel / (m · v)</div>
          <div>a_net = min(a_trac, a_power) − a_drag − a_roll</div>
          <div>v_cross = P_wheel / (m · a_trac)</div>
        </div>
      }
    />
  )
}
