import * as React from 'react'
import { useLocation } from 'react-router-dom'
import { CalculatorShell } from '@/components/calculators/CalculatorShell'
import { ShareControls } from '@/components/calculators/ShareControls'
import { CoreBar } from '@/components/calculators/CoreBar'
import { RadarChart } from '@/components/calculators/RadarChart'
import { Card, CardHeader, CardTitle, CardValue } from '@/components/ui/card'
import { SliderField } from '@/components/ui/slider-field'
import { useCalculatorState } from '@/lib/state/useCalculatorState'
import type { UnitSystem } from '@/components/ui/unit-toggle'
import { computeCgLoadTransfer } from '@/lib/physics/cg'
import { G, hpToKW, kgToN, kphToMph, mphToKph } from '@/lib/physics/units'
import { formatForce, formatNumber, formatSpeed } from '@/lib/format'
import { buildMeta } from '@/lib/site'
import type { CoreStateV1 } from '@/lib/state/types'
import { resolveMu } from '@/lib/physics/tires'

function useShareUrl(search: string) {
  const location = useLocation()
  return React.useMemo(() => {
    if (typeof window === 'undefined') return `${location.pathname}${search}`
    return `${window.location.origin}${location.pathname}${search}`
  }, [location.pathname, search])
}

function WheelLoadBars({
  loads,
  unitSystem,
}: {
  loads: { label: string; value: number }[]
  unitSystem: UnitSystem
}) {
  const maxLoad = Math.max(...loads.map((load) => Math.abs(load.value)), 1)

  return (
    <div className="space-y-3">
      {loads.map((load) => {
        const height = Math.max(load.value, 0) / maxLoad
        return (
          <div key={load.label} className="flex items-center gap-3">
            <div className="w-20 text-xs uppercase tracking-[0.2em] text-muted">{load.label}</div>
            <div className="h-3 flex-1 rounded-full bg-border/70">
              <div className="h-3 rounded-full bg-foreground/80" style={{ width: `${Math.min(height * 100, 100)}%` }} />
            </div>
            <div className="w-28 text-right text-sm text-muted">{formatForce(load.value, unitSystem)}</div>
          </div>
        )
      })}
    </div>
  )
}

function VehicleDiagram({ core, wheelLoads }: { core: CoreStateV1; wheelLoads: { FL: number; FR: number; RL: number; RR: number } }) {
  const width = 400
  const height = 240
  const padding = 40

  const wheelbase = core.wheelbaseMm
  const maxTrack = Math.max(core.trackFrontMm, core.trackRearMm)
  const scale = Math.min((width - padding * 2) / wheelbase, (height - padding * 2) / maxTrack)

  const frontX = padding
  const rearX = padding + wheelbase * scale
  const centerY = height / 2
  const frontHalf = (core.trackFrontMm * scale) / 2
  const rearHalf = (core.trackRearMm * scale) / 2
  const wheelWidth = 24
  const wheelHeight = 12

  const cgX = frontX + wheelbase * (1 - core.frontWeightDistPct / 100) * scale

  const loads = [
    { key: 'FL', value: wheelLoads.FL, x: frontX, y: centerY - frontHalf },
    { key: 'FR', value: wheelLoads.FR, x: frontX, y: centerY + frontHalf },
    { key: 'RL', value: wheelLoads.RL, x: rearX, y: centerY - rearHalf },
    { key: 'RR', value: wheelLoads.RR, x: rearX, y: centerY + rearHalf },
  ]

  const frontStatic = kgToN(core.massKg) * (core.frontWeightDistPct / 100) / 2
  const rearStatic = kgToN(core.massKg) * (1 - core.frontWeightDistPct / 100) / 2

  const getWheelColor = (load: number, staticLoad: number) => {
    const maxRatio = 2
    const ratio = Math.min(Math.max(load / Math.max(staticLoad, 1), 0), maxRatio)
    const hue = (ratio / maxRatio) * 120
    return `hsl(${hue}, 70%, 50%)`
  }

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-xl">
      <rect
        x={frontX}
        y={centerY - maxTrack * scale * 0.3}
        width={rearX - frontX}
        height={maxTrack * scale * 0.6}
        rx={18}
        fill="rgb(var(--panel))"
        stroke="rgb(var(--border))"
        strokeWidth={1.5}
      />
      {loads.map((load) => {
        const staticLoad = load.key.startsWith('F') ? frontStatic : rearStatic
        const fill = getWheelColor(load.value, staticLoad)
        return (
          <rect
            key={load.key}
            x={load.x - wheelWidth / 2}
            y={load.y - wheelHeight / 2}
            width={wheelWidth}
            height={wheelHeight}
            rx={4}
            fill={fill}
          />
        )
      })}
      <circle cx={cgX} cy={centerY} r={6} fill="rgb(var(--foreground))" />
      <text x={cgX + 10} y={centerY - 10} fontSize={10} fill="rgb(var(--muted))">
        CG
      </text>
    </svg>
  )
}

function EnvelopeChart({
  latG,
  longG,
  mu,
  powerLimitG,
}: {
  latG: number
  longG: number
  mu: number
  powerLimitG: number
}) {
  const size = 260
  const padding = 24
  const radius = size / 2 - padding
  const maxG = Math.max(mu, Math.abs(longG), Math.abs(latG), powerLimitG, 0.6) * 1.1

  const toX = (gValue: number) => size / 2 + (gValue / maxG) * radius
  const toY = (gValue: number) => size / 2 - (gValue / maxG) * radius

  const powerX = toX(Math.min(powerLimitG, maxG))

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-sm">
      <circle cx={size / 2} cy={size / 2} r={(mu / maxG) * radius} fill="none" stroke="rgb(var(--accent))" strokeWidth={2} />
      <line x1={size / 2 - radius} y1={size / 2} x2={size / 2 + radius} y2={size / 2} stroke="rgb(var(--border))" />
      <line x1={size / 2} y1={size / 2 - radius} x2={size / 2} y2={size / 2 + radius} stroke="rgb(var(--border))" />
      <line x1={powerX} y1={size / 2 - radius} x2={powerX} y2={size / 2 + radius} stroke="rgb(var(--accent-2))" strokeDasharray="6 4" />
      <circle cx={toX(longG)} cy={toY(latG)} r={5} fill="rgb(var(--foreground))" />
      <text x={powerX + 4} y={size / 2 - radius + 12} fontSize={10} fill="rgb(var(--accent-2))">
        Power cap
      </text>
    </svg>
  )
}

function WheelLoadRadar({
  core,
  latG,
  longG,
  speedKph,
}: {
  core: CoreStateV1
  latG: number
  longG: number
  speedKph: number
}) {
  const maxLongG = Math.max(Math.abs(longG), 0.2)
  const axes = ['FL', 'FR', 'RL', 'RR']
  const latMag = Math.max(Math.abs(latG), 0.2)
  const base = computeCgLoadTransfer(core, { latG: latMag, longG: 0, speedKph })
  const maxStatic = Math.max(base.frontAxleStaticN / 2, base.rearAxleStaticN / 2)
  const maxValue = maxStatic * 2

  const buildSeries = (label: string, color: string, ax: number, lat: number) => {
    const result = computeCgLoadTransfer(core, { latG: lat, longG: ax, speedKph })
    return {
      label,
      color,
      values: [result.Fz_FL_N, result.Fz_FR_N, result.Fz_RL_N, result.Fz_RR_N],
    }
  }

  const series = [
    buildSeries('Brake Left', '#F97316', -maxLongG, -latMag),
    buildSeries('Brake Right', '#EA580C', -maxLongG, latMag),
    buildSeries('Accel Left', '#22C55E', maxLongG, -latMag),
    buildSeries('Accel Right', '#16A34A', maxLongG, latMag),
  ]

  return (
    <div className="space-y-3">
      <RadarChart axes={axes} series={series} maxValue={maxValue} />
      <div className="grid gap-2 text-xs text-muted">
        {series.map((entry) => (
          <div key={entry.label} className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
            {entry.label}
          </div>
        ))}
      </div>
    </div>
  )
}

export function CgCalculator() {
  const { core, calc, updateCore, updateCalc, search, getSearchForCalc } = useCalculatorState('cg-load-transfer')
  const [unitSystem, setUnitSystem] = React.useState<UnitSystem>('metric')

  const output = computeCgLoadTransfer(core, calc)
  const shareUrl = useShareUrl(search)

  const payload = {
    calculatorId: 'cg-load-transfer',
    schemaVersion: 1,
    core,
    calc,
    outputs: output,
    units: 'SI',
    gitHash: buildMeta.commit,
    buildTime: buildMeta.buildTime,
  }

  const loads = [
    { label: 'FL', value: output.Fz_FL_N },
    { label: 'FR', value: output.Fz_FR_N },
    { label: 'RL', value: output.Fz_RL_N },
    { label: 'RR', value: output.Fz_RR_N },
  ]

  const speedUnit = unitSystem === 'imperial' ? 'mph' : 'km/h'
  const toSpeedDisplay = (valueKph: number) => (unitSystem === 'imperial' ? kphToMph(valueKph) : valueKph)
  const fromSpeedDisplay = (value: number) => (unitSystem === 'imperial' ? mphToKph(value) : value)

  const powerW = hpToKW(core.powerWhp) * 1000 * (1 - core.drivetrainLossPct / 100)
  const speedMs = Math.max(calc.speedKph / 3.6, 1)
  const powerLimitG = powerW / (core.massKg * speedMs * G)

  return (
    <CalculatorShell
      title="CG & Load Transfer Explorer"
      description="Quasi-static wheel load estimation with explicit transfer math and sensitivities."
      calcId="cg-load-transfer"
      getSearchForCalc={getSearchForCalc}
      containerClassName="max-w-7xl"
      share={<ShareControls url={shareUrl} payload={payload} />}
      coreBar={<CoreBar core={core} unitSystem={unitSystem} onUnitChange={setUnitSystem} onChange={updateCore} />}
      inputs={
        <div className="space-y-4">
          <SliderField
            label="Target lateral accel"
            value={calc.latG}
            onChange={(value) => updateCalc({ latG: value })}
            unit="g"
            min={-2}
            max={2}
            step={0.01}
            help="Negative = left, positive = right."
          />
          <SliderField
            label="Longitudinal accel / brake"
            value={calc.longG}
            onChange={(value) => updateCalc({ longG: value })}
            unit="g"
            min={-1.5}
            max={1}
            step={0.01}
            help="Negative = braking, positive = acceleration."
          />
          <SliderField
            label="Power reference speed"
            value={toSpeedDisplay(calc.speedKph)}
            onChange={(value) => updateCalc({ speedKph: fromSpeedDisplay(value) })}
            unit={speedUnit}
            min={unitSystem === 'imperial' ? 20 : 30}
            max={unitSystem === 'imperial' ? 160 : 260}
            step={1}
          />
        </div>
      }
      outputs={
        <div className="space-y-4">
          {output.anyWheelLift ? (
            <Card className="border-accent-2/60">
              <CardHeader>
                <CardTitle>Warning</CardTitle>
              </CardHeader>
              <p className="text-sm text-muted">Wheel lift detected. This is a quasi-static approximation.</p>
            </Card>
          ) : null}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Total transfer</CardTitle>
              </CardHeader>
              <CardValue>{formatForce(output.totalTransferN, unitSystem)}</CardValue>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Front / rear transfer</CardTitle>
              </CardHeader>
              <CardValue>
                {formatForce(output.frontTransferN, unitSystem)} • {formatForce(output.rearTransferN, unitSystem)}
              </CardValue>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Longitudinal transfer</CardTitle>
              </CardHeader>
              <CardValue>{formatForce(output.longTransferN, unitSystem)}</CardValue>
            </Card>
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Wheel loads</CardTitle>
            </CardHeader>
            <WheelLoadBars loads={loads} unitSystem={unitSystem} />
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Envelope view</CardTitle>
            </CardHeader>
            <div className="grid gap-6 md:grid-cols-2 md:items-center">
              <div className="space-y-2">
                <EnvelopeChart
                  latG={calc.latG}
                  longG={calc.longG}
                  mu={resolveMu(core)}
                  powerLimitG={powerLimitG}
                />
                <div className="text-xs text-muted">
                  Power cap uses {formatSpeed(calc.speedKph, unitSystem)} and wheel horsepower.
                </div>
              </div>
              <WheelLoadRadar core={core} latG={calc.latG} longG={calc.longG} speedKph={calc.speedKph} />
            </div>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Vehicle load map</CardTitle>
            </CardHeader>
            <div className="flex items-center justify-center">
              <VehicleDiagram
                core={core}
                wheelLoads={{
                  FL: output.Fz_FL_N,
                  FR: output.Fz_FR_N,
                  RL: output.Fz_RL_N,
                  RR: output.Fz_RR_N,
                }}
              />
            </div>
          </Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>+10 mm CG height</CardTitle>
              </CardHeader>
              <CardValue>{formatForce(output.dTransfer_dCgHeight_N_per_10mm, unitSystem)}</CardValue>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>+25 mm front track</CardTitle>
              </CardHeader>
              <CardValue>{formatForce(output.dFrontTransfer_dTrack_N_per_25mm, unitSystem)}</CardValue>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>+25 mm rear track</CardTitle>
              </CardHeader>
              <CardValue>{formatForce(output.dRearTransfer_dTrack_N_per_25mm, unitSystem)}</CardValue>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>+0.1 g</CardTitle>
              </CardHeader>
              <CardValue>{formatForce(output.dTransfer_dLatG_N_per_0_1g, unitSystem)}</CardValue>
            </Card>
          </div>
          <details className="rounded-xl border border-border/70 bg-panel/70 p-4">
            <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.2em] text-muted">
              Show math
            </summary>
            <div className="mt-4 space-y-2 text-xs text-muted">
              <div>W = {formatForce(output.weightN, unitSystem)}</div>
              <div>
                WF_static = {formatForce(output.frontAxleStaticN, unitSystem)} • WR_static ={' '}
                {formatForce(output.rearAxleStaticN, unitSystem)}
              </div>
              <div>
                aX = {formatNumber(output.longAccel_mps2, 2)} m/s² • ΔW_long ={' '}
                {formatForce(output.longTransferN, unitSystem)}
              </div>
              <div>
                WF = {formatForce(output.frontAxleLoadN, unitSystem)} • WR ={' '}
                {formatForce(output.rearAxleLoadN, unitSystem)}
              </div>
              <div>aY = {formatNumber(output.latAccel_mps2, 2)} m/s²</div>
              <div>h = {formatNumber(core.cgHeightMm, 0)} mm</div>
              <div>tF = {formatNumber(core.trackFrontMm, 0)} mm • tR = {formatNumber(core.trackRearMm, 0)} mm</div>
              <div>ΔWF = {formatForce(output.frontTransferN, unitSystem)} • ΔWR = {formatForce(output.rearTransferN, unitSystem)}</div>
              <div>Fz FL/FR = {formatForce(output.Fz_FL_N, unitSystem)} / {formatForce(output.Fz_FR_N, unitSystem)}</div>
              <div>Fz RL/RR = {formatForce(output.Fz_RL_N, unitSystem)} / {formatForce(output.Fz_RR_N, unitSystem)}</div>
            </div>
          </details>
        </div>
      }
      assumptions={
        <ul className="list-disc space-y-2 pl-4">
          <li>Quasi-static approximation (no roll center, roll stiffness, or transient effects).</li>
          <li>Longitudinal transfer shifts axle loads before lateral transfer is computed.</li>
          <li>Axle transfer computed independently using axle track width.</li>
          <li>Inside wheel unloads by half the axle transfer, outside gains half.</li>
        </ul>
      }
      equations={
        <div className="space-y-2 font-mono text-xs">
          <div>WF = W · (fw / 100)</div>
          <div>WR = W − WF</div>
          <div>ΔW_long = (m · aX · h) / wb</div>
          <div>WF' = WF − ΔW_long • WR' = WR + ΔW_long</div>
          <div>ΔWF = (mF · aY · h) / tF</div>
          <div>ΔWR = (mR · aY · h) / tR</div>
          <div>Fz_out = Fz0 + ΔW / 2</div>
        </div>
      }
    />
  )
}
